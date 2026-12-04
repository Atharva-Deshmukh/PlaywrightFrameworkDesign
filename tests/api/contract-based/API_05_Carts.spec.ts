import { test } from "@playwright/test";
import { CartsApiSuite } from "@testFiles/api/API_05_Carts";

test.describe("API_05_Carts", async () => {
    CartsApiSuite();
});
