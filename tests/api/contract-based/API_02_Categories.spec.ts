import { test } from "@playwright/test";
import { CategoriesApiSuite } from "@testFiles/api/API_02_Categories";

test.describe("API_02_Categories", async () => {
    CategoriesApiSuite();
});
