import { test } from "@playwright/test";
import { ProductsApiSuite } from "@testFiles/api/contractBased/API_03_Products";

test.describe("API_03_Products", async () => {
    ProductsApiSuite();
});
