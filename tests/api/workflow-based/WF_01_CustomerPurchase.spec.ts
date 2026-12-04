import { test } from "@playwright/test";
import { CustomerPurchaseWorkflow } from "@testFiles/api/workflowBased/WF_01_CustomerPurchase";

test.describe("WF_01_CustomerPurchase", async () => {
    CustomerPurchaseWorkflow();
});
