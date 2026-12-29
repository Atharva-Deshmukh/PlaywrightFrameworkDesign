
import { test, expect } from '@playwright/test';

test.describe('toHaveScreenshot() expectation', () => {

    /*
    toHaveScreenshot():

    1. Captures a screenshot of the page or locator.
    2. Compares it pixel-by-pixel against the existing baseline screenshot.
    3. If the baseline does not exist, Playwright creates an actual
       screenshot and reports a test failure because there is nothing to compare.

    CONFIG SETTINGS:


        export default defineConfig({
            testDir: './tests',

            // Default template, used by toMatchSnapshot()
            snapshotPathTemplate:
                '{testDir}/__snapshots__/{testFilePath}/{arg}{ext}',

            expect: {
                // Specific template for screenshot assertions
                toHaveScreenshot: {
                pathTemplate:
                    '{testDir}/__screenshots__/{testFilePath}/{arg}{ext}',
                },

                // Specific template for ARIA assertions
                toMatchAriaSnapshot: {
                pathTemplate:
                    '{testDir}/__aria-snapshots__/{testFilePath}/{arg}{ext}',
                },
            },
        });


    Variable	        Meaning	                                                        Example resolved value (this repo)
    {testDir}	        Root directory where your tests are located	                    C:/LEARNING_REPOS/PlaywrightFrameworkDesign/tests   (testDir: './tests')
    {testFilePath}	    Relative path of the test file from testDir	                    0.PlaywrightConcepts/14.SnapshotTesting.spec.ts
    {arg}	            Snapshot name/path passed to the assertion, without extension	SS_PAGE_FIXTURE   (from toHaveScreenshot('SS_PAGE_FIXTURE.png'))
    {ext}	            File extension of the snapshot	                                .png   (for toMatchAriaSnapshot it is .aria.yml)

    Example: toHaveScreenshot('SS_PAGE_FIXTURE.png') in this file resolves to
    tests/__screenshots__/0.PlaywrightConcepts/14.SnapshotTesting.spec.ts/SS_PAGE_FIXTURE.png

    if we also include {projectName}: 
    tests/__screenshots__/chromium/login/login.spec.ts/homepage.png

    Although all three assertions use snapshot path templates, they produce different file types:
    
    Assertion	                    Generated snapshot
    toHaveScreenshot()	            Image file (.png)
    toMatchAriaSnapshot()	        Accessibility snapshot (.aria.yml)
    toMatchSnapshot()	            Depends on the snapshot content, e.g. .txt, .json

    */

    test('SS_PAGE_FIXTURE', async ({ page }) => {

        const url = 'https://practice-automation.com/tables/';
        const expectedPageTitle = 'Tables | Practice Automation';

        const headerLocator = page.locator(
            '.wp-block-heading:has-text("Simple Table")'
        );

        await page.goto(url);

        await expect(page).toHaveTitle(expectedPageTitle);
        await expect(headerLocator).toBeVisible();

        // Captures and compares the entire page screenshot.
        await expect(page).toHaveScreenshot('SS_PAGE_FIXTURE.png');
    });


    test('SS_LOCATOR', async ({ page }) => {

        const url = 'https://practice-automation.com/tables/';
        const expectedPageTitle = 'Tables | Practice Automation';

        const headerLocator = page.locator(
            '.wp-block-heading:has-text("Simple Table")'
        );

        await page.goto(url);

        await expect(page).toHaveTitle(expectedPageTitle);
        await expect(headerLocator).toBeVisible();

        // Captures and compares only the selected locator.
        const orangesLocator = page.locator('td:has-text("Oranges")');

        await expect(orangesLocator).toBeVisible();
        await expect(orangesLocator).toHaveScreenshot('SS_LOCATOR.png');
    });


    test('SS_FULLPAGE', async ({ page }) => {

        const url = 'https://practice-automation.com/tables/';
        const expectedPageTitle = 'Tables | Practice Automation';

        const headerLocator = page.locator(
            '.wp-block-heading:has-text("Simple Table")'
        );

        await page.goto(url);

        await expect(page).toHaveTitle(expectedPageTitle);
        await expect(headerLocator).toBeVisible();

        // Captures the complete page, including content below the viewport.
        await expect(page).toHaveScreenshot('SS_FULL_PAGE.png', {
            fullPage: true
        });
    });


    /*
    MASKING:

    Masks specific elements while taking a screenshot.

    The masked elements are covered with a solid color in the screenshot.
    Their original content is not compared.

    Useful when dynamic content changes frequently but we still want
    to validate the remaining page layout and appearance.
    */

    test('SS_MASKED', async ({ page }) => {

        const url = 'https://practice-automation.com/tables/';
        const expectedPageTitle = 'Tables | Practice Automation';

        const headerLocator = page.locator(
            '.wp-block-heading:has-text("Simple Table")'
        );

        await page.goto(url);

        await expect(page).toHaveTitle(expectedPageTitle);
        await expect(headerLocator).toBeVisible();

        // Elements to mask in the screenshot.
        const orangesLocator = page.locator('td:has-text("Oranges")');
        const marblesLocator = page.locator('td:has-text("Marbles")');

        await expect(page).toHaveScreenshot('SS_MASKED.png', {
            mask: [
                orangesLocator,
                marblesLocator
            ],
            fullPage: true
        });
    });

});


test.describe('toMatchSnapshot() expectation', () => {

    /*
    toMatchSnapshot():

    Used to compare actual values or serialized data against
    previously stored expected snapshots.

    Examples:
    - API response data
    - JSON objects
    - Arrays
    - Text content

    Example:

    test('JSON snapshot', async () => {

        const actualData = {
            name: 'John',
            age: 30
        };

        expect(actualData).toMatchSnapshot('user-data.json');

    });

    Note:
    toMatchSnapshot() is not limited to visual testing.
    For screenshots, prefer toHaveScreenshot() because it provides
    screenshot-specific comparison and stabilization features.
    */

});


test.describe('toMatchAriaSnapshot() expectation', () => {

    /*
    ARIA = Accessible Rich Internet Applications.

    ARIA provides attributes and roles that help assistive technologies
    understand web content and interactive elements.

    ARIA helps improve accessibility, particularly for users who rely
    on screen readers and other assistive technologies.

    Ways to improve accessibility:

    1. ARIA roles, labels and attributes.
    2. Keyboard navigation, such as using Tab to navigate interactive elements.
    3. Appropriate color contrast.
    4. Meaningful headings and semantic HTML.
    5. Accessible names for buttons, links and form controls.

    Where can we inspect ARIA?

    Chrome DevTools:
    1. Open the website.
    2. Right-click an element and select Inspect.
    3. Open the Accessibility section.
    4. Inspect its accessible name, role and other accessibility properties.

    ARIA snapshot testing:

    toMatchAriaSnapshot() compares the actual accessibility tree
    against the expected ARIA snapshot.

    Example:

    test('ARIA snapshot', async ({ page }) => {

        await page.goto('https://practice-automation.com/');

        await expect(page.locator('body')).toMatchAriaSnapshot(`
            - heading "Practice Automation" [level=1]
        `);

    });

    This helps detect unexpected changes in the accessibility structure.

    Important:
    ARIA snapshot testing checks the accessibility tree structure.
    It does not replace a complete accessibility audit.
    */

});