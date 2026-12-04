import { test } from "@playwright/test";
import { CartsApiSuite } from "@testFiles/api/contractBased/API_05_Carts";

test.describe("API_05_Carts", async () => {
    CartsApiSuite();
});
