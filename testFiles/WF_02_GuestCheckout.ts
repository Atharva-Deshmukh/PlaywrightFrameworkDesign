import { test, expect } from "@playwright/test";
import { ApiManager } from "@pages/api/apiManager";
import { buildGuestInvoicePayload } from "@testdata/apiData";
import { createCartWithItems, getExistingProducts, loginAsAdmin, lookupInvoiceAddress } from "@helpers/apiHelpers";
import type { Invoice, Product } from "@interfaces";
import type { PostcodeAddress } from "@testdata/apiData";

/**
 * GuestCheckoutWorkflow - someone buys without an account
 *
 * spans /carts, /postcode-lookup, /invoices/guest, /invoices
 * given the seeded catalog and an admin
 * when a visitor fills a cart and checks out as a guest
 * then the invoice must belong to no user, carry the cart's lines and be readable by the admin
 */
export function GuestCheckoutWorkflow() {

    const apiManager = new ApiManager();
    let adminToken: string;
    let address: PostcodeAddress;
    let product: Product;
    let createdCartIds: string[] = [];

    test.beforeAll('Log in as admin, pick a product and look up a billing address', async ({ request }) => {
        adminToken = await loginAsAdmin(apiManager, request);
        [product] = await getExistingProducts(apiManager, request, 1);
        address = await lookupInvoiceAddress(apiManager, request);
    });

    test.afterAll('Delete the carts created by the tests', async ({ request }) => {
        for (const cartId of createdCartIds) {
            await apiManager.carts().deleteCart(request, cartId);
        }
        createdCartIds = [];
    });

    test.describe("Workflow - guest checkout", () => {

        test("a visitor checks out as a guest and the admin can read the invoice", async ({ request }) => {
            const cartId = await createCartWithItems(apiManager, request, [{ product_id: product.id, quantity: 2 }]);
            createdCartIds.push(cartId);
            let invoiceId: string;

            await test.step("Check out without a token", async () => {
                const payload = buildGuestInvoicePayload(address, cartId);
                const response = await apiManager.invoices().createGuestInvoice(request, payload);
                expect(response.status()).toBe(201);

                const created = await response.json();
                expect(created.user_id).toBeNull();
                expect(created.invoice_number).toMatch(/^INV-\d+$/);
                invoiceId = created.id;
            });

            await test.step("The admin reads the invoice: no owner, the cart's line and the right total", async () => {
                const response = await apiManager.invoices().getInvoiceById(request, adminToken, invoiceId);
                expect(response.status()).toBe(200);

                const invoice: Invoice = await response.json();
                expect(invoice.user_id).toBeNull();
                expect(invoice.invoicelines).toHaveLength(1);
                expect(invoice.invoicelines[0]).toMatchObject({ product_id: product.id, quantity: 2, unit_price: product.price });
                expect(invoice.total).toBeCloseTo(product.price * 2, 2);
            });
        });

        test("a guest checkout without the guest details is refused", async ({ request }) => {
            const cartId = await createCartWithItems(apiManager, request, [{ product_id: product.id, quantity: 1 }]);
            createdCartIds.push(cartId);

            const { guest_email, guest_first_name, guest_last_name, ...withoutGuest } = buildGuestInvoicePayload(address, cartId);
            const response = await apiManager.invoices().createGuestInvoice(request, withoutGuest);

            expect(response.status()).toBe(422);
            const { errors } = await response.json();
            for (const field of ["guest_email", "guest_first_name", "guest_last_name"]) {
                expect(errors).toHaveProperty(field);
            }
        });
    });
}
