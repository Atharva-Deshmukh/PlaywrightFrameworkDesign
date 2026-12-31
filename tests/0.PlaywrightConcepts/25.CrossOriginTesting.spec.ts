/*

Playwright does not bypass the browser's Same-Origin Policy (SOP). 
It can automate different origins, but JavaScript running inside one origin cannot 
freely access another origin's DOM or JavaScript variables.

/*
Feature                                      | Cypress 13+                                                        | Playwright
---------------------------------------------|--------------------------------------------------------------------|----------------------------------------------------------
Cross-origin navigation                      | Supported using cy.origin() for interacting with secondary origins | Supported directly using page.goto()
Interacting with elements on another origin  | Use cy.origin()                                                    | Use the corresponding Page or FrameLocator
Accessing JavaScript variables across origins| Restricted by browser same-origin policy                           | Also restricted by browser same-origin policy
Multi-domain authentication                  | Supported using cy.origin()                                        | Can use multiple pages, contexts and browser storage state
API calls to different origins               | Supported through cy.request()                                     | Supported through APIRequestContext
Cross-origin iframe access                   | Supported through cy.origin() in applicable scenarios              | Supported through frameLocator()
Switching between domains                    | Requires cy.origin() for secondary-origin commands                 | Supported directly through pages and browser contexts
*/


import { test, expect } from '@playwright/test';

test('Cross-origin navigation in Playwright', async ({ page, context }) => {

    // Visit first origin
    await page.goto('https://example.com');

    await expect(page).toHaveTitle(/Example/);

    // Navigate to another origin using the same page
    await page.goto('https://playwright.dev');

    await expect(page).toHaveTitle(/Playwright/);

    // Open another origin in a new tab within the same context
    const otherPage = await context.newPage();

    await otherPage.goto('https://github.com');

    await expect(otherPage).toHaveTitle(/GitHub/);

    // Verify that both pages belong to the same browser context
    expect(page.context()).toBe(otherPage.context());

    // Close the additional tab
    await otherPage.close();
});
