import { test, expect } from "@playwright/test";
import { ApiManager } from "@pages/api/apiManager";
import type { ReportName } from "@pages/api/reportsApi";
import { loginAsAdmin, registerCustomerAndLogin, TestCustomer } from "@helpers/apiHelpers";

/**
 * ReportsApiSuite - the read-only /reports routes
 *
 * given an admin access token obtained once through the API
 * when reading each report
 * then an admin must get a list shaped as documented, and anyone else must be refused (401 without a token, 403 for a customer)
 */
export function ReportsApiSuite() {

    const apiManager = new ApiManager();
    let adminToken: string;
    let customer: TestCustomer;

    /* The keys every row of the report must have. A report can be empty, so the rows are only checked when there are some */
    const reports: { name: ReportName; query?: Record<string, string>; rowKeys: string[] }[] = [
        { name: "total-sales-per-country", rowKeys: ["billing_country", "total_sales"] },
        { name: "top10-purchased-products", rowKeys: ["name", "count"] },
        { name: "top10-best-selling-categories", rowKeys: ["category_name", "total_earned"] },
        { name: "total-sales-of-years", query: { years: "3" }, rowKeys: ["year", "total"] },
        { name: "average-sales-per-month", query: { year: String(new Date().getFullYear()) }, rowKeys: ["month", "average", "amount"] },
        { name: "average-sales-per-week", query: { year: String(new Date().getFullYear()) }, rowKeys: ["week", "average", "amount"] },
        { name: "customers-by-country", rowKeys: ["amount", "country"] },
    ];

    test.beforeAll('Log in as admin and register a customer', async ({ request }) => {
        adminToken = await loginAsAdmin(apiManager, request);
        customer = await registerCustomerAndLogin(apiManager, request);
    });

    test.afterAll('Delete the customer created for the tests', async ({ request }) => {
        await apiManager.users().deleteUser(request, adminToken, customer.id);
    });

    test.describe("Reports - /reports", () => {

        for (const report of reports) {
            test(`GET /reports/${report.name} returns the report for an admin`, async ({ request }) => {
                const response = await apiManager.reports().getReport(request, adminToken, report.name, report.query);
                expect(response.status()).toBe(200);

                const rows: Record<string, unknown>[] = await response.json();
                expect(Array.isArray(rows)).toBe(true);
                for (const row of rows) {
                    for (const key of report.rowKeys) {
                        expect(row).toHaveProperty(key);
                    }
                }
            });
        }

        test("GET /reports/total-sales-of-years returns the current year and the years before it", async ({ request }) => {
            const response = await apiManager.reports().getReport(request, adminToken, "total-sales-of-years", { years: "3" });
            expect(response.status()).toBe(200);

            const rows: { year: number }[] = await response.json();
            const thisYear = new Date().getFullYear();
            expect(rows.map(row => row.year)).toEqual([thisYear - 3, thisYear - 2, thisYear - 1, thisYear]);
        });

        test("GET /reports/average-sales-per-month returns the twelve months of the year", async ({ request }) => {
            const response = await apiManager.reports().getReport(request, adminToken, "average-sales-per-month", { year: String(new Date().getFullYear()) });
            expect(response.status()).toBe(200);

            const rows: { month: number }[] = await response.json();
            expect(rows.map(row => row.month)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
        });

        test("GET /reports/customers-by-country with an invalid token is rejected", async ({ request }) => {
            const response = await apiManager.reports().getReport(request, "not-a-real-token", "customers-by-country");
            expect(response.status()).toBe(401);
        });

        test("GET /reports/customers-by-country is forbidden for a customer", async ({ request }) => {
            const response = await apiManager.reports().getReport(request, customer.accessToken, "customers-by-country");
            expect(response.status()).toBe(403);
        });
    });
}
