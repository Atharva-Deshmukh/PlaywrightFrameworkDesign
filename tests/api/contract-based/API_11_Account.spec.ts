import { test } from "@playwright/test";
import { AccountApiSuite } from "@testFiles/api/contractBased/API_11_Account";

test.describe("API_11_Account", async () => {
    AccountApiSuite();
});
