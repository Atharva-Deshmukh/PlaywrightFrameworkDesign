import { test } from "@playwright/test";
import { InvoicesApiSuite } from "@testFiles/api/API_07_Invoices";

test.describe("API_07_Invoices", async () => {
    InvoicesApiSuite();
});
