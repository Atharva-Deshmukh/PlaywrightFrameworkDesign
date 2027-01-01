/* 
WAY 1: Passing environment variables through the command line
-------------------------------------------------------------

USERNAME=Admin PASSWORD=admin123 yarn playwright test --headed tests/28.EnvironmentVariables.spec.ts

Access these variables inside your test:
    await usernameInput.fill(process.env.USERNAME!);
    await passwordInput.fill(process.env.PASSWORD!);

the configuration file can also access these

export default defineConfig({
    use: {
        baseURL: process.env.STAGING === '1'
            ? 'https://staging.example.test/'
            : 'https://example.test/',
    },

    retries: process.env.CI ? 2 : 0,
});

WAY 2: Using a .env file
------------------------

ENV_VARS.env
    user_name=Admin
    pwd=admin123
    BASE_URL=https://opensource-demo.orangehrmlive.com
    ENVIRONMENT=QA

yarn add -D dotenv

Dotenv is a zero-dependency Node.js package that loads environment variables from a .env file into process.env.

import { test, expect } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config({ path: './ENV_VARS.env' });

test('Way-2: .env file', async ({ page }) => {

    await page.goto(process.env.BASE_URL + '/web/index.php/auth/login');

    expect(await page.title()).toBe('OrangeHRM');

    const loginHeader = page.getByText('Login').first();
    const usernameInput = page.locator('[name="username"]');
    const passwordInput = page.locator('[name="password"]');
    const loginButton = page.locator('button[type="submit"]');

    await expect(loginHeader).toBeVisible();
    await expect(usernameInput).toBeVisible();
    await expect(passwordInput).toBeVisible();

    await usernameInput.fill(process.env.user_name!);
    await passwordInput.fill(process.env.pwd!);

    await loginButton.click();
});


We can also add custom variables, but they are not directly exposed to tests

Playwright allows us to define custom properties in the configuration 
file using the metadata property or custom configuration variables.


// Custom variables
const username = process.env.user_name;
const password = process.env.pwd;
const environment = process.env.ENVIRONMENT;

export default defineConfig({

    use: {
        baseURL: process.env.BASE_URL,
    },

    retries: process.env.CI ? 2 : 0,

    metadata: {
        username: username,
        environment: environment,
    },

});

How to access them in tests

import { test, expect } from '@playwright/test';

test('Access custom config variables', async ({ page }, testInfo) => {

    const environment = testInfo.config.metadata.environment;

    console.log('Current Environment:', environment);

});


*/