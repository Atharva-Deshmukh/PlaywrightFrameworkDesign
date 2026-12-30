import { test, expect } from '@playwright/test';

/* XHR = XML HTTP Request and Fetch are two ways to send REST 
  
    XHR is old one
    Fetch is new one

  Scenario	                              Use
  Wait until API request is initiated	    waitForRequest()
  Wait until API response arrives	        waitForResponse() -- To be used in most cases when we need to wait
                                                               for rendering assertions

*/
test('Waiting for XHR calls', async ({ page }) => {

  const spinnerButtonLocator = page.locator('a:has-text("Spinners")');

  await page.goto('https://practice-automation.com/', {waitUntil: 'domcontentloaded'});
  await expect(page).toHaveTitle('Learn and Practice Automation | automateNow');
  await expect(spinnerButtonLocator).toBeVisible();

  // Register response listener BEFORE clicking.
  const responsePromise = page.waitForResponse(/sodar/);

  await spinnerButtonLocator.click();

  // Wait for XHR / Fetch response.
  const response = await responsePromise;

  expect(await response.status()).toBe(200);

  /* Some more methods inside callbacks - Just for reference */
  const requestPromise = page.waitForRequest(request =>
    request.url() === 'https://example.com' && request.method() === 'GET',
  );
  await page.getByText('trigger request').click();
  const request = await requestPromise;
});

/* Networking and Route concepts

 Normally:
  Browser --> HTTP Req --> Backend --> HTTP response --> Browser updates UI as per response

  Now, playwright introduces a middle layer

                   Browser
                      |
                      | Outgoing request
                      v
                    route()
              Playwright interception
      Playwright examines and controls the request
                      |
                      v
                      |
          +-----------+-----------+
          |           |           |
          v           v           v
      fulfill()   continue()    fetch()
          |           |           |
          v           |           v
   Create mocked      |      Contact actual
     response         |        server
          |           |           |
          |           |           v
          |           |         Backend
          |           |           |
          |           |           v
          |           |  Fetches the Actual response
          |           |           |
          |           |           v
          |           |    Playwright receives
          |           |      the response
          |           |           |
          |           |           v
          |           |    Optionally modify
          |           |      the response
          |           |           |
          v           v           v
        Browser <-----------------+


- fulfill() → Playwright creates and returns a mocked response. No Actual backend request.
- continue() → Sends the request directly to the actual server. 
               The browser receives the server's response without further Playwright response handling.
- fetch() → Playwright sends the request to the actual server, receives the response, 
            can inspect or modify it, and then typically uses fulfill() to return the response to the browser.


Playwright intercepts the request before it reaches the actual server.

It can then:
  1. Abort the request.
  2. Modify the request and send it to the server.
  3. Return a completely mocked response without contacting the server.
  4. Contact the server, receive its response, modify that response, and return it to the browser.


API	Scope
page.route()	        One page
context.route()     	Pages belonging to that context

For example, if you want to block CSS across all pages in a test browser context, use context.route().
*/

test('Scenario 1: Abort a request - Block image requests', async ({ page }) => {

  await page.route('**/*', async route => {

    const request = route.request();

    if (request.resourceType() === 'image') {

      await route.abort();

    } else {

      await route.continue();

    }

  });

  await page.goto('https://practice-automation.com/');

  /* A route does not automatically disappear just because one navigation finishes. 
     Hence Remove all page level route handlers 
  */
  await page.unrouteAll();

  // If any specific one is to be removed, then await page.unroute('**/*');

});

/* Goal: Change something in the outgoing request before the actual server receives it. */
test('Scenario 2: Modify the request and then send it to server', async ({ page }) => {

  await page.route('**/api/users', async route => {

    // Get original request headers.
    const headers = {
      ...route.request().headers()
    };

    // Remove a header.
    delete headers['x-secret'];

    // Send modified request to actual server.
    await route.continue({
      headers
    });

      // we can also modify other request properties:
    await route.continue({
      method: 'POST',
      headers: {
        'content-type': 'application/json'
      },
      postData: JSON.stringify({
        name: 'John'
      })
    });

  });

await page.goto('https://example.com');
});

test('Scenario 3: Mock the response completely (without calling the actual API)', async ({ page }) => {

  await page.route('**/api/v1/fruits', async route => {

    // Our custom response.
    const fruits = [
      {
        name: 'Strawberry',
        id: 21
      }
    ];

    // Return mocked response.
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      json: fruits
    });


        /* Additional types of mocked responses */
        await route.fulfill({
          status: 200,
          json: {
            name: 'John'
          }
        });

        // Mock plain text response
        await route.fulfill({
          status: 200,
          contentType: 'text/plain',
          body: 'Hello World'
        });

        // Mock error response
        await route.fulfill({
          status: 404,
          json: {
            message: 'User not found'
          }
        });

  });

  await page.goto('https://demo.playwright.dev/api-mocking');

  await expect(page.getByText('Strawberry')).toBeVisible();

});

test('Scenario 4: Modify the actual API response', async ({ page }) => {

  await page.route('**/api/v1/fruits', async route => {

    // Step 1: Get the actual API response
    const response = await route.fetch();

    // Step 2: Read actual API response.
    const json = await response.json();

    // Step 3: Modify the response.
    json.push({
      name: 'Loquat',
      id: 100
    });

    // Step 4: Return modified response to browser.
    await route.fulfill({
      response,
      json
    });

  });

  await page.goto(
    'https://demo.playwright.dev/api-mocking'
  );

  await expect(page.getByText('Loquat', { exact: true })).toBeVisible();
});

/* Browser context level routes */

test.only('Scenario 1: Abort a request - Block image requests', async ({ context, page }) => {

  await context.route('**/*', async route => {

    const request = route.request();

    if (request.resourceType() === 'image') {

      await route.abort();

    } else {

      await route.continue();

    }

  });

  await page.goto('https://practice-automation.com/');

  /*
    A context-level route does not automatically disappear
    just because one navigation finishes.

    Hence, remove all browser context-level route handlers.
  */

  await context.unrouteAll();

  // To remove a specific route handler:
  // await context.unroute('**/*');

});


/* Use page.on('request') when you only want to observe requests. 
   Use page.route() when you want to observe and modify, abort, or continue requests. 
*/
test('Observe Ping requests', async ({ page }) => {

  page.on('request', request => {

    if (request.resourceType() === 'ping') {

      console.log('Ping URL:', request.url());

      console.log('Resource Type:', request.resourceType());

    }

  });

  await page.goto('https://practice-automation.com/');

});