import { test, expect, Locator } from '@playwright/test';

test('Handling sliders in <input type="range">', async ({ page }) => {

  /* For DOMs like this, directly use fill()

      <input id="slideMe" class="slider" type="range" min="0" max="100" value="25">
  */

  const logoHeader = page.getByAltText('automateNow Logo');
  const sliderLocator = page.locator('input#slideMe');
  const valueLocator = page.locator('span#value');

  await page.goto('https://practice-automation.com/slider/', {
    waitUntil: 'domcontentloaded'
  });
  await expect(logoHeader).toBeVisible();
  await expect(sliderLocator).toBeVisible();

  /* Initially, slider is at 25 */
  await expect(valueLocator).toHaveText('25');

  sliderLocator.fill('60');

  await expect(valueLocator).toHaveText('60');
});

/* Approach:
- Here we don't have something like invoke('val', 10).trigger('change') in Playwright.
- We will use await mouse.move(x, y); to perform real user like sliding action.
- But we don't know the exact coordinates of the slider
- We will use boundingBox()

  boundingBox() returns the size and position of an element relative to the top-left corner of the browser viewport.
  It returns an object containing four properties:

  top-left corner = (0, 0)
  {
    x: number,         Distance from the left edge of the viewport to the element's left edge.
    y: number,         Distance from the top edge of the viewport to the element's top edge.
    width: number,     Width of the element.
    height: number     Height of the element.
  }

                  (0, 0)
                      --------------------------------------
                      |                             |
                      |     x                       | y
                      |--------------|              |
                      |              ----------------
                      |              |  ELEMENT     | height
                      |              ----------------
                      |                  widht
                      -----------------------------------


 */

test('Handling sliders using boundingBox()', async ({ page }) => {

  const logoHeader = page.getByAltText('automateNow Logo');
  const sliderLocator = page.locator('input#slideMe');
  const valueLocator = page.locator('span#value');

  await page.goto('https://practice-automation.com/slider/', {waitUntil: 'domcontentloaded'});

  await expect(logoHeader).toBeVisible();
  await expect(sliderLocator).toBeVisible();

  // Verify initial value
  await expect(valueLocator).toHaveText('25');

  // Get slider's bounding box
  const sliderBox = await sliderLocator.boundingBox();

  /* Logs
     { x: 15, y: 296.0874938964844, width: 1234.800048828125, height: 25 }
  */

  if (!sliderBox) {
    throw new Error('Slider bounding box not found');
  }

  // Calculate center Y coordinate
  const centerY = sliderBox.y + sliderBox.height / 2;

  /* Focust the mouse on target value */
  await page.mouse.move(
    sliderBox.x + sliderBox.width * 0.7,
    centerY
  );

  /* After mouse focus, click that part in slider without direct .click() */
  await page.mouse.down();
  await page.mouse.up();

  // Verify updated value
  await expect(valueLocator).toHaveText('70');
});

/* jQuery UI range slider (two handles). DOM:

    <input type="text" id="amount" readonly>   -> readonly, so fill() is not allowed. Only assert on it.
    <div id="slider-range" class="ui-slider ...">
      <div class="ui-slider-range"></div>
      <span class="ui-slider-handle" tabindex="0" style="left: 15%;"></span>   -> min handle
      <span class="ui-slider-handle" tabindex="0" style="left: 60%;"></span>   -> max handle
    </div>

   Here, width calculations is very complex, hence avoid this
   Workaround: jQuery UI sliders support keyboard interaction
               1 leftArrow/rightArrow = 1 unit shift
*/
test('Handling jQuery UI range slider - Keyboard Interaction', async ({ page }) => {

  await page.goto('https://testautomationpractice.blogspot.com/');

  const handles = page.locator('#slider-range .ui-slider-handle');
  const minHandle = handles.first();
  const maxHandle = handles.last();
  const amountLocator = page.locator('#amount');

  // Verify initial range
  await expect(amountLocator).toHaveValue('$75 - $300');

  // Move minimum handle from 75 to 100
  for (let i = 0; i < 25; i++) {
    await minHandle.press('ArrowRight');
  }

  await expect(amountLocator).toHaveValue('$100 - $300');

  // Move maximum handle from 300 to 400
  for (let i = 0; i < 100; i++) {
    await maxHandle.press('ArrowRight');
  }

  await expect(amountLocator).toHaveValue('$100 - $400');

});