import { test } from "@playwright/test";
import { CustomerPurchaseWorkflow } from "@testFiles/WF_01_CustomerPurchase";

test.describe("WF_01_CustomerPurchase", async () => {
    CustomerPurchaseWorkflow();
});
