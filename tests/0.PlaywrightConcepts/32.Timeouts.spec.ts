/*
                                      TEST TIMEOUT
                                      ------------

Playwright Test enforces a timeout for each test.
Default: 30 seconds.

The test timeout includes:
- Test function execution.
- Fixture setup required by the test.
- beforeEach hooks.

afterEach hooks and fixture teardown have a separate timeout budget,
equal to the test timeout.

------------------------------------------------
Set test timeout in the config

playwright.config.ts

export default defineConfig({
  timeout: 120_000,
});

------------------------------------------------
Set timeout for a single test

test('very slow test', async ({ page }) => {
  test.setTimeout(120_000);
  // ...
});

------------------------------------------------
Change timeout from a beforeEach hook

test.beforeEach(async ({ page }, testInfo) => {
  // Extend the timeout for this test by 30 seconds.
  testInfo.setTimeout(testInfo.timeout + 30_000);
});


                                      EXPECT TIMEOUT
                                      --------------

Auto-retrying assertions, such as expect(locator).toHaveText(),
have a separate timeout.

Default: 5 seconds.

Assertion timeout is separate from the test timeout.
However, the assertion must still finish within the overall test timeout.

------------------------------------------------
Set expect timeout in the config

export default defineConfig({
  expect: {
    timeout: 10_000,
  },
});

------------------------------------------------
Specify timeout for a single assertion

test('example', async ({ page }) => {
  await expect(locator).toHaveText('hello', { timeout: 10_000 });
});


                                      GLOBAL TIMEOUT
                                      --------------

Playwright Test supports a timeout for the entire test run.

Default: No global timeout (0 = unlimited).

It prevents a test run from continuing indefinitely.

playwright.config.ts

import { defineConfig } from '@playwright/test';

export default defineConfig({
  globalTimeout: 3_600_000, // 1 hour
});


                              ACTION AND NAVIGATION TIMEOUT
                              -----------------------------

Default: 0 (no separate timeout).
Actions and navigations are still limited by the overall test timeout.

------------------------------------------------
Configure timeouts globally

import { defineConfig } from '@playwright/test';

export default defineConfig({
  use: {
    actionTimeout: 10_000,     // actions such as click(), fill(), etc.
    navigationTimeout: 30_000, // such as page.goto().
  },
});

------------------------------------------------
Set timeout for an individual action/navigation

test('basic test', async ({ page }) => {
  await page.goto('https://playwright.dev', { timeout: 30_000 });
  await page.getByText('Get Started').click({ timeout: 10_000 });
});


                                      FIXTURE TIMEOUT
                                      ---------------

By default, fixtures share the test timeout.

We can configure a separate timeout for a fixture, which is useful
for slow fixtures, especially worker-scoped fixtures.

This allows a fixture to have more time without increasing
the timeout for the entire test.

------------------------------------------------
Example: Fixture with a separate timeout

import { test as base, expect } from '@playwright/test';

const test = base.extend<{ slowFixture: string }>({
  slowFixture: [async ({}, use) => {
    // Perform a slow operation.
    await use('hello');
  }, { timeout: 60_000 }]
});

test('example test', async ({ slowFixture }) => {
  // ...
});

------------------------------------------------
Worker-scoped fixture with a separate timeout

const test = base.extend<{}, { workerFixture: string }>({
  workerFixture: [async ({}, use) => {
    // Perform a slow worker-level setup.
    await use('worker data');
  }, { scope: 'worker', timeout: 60_000 }]
});

*/