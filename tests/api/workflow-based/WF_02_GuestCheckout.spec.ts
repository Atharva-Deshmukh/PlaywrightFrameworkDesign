import { test } from "@playwright/test";
import { GuestCheckoutWorkflow } from "@testFiles/api/workflowBased/WF_02_GuestCheckout";

test.describe("WF_02_GuestCheckout", async () => {
    GuestCheckoutWorkflow();
});
