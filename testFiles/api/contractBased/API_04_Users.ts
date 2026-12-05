import { test, expect, APIRequestContext } from "@playwright/test";
import { ApiManager } from "@pages/api/apiManager";
import { API_USER_PASSWORD, buildUserPayload } from "@testdata/apiData";
import type { Paginated, User, UserPayload } from "@interfaces";
import { getUser } from "../../../Users";

/**
 * UsersApiSuite - CRUD of /users
 *
 * given an admin access token obtained once through the API
 * when registering, reading (list and by id), updating (PUT / PATCH) and deleting users
 * then every change must be visible through a follow-up GET, and reading or changing users must be refused without a valid token
 */
export function UsersApiSuite() {

    const apiManager = new ApiManager();
    let accessToken: string;
    let createdUserIds: string[] = [];

    /* Setup for tests that need an existing user: registers one and remembers it for the cleanup in afterAll */
    async function registerUserForTest(request: APIRequestContext): Promise<{ user: User; payload: UserPayload }> {
        const payload = buildUserPayload();
        const response = await apiManager.users().registerUser(request, payload);
        expect(response.status()).toBe(201);

        const { id } = await response.json();
        createdUserIds.push(id);

        const getResponse = await apiManager.users().getUserById(request, accessToken, id);
        return { user: await getResponse.json(), payload };
    }

    test.beforeAll('Log in as admin', async ({ request }) => {
        const admin = getUser("admin_user_1");
        accessToken = await apiManager.getApiAccessToken(admin.userName, admin.password, request);
    });

    /* An id a test already deleted answers 404, which is not asserted */
    test.afterAll('Delete the users created by the tests', async ({ request }) => {
        for (const userId of createdUserIds) {
            await apiManager.users().deleteUser(request, accessToken, userId);
        }
        createdUserIds = [];
    });

    test.describe("Users - /users", () => {

        test("POST /users/register registers a user who can then log in", async ({ request }) => {
            const payload = buildUserPayload();

            const response = await apiManager.users().registerUser(request, payload);
            expect(response.status()).toBe(201);

            const created: User = await response.json();
            createdUserIds.push(created.id);
            expect(created).toMatchObject({ first_name: payload.first_name, last_name: payload.last_name, email: payload.email });
            expect(created).not.toHaveProperty("password");

            await test.step("The new user can log in with the password they registered with", async () => {
                const token = await apiManager.getApiAccessToken(payload.email, payload.password, request);
                expect(token).toBeTruthy();
            });
        });

        test("POST /users/register with an e-mail that already exists is rejected", async ({ request }) => {
            const { payload } = await registerUserForTest(request);

            const response = await apiManager.users().registerUser(request, payload);
            expect(response.status()).toBe(409);
            expect(await response.json()).toHaveProperty("email");
        });

        test("POST /users/register with missing fields is rejected with the missing fields", async ({ request }) => {
            const response = await apiManager.users().registerUser(request, { first_name: "Api" } as UserPayload);

            expect(response.status()).toBe(422);
            const errors = await response.json();
            for (const field of ["last_name", "email", "password"]) {
                expect(errors).toHaveProperty(field);
            }
        });

        test("POST /users/register with a weak password is rejected", async ({ request }) => {
            const response = await apiManager.users().registerUser(request, buildUserPayload({ password: "abc" }));

            expect(response.status()).toBe(422);
            expect(await response.json()).toHaveProperty("password");
        });

        test("GET /users lists the users page by page for an admin", async ({ request }) => {
            const { user } = await registerUserForTest(request);

            const response = await apiManager.users().getUsers(request, accessToken);
            expect(response.status()).toBe(200);

            const page: Paginated<User> = await response.json();
            expect(page.current_page).toBe(1);
            expect(page.total).toBeGreaterThanOrEqual(1);
            expect(Array.isArray(page.data)).toBe(true);

            await test.step("The new user is reachable through the pages", async () => {
                const found = await apiManager.users().getUserById(request, accessToken, user.id);
                expect(found.status()).toBe(200);
            });
        });

        test("GET /users with an invalid token is rejected", async ({ request }) => {
            const response = await apiManager.users().getUsers(request, "not-a-real-token");
            expect(response.status()).toBe(401);
        });

        test("GET /users/{id} returns the user for an admin", async ({ request }) => {
            const { user, payload } = await registerUserForTest(request);

            const response = await apiManager.users().getUserById(request, accessToken, user.id);
            expect(response.status()).toBe(200);
            expect(await response.json()).toMatchObject({
                id: user.id,
                first_name: payload.first_name,
                last_name: payload.last_name,
                email: payload.email,
                enabled: true,
            });
        });

        test("GET /users/{id} with an invalid token is rejected", async ({ request }) => {
            const { user } = await registerUserForTest(request);

            const response = await apiManager.users().getUserById(request, "not-a-real-token", user.id);
            expect(response.status()).toBe(401);
        });

        test("GET /users/{id} for an unknown id returns 404", async ({ request }) => {
            const response = await apiManager.users().getUserById(request, accessToken, "does-not-exist");
            expect(response.status()).toBe(404);
        });

        test("PUT /users/{id} replaces the user's details", async ({ request }) => {
            const { user, payload } = await registerUserForTest(request);
            const newValues = { ...payload, first_name: "Updated", last_name: "Person" };

            const response = await apiManager.users().updateUser(request, accessToken, user.id, newValues);
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ success: true });

            await test.step("The new values are stored", async () => {
                const getResponse = await apiManager.users().getUserById(request, accessToken, user.id);
                expect(await getResponse.json()).toMatchObject({ id: user.id, first_name: "Updated", last_name: "Person", email: payload.email });
            });
        });

        test("PATCH /users/{id} changes only the field that is sent", async ({ request }) => {
            const { user } = await registerUserForTest(request);

            const response = await apiManager.users().patchUser(request, accessToken, user.id, { last_name: "Patched" });
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ success: true });

            await test.step("The last name changed and the first name did not", async () => {
                const getResponse = await apiManager.users().getUserById(request, accessToken, user.id);
                expect(await getResponse.json()).toMatchObject({ id: user.id, first_name: user.first_name, last_name: "Patched" });
            });
        });

        test("DELETE /users/{id} removes the user", async ({ request }) => {
            const { user, payload } = await registerUserForTest(request);

            const response = await apiManager.users().deleteUser(request, accessToken, user.id);
            expect(response.status()).toBe(204);

            await test.step("The user is gone and can no longer log in", async () => {
                const getResponse = await apiManager.users().getUserById(request, accessToken, user.id);
                expect(getResponse.status()).toBe(404);

                const loginResponse = await request.post(`${apiManager.baseUrl}/users/login`, {
                    headers: { Accept: "application/json" },
                    data: { email: payload.email, password: API_USER_PASSWORD },
                });
                expect(loginResponse.status()).toBe(401);
            });
        });

        test("DELETE /users/{id} with an invalid token is rejected and keeps the user", async ({ request }) => {
            const { user } = await registerUserForTest(request);

            const response = await apiManager.users().deleteUser(request, "not-a-real-token", user.id);
            expect(response.status()).toBe(401);

            await test.step("The user still exists", async () => {
                const getResponse = await apiManager.users().getUserById(request, accessToken, user.id);
                expect(getResponse.status()).toBe(200);
            });
        });
    });
}
