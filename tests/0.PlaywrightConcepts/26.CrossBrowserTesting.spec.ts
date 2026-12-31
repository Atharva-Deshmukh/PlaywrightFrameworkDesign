import { test, expect, chromium, Browser, firefox, BrowserContext, Page } from '@playwright/test';

/*
  There are two ways of cross browser testing

  1. Using the --browser flag (Playwright Test)
  2. Using chromium.launch() and firefox.launch() (Playwright Library)

  Feature	                    --browser flag	        browser.launch()
  Test execution	            Automatically managed	  You manage execution
  Best for	                  Cross-browser testing	  Custom automation scripts

- For automation testing with Playwright: Use playwright.config.js with multiple projects. 
  This is the recommended approach.
- For standalone browser automation: Use chromium.launch() or firefox.launch().
*/

test('Way-1. Using the --browser flag (Playwright Test)', async ({ page }) => {

  /* NOTE: Error: Cannot use --browser option when configuration file defines projects. 
     Specify browserName in the projects instead.

     Hence we have config already set with project

         {
           name: 'concepts',
           retries: 0,
           use: { ...devices['Desktop Chrome'], video: 'on' },
           workers: 1
         },
         {
           name: 'concepts-firefox',
           retries: 0,
           use: { ...devices['Desktop Firefox'], video: 'on' },
           workers: 1
         },

         Command: yarn run playwright test tests/0.PlaywrightConcepts/26.CrossBrowserTesting.spec.ts --project=concepts-firefox 
  */

  const hoverLocator = page.locator('#mouse_over');

  await page.goto('https://practice-automation.com/hover/', {waitUntil: 'domcontentloaded'});

  await expect(page).toHaveTitle('Hover | Practice Automation');
  await expect(hoverLocator).toBeVisible();

  await hoverLocator.hover();
  await expect(hoverLocator).toHaveText("You did it!");
});


/* this function helps generalising page variable, for multi browser testing */
async function verifyHoverFunctionality(page: Page) {

  // Navigate to application
  await page.goto('https://practice-automation.com/hover/', {
    waitUntil: 'domcontentloaded'
  });

  // Locator definition (common for both browsers)
  const hoverLocator = page.locator('#mouse_over');

  // Assertions and actions
  await expect(page).toHaveTitle('Hover | Practice Automation');
  await expect(hoverLocator).toBeVisible();

  await hoverLocator.hover();
  await expect(hoverLocator).toHaveText('You did it!');
}

test('Way-2. Using chromium.launch() and firefox.launch() (Playwright Library)', async () => {

 // Launch Chrome
  const chromeBrowser: Browser = await chromium.launch({
    channel: 'chrome'
  });

  const chromeContext: BrowserContext = await chromeBrowser.newContext();
  const chromePage: Page = await chromeContext.newPage();

  // Execute common test steps - Pass that browser's page as param
  await verifyHoverFunctionality(chromePage);

  // Launch Firefox
  const firefoxBrowser: Browser = await firefox.launch();

  const firefoxContext: BrowserContext = await firefoxBrowser.newContext();
  const firefoxPage: Page = await firefoxContext.newPage();

  // Execute common test steps
  await verifyHoverFunctionality(firefoxPage);

  // Cleanup
  await chromeBrowser.close();
  await firefoxBrowser.close();
});