import { test } from "@fixtures";
import { CONTACT_MESSAGE, CONTACT_SUCCESS_MESSAGE } from "@testdata/contactData";
import { getUser } from "../../Users";

/**
 * ContactSuiteWorkflows
 *
 * given an admin user's auth state has already been restored and the user is on the home page
 * when opening Contact from the navbar and submitting the contact form
 * then
 *   1. the contact page should open with the "Contact" heading and greet the logged-in user by name
 *   2. the form (subject, message, attachment only) should accept the details and an empty .txt attachment
 *   3. clicking Send should replace the form with the success message
 */
export function ContactSuiteWorkflows() {

    test.beforeEach('Navigate to home page', async ({ pageManager_AdminUser }) => {
        await pageManager_AdminUser.homePage().navigateToHome();
    });

    test('contact functionality workflow', async ({ pageManager_AdminUser }) => {
        const homePage = pageManager_AdminUser.homePage();
        const contactPage = pageManager_AdminUser.contactPage();

        await test.step('Open Contact from the navbar and verify the contact page', async () => {
            await homePage.navbar.openContact();
            await contactPage.verifyContactPageIsReached();
            await contactPage.verifyGreeting(getUser('admin_user_1').displayName);
        });

        await test.step('Fill the contact form', async () => {
            await contactPage.fillContactForm(CONTACT_MESSAGE);
        });

        await test.step('Click Send', async () => {
            await contactPage.clickSend();
        });

        await test.step('Verify the submission success message', async () => {
            await contactPage.verifySubmissionSuccess(CONTACT_SUCCESS_MESSAGE);
        });
    });
}
