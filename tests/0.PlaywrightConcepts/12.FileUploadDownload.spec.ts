import { test, expect } from '@playwright/test';
import path from 'node:path';

test('Upload Single file', async ({ page }) => {
  const url: string = 'https://practice-automation.com/file-upload/';
  const expectedPageTitle: string = 'File Upload | Practice Automation';
  const pageTitleLocator = page.locator('h1:has-text("File Upload")');
  const fileUploadButton = page.locator('input[type="file"]#file-upload');

  await page.goto(url, {waitUntil: 'domcontentloaded'});

  await expect(page).toHaveTitle(expectedPageTitle);
  await expect(pageTitleLocator).toBeVisible();
  await expect(fileUploadButton).toBeVisible();

  /* __dirname = gives you the absolute directory path of the file in which it is being used. */

  const targetFilePath = path.resolve(__dirname, '../../Files/File1.txt');

  /* does not require the file input to be visible or even enabled */
  await fileUploadButton.setInputFiles(targetFilePath);

  /*  accepts an array of file paths when uploading multiple files.

      await fileUploadButton.setInputFiles([
        'Files/File-1.pdf',
        'Files/File-2.pdf'
      ]);
  */

  await fileUploadButton.click();

  await page.getByText("Thank you for your message. It has been sent.");
});


/* What is FileChooser in playwright

  When you click upload button, your operating system opens a file-selection dialog.
  FileChooser is a Playwright object that represents the file-selection interaction triggered by a webpage.


 FileChooser allows us to upload files by interacting with
 a file-selection trigger, such as a button or a div,
 instead of directly targeting the input[type="file"] element.

 Important: The FileChooser is still associated with an underlying input[type="file"] element.

 Cypress also supports file uploads using selectFile().

 - If you can directly locate the input[type="file"] element, use setInputFiles().
 - If your application exposes an Upload button that triggers a file chooser, use page.waitForEvent('filechooser').
 */

test('Upload Files using FileChooser', async ({ page }) => {

  const url: string = 'https://the-internet.herokuapp.com/upload';
  const expectedPageTitle: string = 'The Internet';

  const pageTitleLocator = page.locator('h3:has-text("File Uploader")');
  const fileUploadButton = page.locator('#drag-drop-upload');

  await page.goto(url);

  await expect(page).toHaveTitle(expectedPageTitle);
  await expect(pageTitleLocator).toBeVisible();
  await expect(fileUploadButton).toBeVisible();

  /* Start listening for this event, but don't await
     we want to start listening without blocking execution. If we awaited it immediately, execution would wait for the event before reaching the click.  
  */
  const fileChooserPromise = page.waitForEvent('filechooser');

  /* the element being clicked is internally triggering <input type="file"> 
     The browser dispatches the filechooser event.
  */
  await fileUploadButton.click();

  /* Await for the promise now */
  const fileChooser = await fileChooserPromise;

  /* setFiles() tells Playwright which file to attach to the underlying HTML file input. */
  await fileChooser.setFiles('Files/File-1.pdf');

  // Upload multiple files (this replaces the previously selected file).
  await fileChooser.setFiles([
    'Files/File-1.pdf',
    'Files/File-2.pdf'
  ]);

});


/*

  Difference
  Method	              After browser context closes
  download.path()	      Temporary file deleted
  download.saveAs()	    Saved copy remains
  download.delete()	    Download deleted

*/
test('Download files - Direct download', async ({ page }) => {
  const fileDownloadButton = page.locator('a[rel="nofollow"]');

  await page.goto('https://practice-automation.com/file-download/', {waitUntil: 'domcontentloaded'});

  await expect(page).toHaveTitle("File Download | Practice Automation");
  await expect(fileDownloadButton).toBeVisible();


  const [download] = await Promise.all([
    page.waitForEvent('download'),
    fileDownloadButton.click()
  ]);

  // By default, downloads are saved as per OS settings, we can target into specific path.
  await download.saveAs('Files/' + download.suggestedFilename());
  // suggestedFilename() -> Returns suggested filename for the download. Its typically computed by the browser
});

test('Download files - Password Protected', async ({ page }) => {

  const fileDownloadButton = page.locator('a[data-package="921"]');

  await page.goto('https://practice-automation.com/file-download/', {waitUntil: 'domcontentloaded'});

  await expect(page).toHaveTitle("File Download | Practice Automation");
  await expect(fileDownloadButton).toBeVisible();

  const downloadPromise = page.waitForEvent('download');

  await fileDownloadButton.click();

  await page.frameLocator("#wpdm-lock-frame").locator('input[type="password"]').waitFor({state: 'visible', timeout: 3000});

  await page.frameLocator("#wpdm-lock-frame").locator('input[type="password"]').fill("automateNow");

  await page.frameLocator("#wpdm-lock-frame").locator('input[type="submit"]:visible').click();

  const download = await downloadPromise;

  await download.saveAs('Files/' + download.suggestedFilename());
});