import { test, expect, APIRequestContext } from "@playwright/test";
import { ApiManager } from "@pages/api/apiManager";
import { getExistingProductId } from "@helpers/apiHelpers";
import type { Cart } from "@interfaces";

/**
 * CartsApiSuite - CRUD of /carts
 *
 * given a product that already exists (a cart needs nobody to log in)
 * when creating a cart, adding, reading, changing the quantity of and removing items, and deleting the cart
 * then every change must be visible through a follow-up GET
 */
export function CartsApiSuite() {

    const apiManager = new ApiManager();
    let productId: string;
    let createdCartIds: string[] = [];

    /* Setup for tests that need an existing cart: creates one and remembers it for the cleanup in afterAll */
    async function createCartForTest(request: APIRequestContext): Promise<string> {
        const response = await apiManager.carts().createCart(request);
        expect(response.status()).toBe(201);

        const { id } = await response.json();
        createdCartIds.push(id);
        return id;
    }

    async function getCart(request: APIRequestContext, cartId: string): Promise<Cart> {
        const response = await apiManager.carts().getCartById(request, cartId);
        expect(response.status()).toBe(200);
        return response.json();
    }

    test.beforeAll('Pick a product to put in the carts', async ({ request }) => {
        productId = await getExistingProductId(apiManager, request);
    });

    /* A cart a test already deleted answers 404, which is not asserted */
    test.afterAll('Delete the carts created by the tests', async ({ request }) => {
        for (const cartId of createdCartIds) {
            await apiManager.carts().deleteCart(request, cartId);
        }
        createdCartIds = [];
    });

    test.describe("Carts - /carts", () => {

        test("POST /carts creates an empty cart", async ({ request }) => {
            const cartId = await createCartForTest(request);

            const cart = await getCart(request, cartId);
            expect(cart.id).toBe(cartId);
            expect(cart.cart_items).toEqual([]);
        });

        test("POST /carts/{id} adds a product to the cart", async ({ request }) => {
            const cartId = await createCartForTest(request);

            const response = await apiManager.carts().addItem(request, cartId, { product_id: productId, quantity: 2 });
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ result: "item added or updated" });

            await test.step("The product is in the cart with that quantity", async () => {
                const cart = await getCart(request, cartId);
                expect(cart.cart_items).toHaveLength(1);
                expect(cart.cart_items[0]).toMatchObject({ product_id: productId, quantity: 2, cart_id: cartId });
            });
        });

        test("POST /carts/{id} with no product and quantity is rejected with the missing fields", async ({ request }) => {
            const cartId = await createCartForTest(request);

            const response = await apiManager.carts().addItem(request, cartId, {});
            expect(response.status()).toBe(422);

            const { errors } = await response.json();
            expect(errors).toHaveProperty("product_id");
            expect(errors).toHaveProperty("quantity");
        });

        test("GET /carts/{id} returns the cart", async ({ request }) => {
            const cartId = await createCartForTest(request);
            await apiManager.carts().addItem(request, cartId, { product_id: productId, quantity: 1 });

            const response = await apiManager.carts().getCartById(request, cartId);
            expect(response.status()).toBe(200);

            const cart: Cart = await response.json();
            expect(cart.id).toBe(cartId);
            expect(cart.cart_items.map(item => item.product_id)).toContain(productId);
        });

        test("GET /carts/{id} for an unknown id returns 404", async ({ request }) => {
            const response = await apiManager.carts().getCartById(request, "does-not-exist");
            expect(response.status()).toBe(404);
        });

        test("PUT /carts/{id}/product/quantity changes the quantity of a product", async ({ request }) => {
            const cartId = await createCartForTest(request);
            await apiManager.carts().addItem(request, cartId, { product_id: productId, quantity: 1 });

            const response = await apiManager.carts().updateItemQuantity(request, cartId, { product_id: productId, quantity: 5 });
            expect(response.status()).toBe(200);

            await test.step("The cart holds the new quantity", async () => {
                const cart = await getCart(request, cartId);
                expect(cart.cart_items).toHaveLength(1);
                expect(cart.cart_items[0].quantity).toBe(5);
            });
        });

        test("PUT /carts/{id}/product/quantity with no product and quantity is rejected", async ({ request }) => {
            const cartId = await createCartForTest(request);

            const response = await apiManager.carts().updateItemQuantity(request, cartId, {});
            expect(response.status()).toBe(422);
        });

        test("DELETE /carts/{id}/product/{productId} removes the product from the cart", async ({ request }) => {
            const cartId = await createCartForTest(request);
            await apiManager.carts().addItem(request, cartId, { product_id: productId, quantity: 1 });

            const response = await apiManager.carts().removeItem(request, cartId, productId);
            expect(response.status()).toBe(204);

            await test.step("The cart is empty again", async () => {
                const cart = await getCart(request, cartId);
                expect(cart.cart_items).toEqual([]);
            });
        });

        test("DELETE /carts/{id} removes the cart", async ({ request }) => {
            const cartId = await createCartForTest(request);

            const response = await apiManager.carts().deleteCart(request, cartId);
            expect(response.status()).toBe(204);

            await test.step("The cart is gone", async () => {
                const getResponse = await apiManager.carts().getCartById(request, cartId);
                expect(getResponse.status()).toBe(404);
            });
        });
    });
}
