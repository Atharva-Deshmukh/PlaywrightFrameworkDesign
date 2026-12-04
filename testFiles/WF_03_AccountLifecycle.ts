import { test, expect } from "@playwright/test";
import { ApiManager } from "@pages/api/apiManager";
import { buildUserPayload } from "@testdata/apiData";
import { loginAsAdmin } from "@helpers/apiHelpers";
import type { User } from "@interfaces";

/**
 * AccountLifecycleWorkflow - a customer's life with the shop, from sign-up to logout
 *
 * spans /users/register, /users/login, /users/me, /users/refresh, /users/change-password, /users/logout, /users/forgot-password
 * given a visitor who registers during the test
 * when the customer logs in, refreshes the token, changes the password and logs out
 * then each step must hand over to the next: a refreshed or logged-out token dies, and a changed password replaces the old one
 */
export function AccountLifecycleWorkflow() {

    const apiManager = new ApiManager();
    const NEW_PASSWORD = "An0ther!Passw0rd#2027";
    let adminToken: string;
    let createdUserIds: string[] = [];

    test.beforeAll('Log in as admin', async ({ request }) => {
        adminToken = await loginAsAdmin(apiManager, request);
    });

    test.afterAll('Delete the customers created by the tests', async ({ request }) => {
        for (const userId of createdUserIds) {
            await apiManager.users().deleteUser(request, adminToken, userId);
        }
        createdUserIds = [];
    });

    test.describe("Workflow - account lifecycle", () => {

        test("a visitor registers, logs in, refreshes the token, changes the password and logs out", async ({ request }) => {
            const payload = buildUserPayload();
            let userId: string;
            let token: string;

            await test.step("Register", async () => {
                const response = await apiManager.users().registerUser(request, payload);
                expect(response.status()).toBe(201);
                userId = (await response.json()).id;
                createdUserIds.push(userId);
            });

            await test.step("Log in and read the own profile", async () => {
                const login = await apiManager.users().login(request, { email: payload.email, password: payload.password });
                expect(login.status()).toBe(200);
                token = (await login.json()).access_token;

                const me: User = await (await apiManager.users().getCurrentUser(request, token)).json();
                expect(me).toMatchObject({ id: userId, email: payload.email, first_name: payload.first_name });
            });

            await test.step("Refresh the token: the new one works and the old one is retired", async () => {
                const refreshed = await apiManager.users().refreshToken(request, token);
                expect(refreshed.status()).toBe(200);
                const newToken = (await refreshed.json()).access_token;

                expect((await apiManager.users().getCurrentUser(request, token)).status()).toBe(401);
                expect((await apiManager.users().getCurrentUser(request, newToken)).status()).toBe(200);
                token = newToken;
            });

            await test.step("Change the password: the old one stops logging in and the new one starts", async () => {
                const changed = await apiManager.users().changePassword(request, token, {
                    current_password: payload.password,
                    new_password: NEW_PASSWORD,
                    new_password_confirmation: NEW_PASSWORD,
                });
                expect(changed.status()).toBe(200);

                expect((await apiManager.users().login(request, { email: payload.email, password: payload.password })).status()).toBe(401);
                const login = await apiManager.users().login(request, { email: payload.email, password: NEW_PASSWORD });
                expect(login.status()).toBe(200);
                token = (await login.json()).access_token;
            });

            await test.step("Log out: the token no longer opens the profile", async () => {
                const logout = await apiManager.users().logout(request, token);
                expect(logout.status()).toBe(200);
                expect((await apiManager.users().getCurrentUser(request, token)).status()).toBe(401);
            });

            await test.step("The customer can still log in again, and ask for a password reset", async () => {
                const login = await apiManager.users().login(request, { email: payload.email, password: NEW_PASSWORD });
                expect(login.status()).toBe(200);

                const forgot = await apiManager.users().forgotPassword(request, payload.email);
                expect(forgot.status()).toBe(200);
            });
        });

        test("a registered customer cannot register again with the same e-mail but can still log in", async ({ request }) => {
            const payload = buildUserPayload();
            const first = await apiManager.users().registerUser(request, payload);
            expect(first.status()).toBe(201);
            createdUserIds.push((await first.json()).id);

            const second = await apiManager.users().registerUser(request, payload);
            expect(second.status()).toBe(409);

            const login = await apiManager.users().login(request, { email: payload.email, password: payload.password });
            expect(login.status()).toBe(200);
        });

        test("a customer who is deleted can no longer log in or use an old token", async ({ request }) => {
            const payload = buildUserPayload();
            const registered = await apiManager.users().registerUser(request, payload);
            const { id } = await registered.json();
            const token = (await (await apiManager.users().login(request, { email: payload.email, password: payload.password })).json()).access_token;

            const deleted = await apiManager.users().deleteUser(request, adminToken, id);
            expect(deleted.status()).toBe(204);

            expect((await apiManager.users().login(request, { email: payload.email, password: payload.password })).status()).toBe(401);
            expect((await apiManager.users().getCurrentUser(request, token)).status()).toBe(401);
        });
    });
}
