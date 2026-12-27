import { test, expect } from '@playwright/test';

test('Verify alert', async ({ page }) => {

  /* Way-1: page.on()

    - This can handle multiple popups at once

    - But this registers event for the lifetime of the page, can only be removed after closing this page
  */

  /* Handle alert as below - This code is executed whenever any line triggers alert, above or below*/
  page.on('dialog', async (dialog) => {
    expect(await dialog.type()).toBe('alert');                 /* Type of dialog */
    expect(await dialog.message()).toBe('Hi there, pal!');     /* Message of dialog */
    await dialog.accept();                                     /* Accept the alert */
  });

  const alertButton = page.locator('[onclick="alertPopup()"]');

  await page.goto('https://practice-automation.com/popups/');

  await expect(page).toHaveTitle('Popups | Practice Automation');
  
  await alertButton.click();
});

test('Verify alert - Way-2', async ({ page }) => {
  const alertButton = page.locator('button[onclick="alertPopup()"]');
  await page.goto('https://practice-automation.com/popups/');
  await expect(page).toHaveTitle('Popups | Practice Automation');
  await expect(alertButton).toBeVisible();

  const dialogPromise = page.waitForEvent('dialog');  // register before the action
  const clickPromise = alertButton.click();           // don't await yet, it blocks until the dialog is handled

  const dialog = await dialogPromise;
  expect(dialog.type()).toBe('alert');
  expect(dialog.message()).toBe('Hi there, pal!');
  await dialog.accept();

  await clickPromise;                                 // click completes once the dialog is accepted


  /* Working of above:
     Concept: JavaScript promises are started when the asynchronous function is called, not when you await them.
     
     As soon as we write this: const clickPromise = alertButton.click(); 
     click happens and execution moves to next lines, since we are not awaiting

    - Without await: The click operation starts, and JavaScript continues executing the next line without waiting for it to finish.
    - With await: The click operation starts, and JavaScript waits for it to complete before moving to the next line.

    So, full control flow:

    const dialogPromise = page.waitForEvent('dialog');
    const clickPromise = alertButton.click();  // Starts click
    const dialog = await dialogPromise;        // Waits for alert
    await dialog.accept();                     // Accepts alert
    await clickPromise;                        // Click completes

    We are executing things parallely with above workaround

    Promise.all can't be used directly as click couldn't be resolved unless we handle alert, 
    as alert() is the overlay that blocks UI

    Workaround for promise.all --> Resolve event immediately

      const [dialog] = await Promise.all([
        page.waitForEvent('dialog').then(async dialog => {
          const type = dialog.type();
          const message = dialog.message();

          await dialog.accept();

          return { type, message };
        }),
        alertButton.click()
      ]);

      expect(dialog.type).toBe('alert');
      expect(dialog.message).toBe('Hi there, pal!');
  */
});

test('Verify alert - Multiple Alerts handling', async ({ page }) => {

  /* page.on('dialog') fires for every dialog, so one listener registered before the actions handles all of them.
     Collect what each dialog showed and assert after the actions, instead of asserting inside the listener. */

  const alertButton = page.locator('button[onclick="alertPopup()"]');
  const dialogs: { type: string; message: string }[] = [];

  page.on('dialog', async (dialog) => {
    dialogs.push({ type: dialog.type(), message: dialog.message() });
    await dialog.accept();
  });

  await page.goto('https://practice-automation.com/popups/');
  await expect(page).toHaveTitle('Popups | Practice Automation');

  await alertButton.click();
  await alertButton.click();

  expect(dialogs).toEqual([
    { type: 'alert', message: 'Hi there, pal!' },
    { type: 'alert', message: 'Hi there, pal!' },
  ]);
});

