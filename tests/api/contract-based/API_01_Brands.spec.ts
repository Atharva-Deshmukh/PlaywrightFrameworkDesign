import { test } from "@playwright/test";
import { BrandsApiSuite } from "@testFiles/api/contractBased/API_01_Brands";

test.describe("API_01_Brands", async () => {
    BrandsApiSuite();
});
