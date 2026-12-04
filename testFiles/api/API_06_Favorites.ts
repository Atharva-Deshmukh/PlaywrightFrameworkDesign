import { test, expect, APIRequestContext } from "@playwright/test";
import { ApiManager } from "@pages/api/apiManager";
import { getExistingProductId, loginAsAdmin, registerCustomerAndLogin, TestCustomer } from "@helpers/apiHelpers";
import type { Favorite } from "@interfaces";

/**
 * FavoritesApiSuite - CRUD of /favorites
 *
 * given a customer who registered and logged in through the API, and a product that already exists
 * when adding, reading (list and by id) and deleting favorites
 * then every change must be visible through a follow-up GET, and every call must be refused without a valid token
 */
export function FavoritesApiSuite() {

    const apiManager = new ApiManager();
    let adminToken: string;
    let customer: TestCustomer;
    let productId: string;

    test.beforeAll('Register a customer and pick a product', async ({ request }) => {
        adminToken = await loginAsAdmin(apiManager, request);
        customer = await registerCustomerAndLogin(apiManager, request);
        productId = await getExistingProductId(apiManager, request);
    });

    /* The customer's favorites go with the customer; a favorite a test already deleted is not an error */
    test.afterAll('Delete the customer created for the tests', async ({ request }) => {
        await apiManager.users().deleteUser(request, adminToken, customer.id);
    });

    test.describe("Favorites - /favorites", () => {

        /* A favorite is unique per customer and product, so a test that needs one adds it and removes it itself */
        async function addFavorite(request: APIRequestContext): Promise<Favorite> {
            const response = await apiManager.favorites().createFavorite(request, customer.accessToken, { product_id: productId });
            expect(response.status()).toBe(201);
            return response.json();
        }

        test("POST /favorites adds a product to the favorites", async ({ request }) => {
            const created = await addFavorite(request);
            try {
                expect(created).toMatchObject({ product_id: productId, user_id: customer.id });
                expect(created.id).toBeTruthy();

                await test.step("The favorite can be read back", async () => {
                    const getResponse = await apiManager.favorites().getFavoriteById(request, customer.accessToken, created.id);
                    expect(getResponse.status()).toBe(200);
                    expect(await getResponse.json()).toEqual(created);
                });
            } finally {
                await apiManager.favorites().deleteFavorite(request, customer.accessToken, created.id);
            }
        });

        test("POST /favorites with a product that is already a favorite is rejected", async ({ request }) => {
            const created = await addFavorite(request);
            try {
                const response = await apiManager.favorites().createFavorite(request, customer.accessToken, { product_id: productId });
                expect(response.status()).toBe(409);
            } finally {
                await apiManager.favorites().deleteFavorite(request, customer.accessToken, created.id);
            }
        });

        test("POST /favorites with no product is rejected with the missing field", async ({ request }) => {
            const response = await apiManager.favorites().createFavorite(request, customer.accessToken, {});

            expect(response.status()).toBe(422);
            expect(await response.json()).toHaveProperty("product_id");
        });

        test("POST /favorites with an invalid token is rejected", async ({ request }) => {
            const response = await apiManager.favorites().createFavorite(request, "not-a-real-token", { product_id: productId });
            expect(response.status()).toBe(401);
        });

        test("GET /favorites lists the favorites of the customer, including a new one", async ({ request }) => {
            const created = await addFavorite(request);
            try {
                const response = await apiManager.favorites().getFavorites(request, customer.accessToken);
                expect(response.status()).toBe(200);

                const favorites: Favorite[] = await response.json();
                expect(favorites.map(favorite => favorite.id)).toContain(created.id);
            } finally {
                await apiManager.favorites().deleteFavorite(request, customer.accessToken, created.id);
            }
        });

        test("GET /favorites with an invalid token is rejected", async ({ request }) => {
            const response = await apiManager.favorites().getFavorites(request, "not-a-real-token");
            expect(response.status()).toBe(401);
        });

        test("GET /favorites/{id} for an unknown id returns 404", async ({ request }) => {
            const response = await apiManager.favorites().getFavoriteById(request, customer.accessToken, "does-not-exist");
            expect(response.status()).toBe(404);
        });

        test("DELETE /favorites/{id} removes the favorite", async ({ request }) => {
            const created = await addFavorite(request);

            const response = await apiManager.favorites().deleteFavorite(request, customer.accessToken, created.id);
            expect(response.status()).toBe(204);

            await test.step("The favorite is gone", async () => {
                const getResponse = await apiManager.favorites().getFavoriteById(request, customer.accessToken, created.id);
                expect(getResponse.status()).toBe(404);
            });
        });

        test("DELETE /favorites/{id} with an invalid token is rejected and keeps the favorite", async ({ request }) => {
            const created = await addFavorite(request);
            try {
                const response = await apiManager.favorites().deleteFavorite(request, "not-a-real-token", created.id);
                expect(response.status()).toBe(401);

                await test.step("The favorite still exists", async () => {
                    const getResponse = await apiManager.favorites().getFavoriteById(request, customer.accessToken, created.id);
                    expect(getResponse.status()).toBe(200);
                });
            } finally {
                await apiManager.favorites().deleteFavorite(request, customer.accessToken, created.id);
            }
        });
    });
}