test('Verify Confirmation with OK', async ({ page }) => {

  const confirmButton = page.locator('button[onclick="confirmPopup()"]');

  page.on('dialog', async (dialog) => {
    expect(await dialog.type()).toBe('confirm');                             /* Type of dialog */
    expect(await dialog.message()).toBe('OK or Cancel, which will it be?');  /* Message of dialog */
    await dialog.accept();   /* Closes confirmation with OK */
    // await dialog.dismiss();   /* Closes confirmation with Cancel */
  });

  await page.goto('https://practice-automation.com/popups/');
  await expect(page).toHaveTitle('Popups | Practice Automation');

  await expect(confirmButton).toBeVisible();
  await confirmButton.click();

});

test('Verify Prompt dialogue with OK and some message', async ({ page }) => {

  const promptButton = page.locator('[onclick="promptPopup()"]');

  page.on('dialog', async (dialog) => {
    expect(await dialog.type()).toBe('prompt');                          /* Type of dialog */
    expect(await dialog.message()).toBe("Hi there, what's your name?");  /* Message of dialog */
    expect(await dialog.defaultValue()).toBe('');                        /* Default value in the prompt */

    await dialog.accept('INPUT MESSAGE');   /* Closing prompt with some input message */
    // await dialog.dismiss();   /* Closes prompt with Cancel */
  });

  await page.goto('https://practice-automation.com/popups/');
  await expect(page).toHaveTitle('Popups | Practice Automation');


  await expect(promptButton).toBeVisible();
  await promptButton.click();
});

test('Handling Basic authentication popup Way-1', async ({ page }) => {

  // We will add username and pwd directly in URL before domain name
  const url: string = 'https://admin:admin@the-internet.herokuapp.com/basic_auth';
  //                          ----------

  const authSuccessLocator = await page.locator('h3:has-text("Basic Auth")');

  await page.goto(url);
  await expect(authSuccessLocator).toBeVisible();
});

test('Handling Basic authentication popup Way-2', async ({ page }) => {

  /* In postman console we can see
    GET https://the-internet.herokuapp.com/basic_auth
    200
    253 ms
    Network
    Request Headers
    Authorization: Basic YWRtaW46YWRtaW4=
                  -----------------------
                  This is the token that is generated by encoding the username and password
                  It is generated by a common JS method btoa() - (binary to ASCII)

    User-Agent: PostmanRuntime/7.45.0 */

  const url: string = 'https://the-internet.herokuapp.com/basic_auth';
  const authSuccessLocator = await page.locator('h3:has-text("Basic Auth")');

  const username: string = 'admin';
  const password: string = 'admin';
  const authToken: string = 'Basic ' + btoa(`${username}:${password}`);

  await page.setExtraHTTPHeaders({
    'Authorization': authToken
  });

  await page.goto(url);
  await expect(authSuccessLocator).toBeVisible();
});

test('Configured Basic Authentication Way-3', async ({ page }) => {

  const url: string = 'https://the-internet.herokuapp.com/basic_auth';

  /* use: {

    httpCredentials: {
      username: 'admin',
      password: 'admin',
    }
  }, */

  const authSuccessLocator = await page.locator('h3:has-text("Basic Auth")');

  await page.goto(url);
  await expect(authSuccessLocator).toBeVisible();
});


test('Handling Randomly appearing MODALS', async ({ page }) => {

  const url: string = 'https://commitquality.com/practice-random-popup';
  const accordianLocator = await page.getByText('Accordion 1');
  const modalLocator = await page.locator('.overlay-content p:has-text("Random Popup")');
  const closeModalButtonLocator = await page.locator('.overlay-content button:has-text("Close")');

  /* Setup the handler to close the modal 
  
    - This handler is invoked when actions are performed like click
    - Its not a continous background project
    - Lifetime = test block only
  */
  await page.addLocatorHandler(modalLocator, async () => {
    await closeModalButtonLocator.click();
  }, {times: 1});

  await page.goto(url);
  await expect(accordianLocator).toBeVisible();
  await new Promise(resolve => setTimeout(resolve, 6000)); // Wait for the modal to appear
  await accordianLocator.click();
});