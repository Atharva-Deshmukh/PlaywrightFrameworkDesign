import { test } from "@playwright/test";
import { ReportsApiSuite } from "@testFiles/API_12_Reports";

test.describe("API_12_Reports", async () => {
    ReportsApiSuite();
});
