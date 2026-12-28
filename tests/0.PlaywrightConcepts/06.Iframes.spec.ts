import { test, expect, FrameLocator } from '@playwright/test';

/* 
An iframe (inline frame) is an HTML document embedded inside another HTML document.
You cannot directly locate elements inside an iframe using normal page-level locators.


Method	                Called on	          Returns
page.frameLocator()	    Page	              FrameLocator     --> Used when we want to search the whole main page
locator.frameLocator()	Locator	            FrameLocator     --> Used when we already have parent element of <iframe> and want to search from there
locator.contentFrame()	Locator	            FrameLocator     --> converts an existing Locator pointing to an iframe element into a FrameLocator object.

FrameLocator does not actually retrieve the iframe's Frame object. 
It provides a locator-based API to interact with elements inside the iframe.

- frameLocator() is synchronous. No await is required.
- It automatically handles waiting for the iframe and its element.
- You don't need to check whether the frame exists separately - no need of null handling

Usage of locator.frameLocator():

  <div id="container">
      <iframe id="iframe-1">
          <!-- iframe content -->
      </iframe>
  </div>

  const frame = page.locator('#container').frameLocator('#iframe-1');

  Usage of contentFrame():

    // Locate iframe
    const iframe = page.locator('#iframe-1');

    // Convert Locator into FrameLocator
    const frame = iframe.contentFrame();

    // Locate element inside iframe
    const communityLink = frame.locator('.footer__title:has-text("Community")');

    await expect(communityLink).toBeVisible();

*/

test('Approach 1: Using FrameLocator - Recommended', async ({ page }) => {

  await page.goto('https://practice-automation.com/iframes/');

  await expect(page).toHaveTitle("Iframes | Practice Automation");

  await page.waitForLoadState('domcontentloaded');

  // Step 1: Locate the iframe
  const frame: FrameLocator = page.frameLocator('#iframe-1');

  // Step 2: Locate an element inside the iframe
  const communityLink = frame.getByText("Testing documentation");

  // Step 3: Verify the element
  await expect(communityLink).toBeVisible();

  await communityLink.click();
});

test('Approach 2: Using Frame Object', async ({ page }) => {

  /* A Frame object provides access to the frame itself and its hierarchy. 
    
     You can identify a frame using:
    - Frame name
    - Frame URL

    Some other usefull functions:

    Method	              Description
    page.frames()	        Returns all frames attached to the page
    page.frame()	        Gets a frame using name or URL
    page.mainFrame()	    Returns the main frame
    frame.url()	          Returns the frame URL
    frame.name()	        Returns the frame name
    frame.parentFrame()	  Returns the parent frame
    frame.childFrames()	  Returns child frames
    frame.locator()	      Locates elements inside the frame
  
  */

  const url: string = 'https://practice-automation.com/iframes/';
  const header = page.getByRole('heading', { name: 'Iframes' });

  await page.goto(url);

  await expect(header).toBeVisible();

  /* Get number of frames */
  await expect(page.frames().length).toBeGreaterThan(2)

  // Get frame using the frame's name attribute
  const frameByName = page.frame('top-iframe');

  if(frameByName) {
      await expect(frameByName.locator('.DocSearch')).toBeVisible();
  }

  // Get frame using frame's URL
  const frameByUrl = page.frame({ url: 'https://www.selenium.dev/' });

  if(frameByUrl) {
      await expect(frameByUrl.locator('footer a:has-text("About Selenium")')).toBeVisible();
  }
});

  /*
  
    To interact with an element inside the inner iframe, we need to access the outer iframe first 
    and then the inner iframe.

    Way 1: Using chained FrameLocators
    Way 2: Using Frame object and childFrames()
  
  */

test('Nested Iframes: Way-1 Using chained frameLocators', async ({ page }) => {

  await page.goto('https://ui.vision/demo/webtest/frames/');

  // Step 1: Locate outer iframe
  const outerFrame = page.frameLocator('frame[src="frame_3.html"]');

  // Step 2: Locate inner iframe
  const innerFrame = outerFrame.frameLocator('iframe');

  // Step 3: Locate element inside inner iframe
  const input = innerFrame.locator('.JGptt [aria-label="Other response"]');

  // Step 4: Verify element visibility
  await expect(input).toBeVisible();

  // Step 5: Enter text
  await input.fill('This is a test input inside an inner frame');

});

test('Nested Iframes: Way-2 Using Frame object and childFrames()', async ({ page }) => {

  await page.goto('https://ui.vision/demo/webtest/frames/');

  // Step 1: Get outer iframe using URL
  const outerFrame = page.frame({url: 'https://ui.vision/demo/webtest/frames/frame_3'});

  expect(outerFrame).not.toBeNull();

  if (!outerFrame) {
    throw new Error('Outer frame not found');
  }

  // Step 2: Verify text inside outer iframe
  const frameText = outerFrame.locator('p:has-text("iframe inside frame:")');

  await expect(frameText).toBeVisible();

  // Step 3: Get child frames of outer iframe
  const childFrames = outerFrame.childFrames();

  expect(childFrames.length).toBeGreaterThan(0);

  // Step 4: Get the inner iframe
  const innerFrame = childFrames[0];

  // Step 5: Locate element inside inner iframe
  const input = innerFrame.locator('.JGptt [aria-label="Other response"]');

  // Step 6: Verify visibility
  await expect(input).toBeVisible();

  // Step 7: Enter text
  await input.fill('This is a test input inside an inner frame');

});

/* In Cypress, this is verbose

describe('Handling nested frames/inner frames', () => {

  it('Handles iframe inside iframe', () => {

    const url = 'https://ui.vision/demo/webtest/frames/';
    const title = 'Frames - Web Automation Test';

    cy.visit(url);
    cy.title().should('eq', title);

    // STEP 1: Get Frame 3 (outer iframe)
    cy.get('frame[src="frame_3.html"]')
      .its('0.contentDocument.body')
      .should('not.be.empty')
      .then(cy.wrap)
      .within(() => {

        // Verify text inside outer frame
        cy.contains('iframe inside frame:').should('be.visible');

        // STEP 2: Get inner iframe
        cy.get('iframe')
          .its('0.contentDocument.body')
          .should('not.be.empty')
          .then(cy.wrap)
          .within(() => {

            // Locate and fill input inside inner frame
            cy.get('.JGptt [aria-label="Other response"]')
              .should('be.visible')
              .type('This is a test input inside an inner frame');

          });

      });

  });

});

*/