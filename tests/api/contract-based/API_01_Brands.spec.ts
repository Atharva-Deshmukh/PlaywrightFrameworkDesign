import { test } from "@playwright/test";
import { BrandsApiSuite } from "@testFiles/API_01_Brands";

test.describe("API_01_Brands", async () => {
    BrandsApiSuite();
});
