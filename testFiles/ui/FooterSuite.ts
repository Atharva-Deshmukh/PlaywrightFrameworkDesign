import { test, expect } from "@fixtures";
import { LearnLinkKey, LEARN_AND_EXPLORE_LINKS, BANNER_CREDIT_LINKS, PRIVACY_POLICY_PATH } from "@testdata/footerData";
import { APP_CONSTANTS } from "@constants/appConstants";

const LEARN_LINK_KEYS = Object.keys(LEARN_AND_EXPLORE_LINKS) as LearnLinkKey[];

/**
 * FooterSuiteWorkflows
 *
 * given an admin user's auth state has already been restored and the user is on the home page
 * when using the footer
 * then
 *   1. the "Learn & Explore" section should show Learn Test Automation, API Spector and GitHub
 *   2. clicking each of those three should open its site in a new tab
 *   3. the Privacy Policy link should open the privacy page, and the Barn Images and Unsplash credits should open in new tabs
 */
export function FooterSuiteWorkflows() {

    test.beforeEach('Navigate to home page', async ({ pageManager_AdminUser }) => {
        await pageManager_AdminUser.homePage().navigateToHome();
    });

    test('Footer test suite', async ({ pageManager_AdminUser }) => {
        const homePage = pageManager_AdminUser.homePage();
        const footer = homePage.footer;

        // The Learn & Explore section exists only in the production build of the app (see APP_CONSTANTS.IS_LOCAL_APP)
        if (APP_CONSTANTS.IS_LOCAL_APP) {
            test.info().annotations.push({ type: 'skipped steps', description: 'Learn & Explore is production-only, not rendered by the local app' });
        } else {
            await test.step('Verify the Learn & Explore section shows all three links', async () => {
                await expect(footer.learnAndExploreSection).toBeVisible();
                for (const key of LEARN_LINK_KEYS) {
                    await footer.verifyLearnLinkTitleIsVisible(key);
                }
            });

            await test.step('Click each Learn & Explore link and verify the URL opened in a new tab', async () => {
                for (const key of LEARN_LINK_KEYS) {
                    await footer.clickLearnLinkAndVerifyNewTab(key);
                }
            });
        }

        await test.step('Verify the Privacy Policy link opens the privacy page', async () => {
            await footer.clickPrivacyPolicy();
            await expect(homePage.page).toHaveURL(PRIVACY_POLICY_PATH);
            await homePage.navigateToHome();
        });

        await test.step('Verify the Barn Images and Unsplash credit links open in new tabs', async () => {
            await footer.clickBannerCreditAndVerifyNewTab(footer.barnImagesLink, BANNER_CREDIT_LINKS.barnImages);
            await footer.clickBannerCreditAndVerifyNewTab(footer.unsplashLink, BANNER_CREDIT_LINKS.unsplash);
        });
    });
}
