import { test } from "@playwright/test";
import { AccountLifecycleWorkflow } from "@testFiles/api/workflowBased/WF_03_AccountLifecycle";

test.describe("WF_03_AccountLifecycle", async () => {
    AccountLifecycleWorkflow();
});
