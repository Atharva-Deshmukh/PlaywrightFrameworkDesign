import { test, expect } from '@playwright/test';

// Use a regular (non-async) function for the test.describe callback.
test.describe('test.skip()', () => {

  /**
   * test.skip() marks a test as skipped.
   * Way 1: Skip all tests in this describe block if the browser is not Chromium.
   */
  test.skip(({ browserName }) => browserName !== 'chromium', 'Chromium only!');

  /**
   * Way 2: Conditionally skip an individual test inside its callback.
   */
  test('Test', async ({ page, browserName }) => {
    if (browserName !== 'chromium') {
      test.skip();
    }
  });

});

test.describe('test.fail()', () => {

  /**
   * Marks a test as expected to fail.
   * Playwright runs the test and expects it to fail.
   * If it passes, Playwright reports an unexpected pass.
   */
  test.fail('This test is expected to fail', async ({ page }) => {
    await expect(true).toBeFalsy();
  });

});

test.describe('test.fixme()', () => {

  /**
   * Marks a test as needing a fix.
   * Playwright skips the test without executing its body.
   * Use it for tests that are currently broken, unstable, or not ready to run.
   */
  test.fixme('This test needs fixing', async ({ page }) => {
    await expect(true).toBeFalsy();
  });

});

test.describe('test.slow()', () => {

  /**
   * Marks a test as slow and triples its default timeout.
   * Call test.slow() inside the test callback, not as a wrapper.
   */
  test('This test is expected to be slow', async ({ page }) => {
    test.slow();
    await expect(true).toBeFalsy();
  });

});