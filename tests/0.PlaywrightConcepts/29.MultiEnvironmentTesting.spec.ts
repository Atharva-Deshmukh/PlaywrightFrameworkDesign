/*

Way-1: Simply configure env-wise projects
------------------------------------------

export default defineConfig({

    testDir: './tests',

    projects: [
        {
            name: 'DEV',
            use: {
                baseURL: 'https://dev.example.com',
            },
        },
        {
            name: 'QA',
            use: {
                baseURL: 'https://qa.example.com',
            },
        },
        {
            name: 'STAGING',
            use: {
                baseURL: 'https://staging.example.com',
            },
        },
    ],
});

npx playwright test --project=DEV

Way-2: Separate config.ts files
-------------------------------

Playwright-Project/
│
├── config/
│   ├── playwright.dev.config.ts
│   ├── playwright.qa.config.ts
│   ├── playwright.staging.config.ts
│   └── playwright.prod.config.ts
│
├── tests/
│   ├── login.spec.ts
│   └── dashboard.spec.ts
│
└── package.json

Individual config file

import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './tests',

    use: {
        baseURL: 'https://staging.example.com',
        headless: true,
    },

    retries: 2,
});


# STAGING
npx playwright test --config=config/playwright.staging.config.ts

We can also create shortcuts in package.json
{
  "scripts": {
    "test:dev": "playwright test --config=config/playwright.dev.config.ts",
    "test:qa": "playwright test --config=config/playwright.qa.config.ts",
    "test:staging": "playwright test --config=config/playwright.staging.config.ts",
    "test:prod": "playwright test --config=config/playwright.prod.config.ts"
  }
}

Way-3: Separate .env files

Playwright-Project/
│
├── config/
│   └── playwright.config.ts
│
├── env/
│   ├── .env.dev
│   ├── .env.qa
│   ├── .env.staging
│   └── .env.prod
│
├── tests/
│   └── login.spec.ts
│
└── package.json

.env.staging
  BASE_URL=https://staging.example.com
  USERNAME=staging_user
  PASSWORD=staging_password

import { defineConfig } from '@playwright/test';
import dotenv from 'dotenv';

const ENV = process.env.ENV || 'qa';

dotenv.config({
    path: `./env/.env.${ENV}`
});

export default defineConfig({

    testDir: './tests',

    use: {
        baseURL: process.env.BASE_URL,
        headless: true,
    },

});

# STAGING
ENV=staging npx playwright test

*/