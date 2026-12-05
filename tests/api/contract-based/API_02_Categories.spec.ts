import { test } from "@playwright/test";
import { CategoriesApiSuite } from "@testFiles/api/contractBased/API_02_Categories";

test.describe("API_02_Categories", async () => {
    CategoriesApiSuite();
});
