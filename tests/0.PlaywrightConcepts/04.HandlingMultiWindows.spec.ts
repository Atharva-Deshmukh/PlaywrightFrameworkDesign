import { test, expect, chromium } from '@playwright/test';

/* In Playwright, page = window
   To handle multiple pages/windows -- create new page instances from browserContext
*/

test.skip('Important concept. page.context() is same as browser context from which this page is generated', async ({browser}) => {
    const browserContext = await browser.newContext();

    const page1 = await browserContext.newPage();
    const page2 = await browserContext.newPage();

    console.log(page1.context() === browserContext); // true
    console.log(page2.context() === browserContext); // true

    console.log(page1.context() === page2.context()); // true
});

test.skip('Page and browser context concepts (Browser >> BrowserContext >> Page/tab/window)', async () => {

    /* We can create different browser instances by importing different browser modules */
    const browserInstance = await chromium.launch();

    /* Create a new browser context */
    const browserContext = await browserInstance.newContext();

    const page1 = await browserContext.newPage();
    const page2 = await browserContext.newPage();

    const allPages = await browserContext.pages();
    expect(allPages.length).toBe(2); // Verify that we have 2 pages

    await page1.goto('https://opensource-demo.orangehrmlive.com/web/index.php/auth/login');
    expect(await page1.title()).toBe('OrangeHRM');

    await page2.goto('https://www.orangehrm.com/');
    expect(await page2.title()).toBe('Human Resources Management Software | OrangeHRM HR Software');
});


test('Handling new page/tab - From current page, when some link is clicked - wait for page event to be fired', async () => {

    /* Launch a browser instance */
    const browserInstance = await chromium.launch();

    /* Create a new browser context */
    const browserContext = await browserInstance.newContext();

    const page1 = await browserContext.newPage();

    await page1.goto('https://practice-automation.com/window-operations/');
    await expect(page1).toHaveTitle('Window Operations | Practice Automation');

    const newTabButton = page1.locator('[onClick="newTab()"]');
    await expect(newTabButton).toBeVisible();

    /*
       Handle the new tab.

       Promise.all() ensures that the page event listener is registered before clicking the link.

        NOTE: Avoid this way of writing as if promise is in pending state, then there is no error handling
        
        const pagePromise = browserContext.waitForEvent('page');
        await newTabButton.click();
        const newPage = await pagePromise;
        await newPage.waitForLoadState();   // Wait for the new page to fully load
    */
    const [newPage] = await Promise.all([
        browserContext.waitForEvent('page'),
        newTabButton.click()
    ]);

    /* Wait for the new page to load */
    await newPage.waitForLoadState('domcontentloaded');

    await expect(newPage).toHaveTitle('automateNow | The Best FREE Software Online Training Platform');
    await browserInstance.close();
});


test('Handling new page/tab replacing the current one - Simply wait for URL to update, no page event fired', async ({browser}) => {

    const browserContext = await browser.newContext();
    const page = await browserContext.newPage();

    await page.goto('https://practice-automation.com/window-operations/');
    await expect(page).toHaveTitle('Window Operations | Practice Automation');

    const replaceTabButton = page.locator('[onClick="newWindowSelf()"]');
    await expect(replaceTabButton).toBeVisible();

    await Promise.all([
        replaceTabButton.click(),
        page.waitForURL("https://automatenow.io/")
    ]);

    await expect(page).toHaveTitle("automateNow | The Best FREE Software Online Training Platform");

});

test('Handling Child tab/window/popup - wait for popup event', async ({browser}) => {

    const browserContext = await browser.newContext();
    const page = await browserContext.newPage();

    await page.goto('https://practice-automation.com/window-operations/');
    await expect(page).toHaveTitle('Window Operations | Practice Automation');

    const newWindowButton = page.locator('[onClick="newWindow()"]');
    await expect(newWindowButton).toBeVisible();

    /*
            waits for popups for all the pages in the browser context of parent page

            const [childWindowPage] = await Promise.all([
                newWindowButton.click(),
                page.context().waitForEvent('popup')
            ]);
    */

    /* waits for popups for only this specific page */
    const [childWindowPage] = await Promise.all([
        page.waitForEvent('popup'),
        newWindowButton.click()
    ]);

    /* Wait for child window to load */
    await childWindowPage.waitForLoadState('domcontentloaded');


    await expect(childWindowPage).toHaveTitle("automateNow | The Best FREE Software Online Training Platform")
});

test('Handling MULTI popups', async ({page}) => {

    const multiPopupButton = await page.locator('#PopUp');

    await page.goto('https://testautomationpractice.blogspot.com/');
    expect(await page.title()).toBe('Automation Testing Practice');
    
    expect(multiPopupButton).toBeVisible();

    /* Capture all popup promises and wait for all of them to resolve */
    const popupPromise1 = page.waitForEvent('popup');
    const popupPromise2 = page.waitForEvent('popup');

    await multiPopupButton.click();

    // Wait for both popups to open
    const [popup1, popup2] = await Promise.all([popupPromise1, popupPromise2]);

    await popup1.waitForLoadState();
    await popup2.waitForLoadState();

    expect(await popup1.title()).not.toBe('');
    expect(await popup2.title()).not.toBe('');
});

 