import { test, expect } from '@playwright/test';

/* A broken image is an image element that exists in the HTML DOM but whose actual image resource 
   cannot be loaded or displayed correctly. */

/*
 * Steps to find broken images:
 * 1. Locate all images.
 * 2. Iterate through each image.
 * 3. Retrieve its actual URL.
 * 4. Verify the HTTP response.
 * 5. Verify that the image is successfully rendered in the DOM.
 */

test('Find broken images', async ({ page }) => {

    const url = 'https://practice-automation.com/broken-images/';
    const pageTitle = 'Broken Images | Practice Automation';

    const headerLocator = page.locator('h1:has-text("Broken Images")');
    const imageLocator = page.locator('img');

    await page.goto(url, { waitUntil: 'domcontentloaded' });

    await expect(page).toHaveTitle(pageTitle);
    await expect(headerLocator).toBeVisible();

    // Verify that at least one image exists
    await expect(imageLocator).not.toHaveCount(0);

    // Get all image locators
    const allImages = await imageLocator.all();

    console.log(`Total images found: ${allImages.length}`);

    // Iterate through all images
    for (const [index, image] of allImages.entries()) {

        // Retrieve the actual image URL
        const imgUrl = await image.evaluate(
            (img: HTMLImageElement) => img.currentSrc
        );

        console.log(`IMAGE ${index + 1} URL -> ${imgUrl}`);

        // Check HTTP response
        if (imgUrl && !imgUrl.startsWith('data:') && !imgUrl.startsWith('blob:')) {

            const response = await page.request.get(imgUrl);

            console.log(`HTTP STATUS -> ${response.status()}`);

            expect(response.ok(),
                `Image ${index + 1} returned HTTP ${response.status()}: ${imgUrl}`
            ).toBeTruthy();
        }

        // Check whether the image actually rendered
        const imageDetails = await image.evaluate((img: HTMLImageElement) => ({
            complete: img.complete,
            naturalWidth: img.naturalWidth,
            naturalHeight: img.naturalHeight
        }));

        console.log(`IMAGE DETAILS -> `, imageDetails);

        expect(
            imageDetails.complete && imageDetails.naturalWidth > 0,
            `Image ${index + 1} is broken or not loaded: ${imgUrl}`
        ).toBeTruthy();
    }
});