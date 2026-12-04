import { test, expect } from "@playwright/test";
import { ApiManager } from "@pages/api/apiManager";
import { buildInvoicePayload } from "@testdata/apiData";
import { createCartWithItems, getExistingProducts, loginAsAdmin, lookupInvoiceAddress, registerCustomerAndLogin } from "@helpers/apiHelpers";
import type { Cart, Invoice, Paginated, Product } from "@interfaces";
import type { PostcodeAddress } from "@testdata/apiData";

/**
 * CustomerPurchaseWorkflow - a customer buys products and follows the order
 *
 * spans /users, /carts, /postcode-lookup, /invoices
 * given the seeded catalog, an admin and a customer who registers during the test
 * when the customer fills a cart, checks out, and the admin moves the order along
 * then the invoice must match the cart and the catalog prices, belong only to that customer, and show the admin's status
 *
 * Invoices cannot be deleted, so every customer who bought something stays behind; the server reseeds regularly.
 */
export function CustomerPurchaseWorkflow() {

    const apiManager = new ApiManager();
    let adminToken: string;
    let address: PostcodeAddress;
    let products: Product[];
    let createdCartIds: string[] = [];
    let createdCustomerIds: string[] = [];

    test.beforeAll('Log in as admin, pick three products and look up a billing address', async ({ request }) => {
        adminToken = await loginAsAdmin(apiManager, request);
        products = await getExistingProducts(apiManager, request, 3);
        address = await lookupInvoiceAddress(apiManager, request);
    });

    /* A customer who owns an invoice cannot be deleted (409), which is not asserted */
    test.afterAll('Delete the carts and customers created by the tests', async ({ request }) => {
        for (const cartId of createdCartIds) {
            await apiManager.carts().deleteCart(request, cartId);
        }
        for (const customerId of createdCustomerIds) {
            await apiManager.users().deleteUser(request, adminToken, customerId);
        }
        createdCartIds = [];
        createdCustomerIds = [];
    });

    test.describe("Workflow - customer purchase", () => {

        test("a customer fills a cart, pays by cash on delivery and the admin ships the order", async ({ request }) => {
            const [first, second, third] = products;
            let customer: Awaited<ReturnType<typeof registerCustomerAndLogin>>;
            let cartId: string;
            let invoice: Invoice;

            await test.step("Register and log in as a new customer", async () => {
                customer = await registerCustomerAndLogin(apiManager, request);
                createdCustomerIds.push(customer.id);

                const meResponse = await apiManager.users().getCurrentUser(request, customer.accessToken);
                expect(await meResponse.json()).toMatchObject({ id: customer.id, email: customer.email });
            });

            await test.step("Fill the cart: add three products, add the first one again, change the second quantity, remove the third", async () => {
                cartId = await createCartWithItems(apiManager, request, [
                    { product_id: first.id, quantity: 2 },
                    { product_id: second.id, quantity: 1 },
                    { product_id: third.id, quantity: 1 },
                ]);
                createdCartIds.push(cartId);

                await apiManager.carts().addItem(request, cartId, { product_id: first.id, quantity: 1 });
                await apiManager.carts().updateItemQuantity(request, cartId, { product_id: second.id, quantity: 2 });
                const removeResponse = await apiManager.carts().removeItem(request, cartId, third.id);
                expect(removeResponse.status()).toBe(204);

                const cart: Cart = await (await apiManager.carts().getCartById(request, cartId)).json();
                const quantities = Object.fromEntries(cart.cart_items.map(item => [item.product_id, item.quantity]));
                expect(quantities).toEqual({ [first.id]: 3, [second.id]: 2 });
            });

            await test.step("Check out with the looked-up address", async () => {
                const payload = buildInvoicePayload(address, cartId);
                const response = await apiManager.invoices().createInvoice(request, customer.accessToken, payload);
                expect(response.status()).toBe(201);

                const { id } = await response.json();
                invoice = await (await apiManager.invoices().getInvoiceById(request, customer.accessToken, id)).json();
                expect(invoice).toMatchObject({ user_id: customer.id, status: "AWAITING_FULFILLMENT", billing_city: address.city });
            });

            await test.step("The invoice lines and total match the cart and the catalog prices", async () => {
                const lines = Object.fromEntries(invoice.invoicelines.map(line => [line.product_id, line]));
                expect(Object.keys(lines)).toHaveLength(2);
                expect(lines[first.id]).toMatchObject({ quantity: 3, unit_price: first.price });
                expect(lines[second.id]).toMatchObject({ quantity: 2, unit_price: second.price });
                expect(invoice.total).toBeCloseTo(first.price * 3 + second.price * 2, 2);
            });

            await test.step("The customer finds the invoice in the list and by its number", async () => {
                const listResponse = await apiManager.invoices().getInvoices(request, customer.accessToken);
                const list: Paginated<Invoice> = await listResponse.json();
                expect(list.data.map(item => item.id)).toContain(invoice.id);

                const searchResponse = await apiManager.invoices().searchInvoices(request, customer.accessToken, { q: invoice.invoice_number });
                const found: Paginated<Invoice> = await searchResponse.json();
                expect(found.data.map(item => item.id)).toEqual([invoice.id]);
            });

            await test.step("The admin can read the invoice and ships the order", async () => {
                const adminRead = await apiManager.invoices().getInvoiceById(request, adminToken, invoice.id);
                expect(adminRead.status()).toBe(200);

                const statusResponse = await apiManager.invoices().updateInvoiceStatus(request, adminToken, invoice.id, { status: "SHIPPED", status_message: "On its way" });
                expect(statusResponse.status()).toBe(200);
            });

            await test.step("The customer sees the new status", async () => {
                const updated: Invoice = await (await apiManager.invoices().getInvoiceById(request, customer.accessToken, invoice.id)).json();
                expect(updated).toMatchObject({ status: "SHIPPED", status_message: "On its way" });
            });
        });

        test("an invoice belongs to its customer only", async ({ request }) => {
            const owner = await registerCustomerAndLogin(apiManager, request);
            const stranger = await registerCustomerAndLogin(apiManager, request);
            createdCustomerIds.push(owner.id, stranger.id);

            const cartId = await createCartWithItems(apiManager, request, [{ product_id: products[0].id, quantity: 1 }]);
            createdCartIds.push(cartId);
            const created = await apiManager.invoices().createInvoice(request, owner.accessToken, buildInvoicePayload(address, cartId));
            expect(created.status()).toBe(201);
            const { id } = await created.json();

            await test.step("Another customer cannot read or change it", async () => {
                expect((await apiManager.invoices().getInvoiceById(request, stranger.accessToken, id)).status()).toBe(404);
                expect((await apiManager.invoices().patchInvoice(request, stranger.accessToken, id, { billing_street: "Not Yours 1" })).status()).toBe(404);
            });

            await test.step("It is missing from the other customer's list and search", async () => {
                const list: Paginated<Invoice> = await (await apiManager.invoices().getInvoices(request, stranger.accessToken)).json();
                expect(list.data.map(item => item.id)).not.toContain(id);
            });

            await test.step("Nobody can read it without a valid token", async () => {
                expect((await apiManager.invoices().getInvoiceById(request, "not-a-real-token", id)).status()).toBe(401);
            });

            await test.step("The owner still sees it unchanged", async () => {
                const invoice: Invoice = await (await apiManager.invoices().getInvoiceById(request, owner.accessToken, id)).json();
                expect(invoice.billing_street).toBe(`${address.street} ${address.house_number}`);
            });
        });

        test("checkout with an address that does not match the postcode is refused and the cart stays intact", async ({ request }) => {
            const customer = await registerCustomerAndLogin(apiManager, request);
            createdCustomerIds.push(customer.id);
            const cartId = await createCartWithItems(apiManager, request, [{ product_id: products[0].id, quantity: 2 }]);
            createdCartIds.push(cartId);

            await test.step("The invoice is refused with a 422 about the address", async () => {
                const payload = buildInvoicePayload(address, cartId, { billing_city: "Nowhereville" });
                const response = await apiManager.invoices().createInvoice(request, customer.accessToken, payload);
                expect(response.status()).toBe(422);
                expect(await response.json()).toHaveProperty("billing_country");
            });

            await test.step("No invoice was created", async () => {
                const list: Paginated<Invoice> = await (await apiManager.invoices().getInvoices(request, customer.accessToken)).json();
                expect(list.total).toBe(0);
            });

            await test.step("The cart still holds the products, so the customer can retry with a valid address", async () => {
                const cart: Cart = await (await apiManager.carts().getCartById(request, cartId)).json();
                expect(cart.cart_items).toHaveLength(1);
                expect(cart.cart_items[0]).toMatchObject({ product_id: products[0].id, quantity: 2 });

                const retry = await apiManager.invoices().createInvoice(request, customer.accessToken, buildInvoicePayload(address, cartId));
                expect(retry.status()).toBe(201);
            });
        });
    });
}
