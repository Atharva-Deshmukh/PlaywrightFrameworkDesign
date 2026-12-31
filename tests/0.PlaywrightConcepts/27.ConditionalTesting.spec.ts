import { test, expect } from '@playwright/test';

// --------------------------------------------------
// 1. Skip or Focus Entire Tests Conditionally
// --------------------------------------------------

test('Run only in Chromium', async ({ browserName, page }) => {

    test.skip(browserName !== 'chromium', 'Only supported in Chromium');

    await page.goto('https://example.com');

    await expect(page).toHaveTitle(/Example/);

    /*
     * Conditional test execution:
     *
     * test.skip(condition, reason)
     *   -> Skip test when condition is true.
     *
     * test.fixme(condition, reason)
     *   -> Mark test as known to be incomplete/failing.
     *
     * test.fail(condition, reason)
     *   -> Execute test but expect it to fail.
     *
     * test.only()
     *   -> Run only the focused test (avoid committing this).
     */
});


// --------------------------------------------------
// 2. Execute Different Steps Based on Browser
// --------------------------------------------------

test('Run different steps based on browser', async ({ browserName, page }) => {

    await page.goto('https://example.com');

    if (browserName === 'firefox') {

        await page.locator('#firefox-only-button').click();

    } else if (browserName === 'chromium') {

        await page.locator('#default-button').click();

    } else if (browserName === 'webkit') {

        await page.locator('#webkit-only-button').click();

    }

});


// --------------------------------------------------
// 3. Conditional Expectations
// --------------------------------------------------

test('Conditional expectations based on environment', async ({ page }) => {

    const environment = process.env.ENV ?? 'production';

    await page.goto('https://example.com');

    if (environment === 'staging') {

        await expect(page.locator('h1')).toHaveText('Welcome to Staging');

    } else {

        await expect(page.locator('h1')).toHaveText('Welcome');

    }

});


// --------------------------------------------------
// 4. Conditional Locator Existence
// --------------------------------------------------

test('Conditional locator existence', async ({ page }) => {

    await page.goto('https://example.com');

    const specialButton = page.locator('#special');

    // Check whether the element exists and is visible
    if (await specialButton.isVisible()) {

        await specialButton.click();

    } else {

        console.log('Special button is not visible');

    }

});