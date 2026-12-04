import { test, expect, APIRequestContext } from "@playwright/test";
import { ApiManager } from "@pages/api/apiManager";
import { buildGuestInvoicePayload, buildInvoicePayload, INVOICE_POSTCODE_QUERY, PostcodeAddress } from "@testdata/apiData";
import { getExistingProductId, loginAsAdmin, registerCustomerAndLogin, TestCustomer } from "@helpers/apiHelpers";
import type { Invoice, InvoicePayload, Paginated } from "@interfaces";

/**
 * InvoicesApiSuite - CRUD of /invoices
 *
 * given a customer who registered and logged in through the API, a product, and an address taken from /postcode-lookup
 * when creating (customer and guest), reading, searching, updating (PUT / PATCH) and changing the status of invoices
 * then every change must be visible through a follow-up GET, and the owner rules must hold
 *
 * An invoice cannot be deleted and a customer who owns one cannot be deleted either, so these tests leave
 * their invoices (and the customer) behind. The server is reseeded regularly, which clears them.
 */
export function InvoicesApiSuite() {

    const apiManager = new ApiManager();
    let adminToken: string;
    let customer: TestCustomer;
    let productId: string;
    let address: PostcodeAddress;
    let createdCartIds: string[] = [];

    /* A cart with one product: an invoice is created from a cart */
    async function createCartForInvoice(request: APIRequestContext): Promise<string> {
        const cartResponse = await apiManager.carts().createCart(request);
        expect(cartResponse.status()).toBe(201);
        const { id } = await cartResponse.json();
        createdCartIds.push(id);

        const itemResponse = await apiManager.carts().addItem(request, id, { product_id: productId, quantity: 1 });
        expect(itemResponse.status()).toBe(200);
        return id;
    }

    /* Setup for tests that need an existing invoice: creates one for the customer and returns it as the API stores it */
    async function createInvoiceForTest(request: APIRequestContext, overrides: Partial<InvoicePayload> = {}): Promise<{ invoice: Invoice; payload: InvoicePayload }> {
        const payload = buildInvoicePayload(address, await createCartForInvoice(request), overrides);
        const response = await apiManager.invoices().createInvoice(request, customer.accessToken, payload);
        expect(response.status()).toBe(201);

        const { id } = await response.json();
        const getResponse = await apiManager.invoices().getInvoiceById(request, customer.accessToken, id);
        return { invoice: await getResponse.json(), payload };
    }

    test.beforeAll('Register a customer, pick a product and look up a valid address', async ({ request }) => {
        adminToken = await loginAsAdmin(apiManager, request);
        customer = await registerCustomerAndLogin(apiManager, request);
        productId = await getExistingProductId(apiManager, request);

        const lookupResponse = await apiManager.postcode().lookupPostcode(request, INVOICE_POSTCODE_QUERY);
        expect(lookupResponse.status()).toBe(200);
        address = await lookupResponse.json();
    });

    /* The customer is only deleted when they own no invoice, which the API answers with 409 otherwise; that is not asserted */
    test.afterAll('Delete the carts and the customer created by the tests', async ({ request }) => {
        for (const cartId of createdCartIds) {
            await apiManager.carts().deleteCart(request, cartId);
        }
        createdCartIds = [];
        await apiManager.users().deleteUser(request, adminToken, customer.id);
    });

    test.describe("Invoices - /invoices", () => {

        test("POST /invoices creates an invoice from a cart", async ({ request }) => {
            const payload = buildInvoicePayload(address, await createCartForInvoice(request));

            const response = await apiManager.invoices().createInvoice(request, customer.accessToken, payload);
            expect(response.status()).toBe(201);

            const created = await response.json();
            expect(created).toMatchObject({ billing_street: payload.billing_street, billing_city: payload.billing_city, billing_country: payload.billing_country });
            expect(created.invoice_number).toMatch(/^INV-\d+$/);
            expect(created.total).toBeGreaterThan(0);

            await test.step("The invoice can be read back with its lines and payment", async () => {
                const getResponse = await apiManager.invoices().getInvoiceById(request, customer.accessToken, created.id);
                expect(getResponse.status()).toBe(200);

                const invoice: Invoice = await getResponse.json();
                expect(invoice).toMatchObject({ id: created.id, user_id: customer.id, status: "AWAITING_FULFILLMENT" });
                expect(invoice.invoicelines).toHaveLength(1);
                expect(invoice.invoicelines[0].product_id).toBe(productId);
            });
        });

        test("POST /invoices with empty fields is rejected with the missing fields", async ({ request }) => {
            const response = await apiManager.invoices().createInvoice(request, customer.accessToken, {});

            expect(response.status()).toBe(422);
            const errors = await response.json();
            for (const field of ["billing_street", "billing_city", "billing_country", "payment_method", "cart_id"]) {
                expect(errors).toHaveProperty(field);
            }
        });

        test("POST /invoices with a city that does not belong to the country is rejected", async ({ request }) => {
            const payload = buildInvoicePayload(address, await createCartForInvoice(request), { billing_city: "Nowhereville" });

            const response = await apiManager.invoices().createInvoice(request, customer.accessToken, payload);
            expect(response.status()).toBe(422);
            expect(await response.json()).toHaveProperty("billing_country");
        });

        test("POST /invoices with an invalid token is rejected", async ({ request }) => {
            const payload = buildInvoicePayload(address, await createCartForInvoice(request));

            const response = await apiManager.invoices().createInvoice(request, "not-a-real-token", payload);
            expect(response.status()).toBe(401);
        });

        test("POST /invoices/guest creates an invoice that belongs to no user", async ({ request }) => {
            const payload = buildGuestInvoicePayload(address, await createCartForInvoice(request));

            const response = await apiManager.invoices().createGuestInvoice(request, payload);
            expect(response.status()).toBe(201);

            const created = await response.json();
            expect(created.user_id).toBeNull();
            expect(created.invoice_number).toMatch(/^INV-\d+$/);
        });

        test("POST /invoices/guest with empty fields is rejected with the missing fields", async ({ request }) => {
            const response = await apiManager.invoices().createGuestInvoice(request, {});

            expect(response.status()).toBe(422);
            const { errors } = await response.json();
            for (const field of ["guest_email", "guest_first_name", "guest_last_name", "payment_method"]) {
                expect(errors).toHaveProperty(field);
            }
        });

        test("GET /invoices lists the invoices of the customer, including a new one", async ({ request }) => {
            const { invoice } = await createInvoiceForTest(request);

            const response = await apiManager.invoices().getInvoices(request, customer.accessToken);
            expect(response.status()).toBe(200);

            const page: Paginated<Invoice> = await response.json();
            expect(page.current_page).toBe(1);
            expect(page.data.map(item => item.id)).toContain(invoice.id);
        });

        test("GET /invoices lists the invoices of every customer for an admin", async ({ request }) => {
            const response = await apiManager.invoices().getInvoices(request, adminToken);
            expect(response.status()).toBe(200);

            const page: Paginated<Invoice> = await response.json();
            expect(page.total).toBeGreaterThanOrEqual(0);
            expect(Array.isArray(page.data)).toBe(true);
        });

        test("GET /invoices with an invalid token is rejected", async ({ request }) => {
            const response = await apiManager.invoices().getInvoices(request, "not-a-real-token");
            expect(response.status()).toBe(401);
        });

        test("GET /invoices/{id} returns the invoice", async ({ request }) => {
            const { invoice, payload } = await createInvoiceForTest(request);

            const response = await apiManager.invoices().getInvoiceById(request, customer.accessToken, invoice.id);
            expect(response.status()).toBe(200);
            expect(await response.json()).toMatchObject({
                id: invoice.id,
                invoice_number: invoice.invoice_number,
                billing_street: payload.billing_street,
                billing_postal_code: payload.billing_postal_code,
            });
        });

        test("GET /invoices/{id} for an unknown id returns 404", async ({ request }) => {
            const response = await apiManager.invoices().getInvoiceById(request, customer.accessToken, "does-not-exist");
            expect(response.status()).toBe(404);
        });

        test("PUT /invoices/{id} replaces the billing details", async ({ request }) => {
            const { invoice, payload } = await createInvoiceForTest(request);
            const newValues = { ...payload, billing_street: "Replaced Street 99" };

            const response = await apiManager.invoices().updateInvoice(request, customer.accessToken, invoice.id, newValues);
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ success: true });

            await test.step("The new street is stored", async () => {
                const getResponse = await apiManager.invoices().getInvoiceById(request, customer.accessToken, invoice.id);
                expect(await getResponse.json()).toMatchObject({ id: invoice.id, billing_street: "Replaced Street 99" });
            });
        });

        test("PATCH /invoices/{id} changes only the field that is sent", async ({ request }) => {
            const { invoice } = await createInvoiceForTest(request);

            const response = await apiManager.invoices().patchInvoice(request, customer.accessToken, invoice.id, { billing_street: "Patched Street 1" });
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ success: true });

            await test.step("The street changed and the city did not", async () => {
                const getResponse = await apiManager.invoices().getInvoiceById(request, customer.accessToken, invoice.id);
                expect(await getResponse.json()).toMatchObject({ id: invoice.id, billing_street: "Patched Street 1", billing_city: invoice.billing_city });
            });
        });

        test("PUT and PATCH /invoices/{id} are refused for someone who does not own the invoice", async ({ request }) => {
            const { invoice, payload } = await createInvoiceForTest(request);

            const putResponse = await apiManager.invoices().updateInvoice(request, adminToken, invoice.id, { ...payload, billing_street: "Not Yours 1" });
            expect(putResponse.status()).toBe(404);

            const patchResponse = await apiManager.invoices().patchInvoice(request, adminToken, invoice.id, { billing_street: "Not Yours 2" });
            expect(patchResponse.status()).toBe(404);

            await test.step("The invoice is unchanged", async () => {
                const getResponse = await apiManager.invoices().getInvoiceById(request, customer.accessToken, invoice.id);
                expect((await getResponse.json()).billing_street).toBe(invoice.billing_street);
            });
        });

        test("PUT /invoices/{id}/status changes the status and its message", async ({ request }) => {
            const { invoice } = await createInvoiceForTest(request);

            const response = await apiManager.invoices().updateInvoiceStatus(request, adminToken, invoice.id, { status: "SHIPPED", status_message: "On its way" });
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ success: true });

            await test.step("The new status is stored", async () => {
                const getResponse = await apiManager.invoices().getInvoiceById(request, customer.accessToken, invoice.id);
                expect(await getResponse.json()).toMatchObject({ id: invoice.id, status: "SHIPPED", status_message: "On its way" });
            });
        });

        test("PUT /invoices/{id}/status with a status that does not exist is rejected", async ({ request }) => {
            const { invoice } = await createInvoiceForTest(request);

            const response = await apiManager.invoices().updateInvoiceStatus(request, adminToken, invoice.id, { status: "NOT_A_STATUS" });
            expect(response.status()).toBe(422);
            expect((await response.json()).errors).toHaveProperty("status");
        });

        test("GET /invoices/search finds an invoice by its number", async ({ request }) => {
            const { invoice } = await createInvoiceForTest(request);

            const response = await apiManager.invoices().searchInvoices(request, customer.accessToken, { q: invoice.invoice_number });
            expect(response.status()).toBe(200);

            const page: Paginated<Invoice> = await response.json();
            expect(page.data.map(item => item.invoice_number)).toContain(invoice.invoice_number);
        });

        test("GET /invoices/search with an invalid token is rejected", async ({ request }) => {
            const response = await apiManager.invoices().searchInvoices(request, "not-a-real-token", { q: "INV" });
            expect(response.status()).toBe(401);
        });

        /* The PDF is generated in the background: right after the invoice is created the answer is 400 NOT_INITIATED, a moment later 200 INITIATED */
        test("GET /invoices/{number}/download-pdf-status reports the state of the PDF", async ({ request }) => {
            const { invoice } = await createInvoiceForTest(request);

            const response = await apiManager.invoices().getPdfStatus(request, customer.accessToken, invoice.invoice_number);
            expect([200, 400]).toContain(response.status());
            expect((await response.json()).status).toMatch(/^(NOT_INITIATED|INITIATED)$/);
        });

        test("GET /invoices/{number}/download-pdf has no document until the PDF is generated", async ({ request }) => {
            const { invoice } = await createInvoiceForTest(request);

            const response = await apiManager.invoices().downloadPdf(request, customer.accessToken, invoice.invoice_number);
            expect(response.status()).toBe(404);
        });

        test("DELETE /invoices/{id} is not allowed and keeps the invoice", async ({ request }) => {
            const { invoice } = await createInvoiceForTest(request);

            const response = await apiManager.invoices().deleteInvoice(request, adminToken, invoice.id);
            expect(response.status()).toBe(405);

            await test.step("The invoice still exists", async () => {
                const getResponse = await apiManager.invoices().getInvoiceById(request, customer.accessToken, invoice.id);
                expect(getResponse.status()).toBe(200);
            });
        });
    });
}
