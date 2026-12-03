import { test } from "@playwright/test";
import { GuestCheckoutWorkflow } from "@testFiles/WF_02_GuestCheckout";

test.describe("WF_02_GuestCheckout", async () => {
    GuestCheckoutWorkflow();
});
