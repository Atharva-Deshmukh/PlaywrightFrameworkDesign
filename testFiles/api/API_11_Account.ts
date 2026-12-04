import { test, expect, APIRequestContext } from "@playwright/test";
import { ApiManager } from "@pages/api/apiManager";
import { loginAsAdmin, registerCustomerAndLogin, TestCustomer } from "@helpers/apiHelpers";
import type { User } from "@interfaces";

/**
 * AccountApiSuite - the account routes of /users: login, me, refresh, logout, change-password and forgot-password
 *
 * given a customer who registered through the API (each test registers its own, because these calls change the token or the password)
 * when logging in, reading the own profile, refreshing the token, logging out and changing the password
 * then a token must stop working once it is refreshed or logged out, and a new password must replace the old one
 */
export function AccountApiSuite() {

    const apiManager = new ApiManager();
    const NEW_PASSWORD = "An0ther!Passw0rd#2027";
    let adminToken: string;
    let createdCustomerIds: string[] = [];

    async function registerCustomerForTest(request: APIRequestContext): Promise<TestCustomer> {
        const customer = await registerCustomerAndLogin(apiManager, request);
        createdCustomerIds.push(customer.id);
        return customer;
    }

    test.beforeAll('Log in as admin', async ({ request }) => {
        adminToken = await loginAsAdmin(apiManager, request);
    });

    test.afterAll('Delete the customers created by the tests', async ({ request }) => {
        for (const customerId of createdCustomerIds) {
            await apiManager.users().deleteUser(request, adminToken, customerId);
        }
        createdCustomerIds = [];
    });

    test.describe("Login - /users/login", () => {

        test("POST /users/login returns a bearer token", async ({ request }) => {
            const customer = await registerCustomerForTest(request);

            const response = await apiManager.users().login(request, { email: customer.email, password: customer.password });
            expect(response.status()).toBe(200);

            const body = await response.json();
            expect(body.access_token).toBeTruthy();
            expect(body.token_type).toBe("bearer");
            expect(body.expires_in).toBeGreaterThan(0);
        });

        test("POST /users/login with a wrong password is rejected", async ({ request }) => {
            const customer = await registerCustomerForTest(request);

            const response = await apiManager.users().login(request, { email: customer.email, password: "Wr0ng!Passw0rd#1" });
            expect(response.status()).toBe(401);
            expect(await response.json()).not.toHaveProperty("access_token");
        });

        test("POST /users/login with an e-mail that is not registered is rejected", async ({ request }) => {
            const response = await apiManager.users().login(request, { email: "api-auto-nobody@example.com", password: "Wr0ng!Passw0rd#1" });
            expect(response.status()).toBe(401);
        });

        test("POST /users/login with no credentials is rejected", async ({ request }) => {
            const response = await apiManager.users().login(request, {});
            expect(response.status()).toBe(401);
        });
    });

    test.describe("Profile - /users/me", () => {

        test("GET /users/me returns the logged-in user", async ({ request }) => {
            const customer = await registerCustomerForTest(request);

            const response = await apiManager.users().getCurrentUser(request, customer.accessToken);
            expect(response.status()).toBe(200);

            const me: User = await response.json();
            expect(me).toMatchObject({ id: customer.id, email: customer.email });
            expect(me).not.toHaveProperty("password");
        });

        test("GET /users/me with an invalid token is rejected", async ({ request }) => {
            const response = await apiManager.users().getCurrentUser(request, "not-a-real-token");
            expect(response.status()).toBe(401);
        });
    });

    test.describe("Token - /users/refresh and /users/logout", () => {

        test("GET /users/refresh returns a new token and retires the old one", async ({ request }) => {
            const customer = await registerCustomerForTest(request);

            const response = await apiManager.users().refreshToken(request, customer.accessToken);
            expect(response.status()).toBe(200);
            const { access_token: newToken } = await response.json();
            expect(newToken).toBeTruthy();
            expect(newToken).not.toBe(customer.accessToken);

            await test.step("The new token works and the old one does not", async () => {
                expect((await apiManager.users().getCurrentUser(request, newToken)).status()).toBe(200);
                expect((await apiManager.users().getCurrentUser(request, customer.accessToken)).status()).toBe(401);
            });
        });

        test("GET /users/logout invalidates the token", async ({ request }) => {
            const customer = await registerCustomerForTest(request);

            const response = await apiManager.users().logout(request, customer.accessToken);
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ message: "Successfully logged out" });

            await test.step("The token no longer works", async () => {
                const meResponse = await apiManager.users().getCurrentUser(request, customer.accessToken);
                expect(meResponse.status()).toBe(401);
            });
        });

        test("GET /users/logout with an invalid token is rejected", async ({ request }) => {
            const response = await apiManager.users().logout(request, "not-a-real-token");
            expect(response.status()).toBe(401);
        });
    });

    test.describe("Password - /users/change-password and /users/forgot-password", () => {

        test("POST /users/change-password replaces the password", async ({ request }) => {
            const customer = await registerCustomerForTest(request);

            const response = await apiManager.users().changePassword(request, customer.accessToken, {
                current_password: customer.password,
                new_password: NEW_PASSWORD,
                new_password_confirmation: NEW_PASSWORD,
            });
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ success: true });

            await test.step("The new password logs in and the old one does not", async () => {
                const newLogin = await apiManager.users().login(request, { email: customer.email, password: NEW_PASSWORD });
                expect(newLogin.status()).toBe(200);

                const oldLogin = await apiManager.users().login(request, { email: customer.email, password: customer.password });
                expect(oldLogin.status()).toBe(401);
            });
        });

        test("POST /users/change-password with a wrong current password is rejected", async ({ request }) => {
            const customer = await registerCustomerForTest(request);

            const response = await apiManager.users().changePassword(request, customer.accessToken, {
                current_password: "Wr0ng!Passw0rd#1",
                new_password: NEW_PASSWORD,
                new_password_confirmation: NEW_PASSWORD,
            });
            expect(response.status()).toBe(400);
            expect((await response.json()).success).toBe(false);

            await test.step("The old password still works", async () => {
                const login = await apiManager.users().login(request, { email: customer.email, password: customer.password });
                expect(login.status()).toBe(200);
            });
        });

        test("POST /users/change-password with a weak or unconfirmed new password is rejected", async ({ request }) => {
            const customer = await registerCustomerForTest(request);

            const response = await apiManager.users().changePassword(request, customer.accessToken, {
                current_password: customer.password,
                new_password: "weak",
                new_password_confirmation: "different",
            });
            expect(response.status()).toBe(422);
            expect((await response.json()).errors).toHaveProperty("new_password");
        });

        test("POST /users/change-password with an invalid token is rejected", async ({ request }) => {
            const response = await apiManager.users().changePassword(request, "not-a-real-token", {
                current_password: "x",
                new_password: NEW_PASSWORD,
                new_password_confirmation: NEW_PASSWORD,
            });
            expect(response.status()).toBe(401);
        });

        test("POST /users/forgot-password accepts the e-mail of a registered customer", async ({ request }) => {
            const customer = await registerCustomerForTest(request);

            const response = await apiManager.users().forgotPassword(request, customer.email);
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ success: true });
        });
    });
}
