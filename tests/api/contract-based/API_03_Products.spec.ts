import { test } from "@playwright/test";
import { ProductsApiSuite } from "@testFiles/api/API_03_Products";

test.describe("API_03_Products", async () => {
    ProductsApiSuite();
});
