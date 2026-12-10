import { test } from "@fixtures";

/**
 * LiveFeedSuiteWorkflows
 *
 * given an admin user's auth state has already been restored and the user is on the home page
 * when using the "Live shop activity" widget
 * then
 *   1. clicking the live feed toggle should open the window with its header
 *   2. random sales should start streaming in and the sales count should become greater than 0
 *   3. clicking Clear should reset the sales count to 0
 *   4. once a new sale arrives, clicking Close should close the window
 *   5. the badge on the toggle should show a count greater than 0
 */
export function LiveFeedSuiteWorkflows() {

    test.beforeEach('Navigate to home page', async ({ pageManager_AdminUser }) => {
        await pageManager_AdminUser.homePage().navigateToHome();
    });

    test('Live feed test suite', async ({ pageManager_AdminUser }) => {
        const liveActivity = pageManager_AdminUser.homePage().liveActivity;

        await test.step('Open the live feed and verify its header', async () => {
            await liveActivity.open();
            await liveActivity.verifyHeaderIsVisible();
        });

        await test.step('Verify live sales start streaming in', async () => {
            await liveActivity.verifySalesCountIsPositive();
        });

        await test.step('Clear the feed and verify the sales count resets to 0', async () => {
            await liveActivity.clear();
            await liveActivity.verifySalesCountIsZero();
        });

        await test.step('Wait for a new sale, then close the live feed window', async () => {
            // The badge counts the sales held when the window closes, so the cleared feed must refill first
            await liveActivity.verifySalesCountIsPositive();
            await liveActivity.close();
        });

        await test.step('Verify the badge shows a count greater than 0', async () => {
            await liveActivity.verifyBadgeCountIsPositive();
        });
    });
}
