
import { test, expect } from '@playwright/test';

const url = 'https://rahulshettyacademy.com/AutomationPractice/';
const expectedPageTitle = 'Practice Page';

// Common page validation function
async function verifyPage(page: import('@playwright/test').Page) {
    const headerLocator = page.locator('h1:has-text("Practice Page")');

    await page.goto(url);
    await expect(page).toHaveTitle(expectedPageTitle);
    await expect(headerLocator).toBeVisible();
}

test('Cookies', async ({ page }) => {

    await verifyPage(page);

    const context = page.context();

    /*
     * Get cookies associated with the specified URL.
     * If no URL is provided, all cookies in the context are returned.
     */
    const cookies = await context.cookies(url);

    console.log('Cookie names -> ', cookies.map(cookie => cookie.name));

    expect(cookies.length).toBeGreaterThan(0);

    // Get a specific cookie
    const xsrfCookie = cookies.find(cookie => cookie.name === 'XSRF-TOKEN');

    expect(xsrfCookie).toBeDefined();
    expect(xsrfCookie?.value).toBeTruthy();

    /*
     * Add a new cookie
     */
    await context.addCookies([{
        name: 'AD_COOKIE',
        value: 'AD_COOKIE_VALUE',
        domain: 'rahulshettyacademy.com',
        path: '/',
        httpOnly: false,
        secure: false,
        sameSite: 'Lax',
        expires: Math.floor(Date.now() / 1000) + 3600
    }]);

    // Verify newly added cookie
    const updatedCookies = await context.cookies(url);

    const testCookie = updatedCookies.find(
        cookie => cookie.name === 'AD_COOKIE'
    );

    expect(testCookie).toBeDefined();
    expect(testCookie?.value).toBe('AD_COOKIE_VALUE');

    /*
     * Delete only the cookie added by this test.
     */
    await context.clearCookies({
        name: 'AD_COOKIE'
    });

    // Verify cookie deletion
    const cookiesAfterDelete = await context.cookies(url);

    const deletedCookie = cookiesAfterDelete.find(
        cookie => cookie.name === 'AD_COOKIE'
    );

    expect(deletedCookie).toBeUndefined();
});


/*
 * Playwright does not provide Cypress-style direct commands
 * for localStorage. Use page.evaluate() to access it.
 */
test('Local Storage', async ({ page }) => {

    await verifyPage(page);

    // Set localStorage
    await page.evaluate(() => {
        localStorage.setItem('myKey', 'myValue');
    });

    // Get localStorage as a plain JavaScript object
    const localStorageData = await page.evaluate(() => {
        return Object.fromEntries(
            Object.entries(localStorage)
        );
    });

    console.log('Local Storage -> ', localStorageData);

    // Verify localStorage value
    expect(localStorageData).toEqual({
        myKey: 'myValue'
    });
});


/*
 * Session Storage
 */
test('Session Storage', async ({ page }) => {

    await verifyPage(page);

    // Set sessionStorage
    await page.evaluate(() => {
        sessionStorage.setItem('mySessionKey', 'mySessionValue');
    });

    // Get sessionStorage as a plain JavaScript object
    const sessionStorageData = await page.evaluate(() => {
        return Object.fromEntries(
            Object.entries(sessionStorage)
        );
    });

    console.log('Session Storage -> ', sessionStorageData);

    // Verify sessionStorage value
    expect(sessionStorageData).toEqual({
        mySessionKey: 'mySessionValue'
    });
});