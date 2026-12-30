/* 
  page.evaluate() is a method in Playwright that allows you to execute JavaScript code directly inside 
  a web page's browser context.

  just like we would in the browser's DevTools console.

  It acts as a bridge between Node.js and the browser. 
  It sends JavaScript to the browser, executes it there, and brings the returned value back to Node.js.

  Getting document's title:
  -------------------------

    await page.evaluate(() => {
        return document.title;
    });

  Accessing HTML elements:
  ------------------------

    const heading = await page.evaluate(() => {
        return document.querySelector("h1").innerText;
    });

    console.log(heading);

  Modify DOM:
  ----------

    await page.evaluate(() => {
        document.querySelector("h1").innerText = "Hello World";

        document.body.style.backgroundColor = "lightblue";
    });

  We can also pass inputs:
  ------------------------

    const name = "John";

    const result = await page.evaluate((username) => {
        return `Hello ${username}`;
    }, name);

    console.log(result);

  NOTE: there is no auto-wait in page.evaluate() like page.locator()


  WHAT RUNS WHERE - See the playwright's architecture before
  ----------------------------------------------------------

  const result = await page.evaluate(() => {
      console.log("Hello from browser");

      return window.location.href;
  });

  console.log(result);

  Code that runs in playwright's Node js context:

    const result = await page.evaluate(() => {
        // ...
    });

    console.log(result);

  Code that runs in browser's context:

  () => {
        console.log("Hello from browser");

        return window.location.href;
    }


  NOTE: Variables from Node.js are not automatically accessible inside page.evaluate().
        These are two different layers in the architecture of playwright.

  const message = "Hello";

  await page.evaluate(() => {
      console.log(message); // ReferenceError!
  });

  To pass Node.js variables into the browser context, use arguments:

  const message = "Hello";

  await page.evaluate((msg) => {
      console.log(msg); // Hello (browser console)
  }, message);

*/