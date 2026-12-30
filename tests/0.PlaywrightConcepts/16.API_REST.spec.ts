
import { test, expect, request, APIRequestContext } from '@playwright/test';

/*
IMPORTANT: There are two ways to create an API request context.

Way 1:
import { request } from '@playwright/test';

The imported request is an APIRequest factory. 
It provides request.newContext(), which creates a new APIRequestContext.

Way 2:
test('myTest', async ({ request }) => { });

Here, request is a built-in Playwright fixture.
It provides an already-created APIRequestContext.
*/


// =====================================================
// WAY 2: Using the built-in request fixture
// =====================================================

/*
The request fixture:

- Is automatically created and managed by Playwright.
- Is automatically disposed of after the test.
- Requires no manual setup or cleanup.
- Uses the configured Playwright test options.

Use this approach for most API tests.
*/

test('GET - Request Fixture', async ({ request }) => {

    const response = await request.get('https://jsonplaceholder.typicode.com/posts');

    await expect(response.status()).toBe(200);

    const data = await response.json();

    // console.log('Response data:', data);

    await expect(data.length).toBeGreaterThan(5);
});


// =====================================================
// WAY 1: Using the imported request
// =====================================================

/*
The imported request is an APIRequest factory.

It allows us to manually create an APIRequestContext.

Advantages:

- Manual control over request context configuration.
- Ability to create multiple isolated contexts.
- Ability to configure baseURL, headers, authentication, etc.

IMPORTANT:
We must manually dispose of the context after use.
*/

test('GET - Imported Request', async () => {

    const requestContext: APIRequestContext = await request.newContext();

    try {

        const response = await requestContext.get('https://jsonplaceholder.typicode.com/posts');

        await expect(response.status()).toBe(200);

        const data = await response.json();

        // console.log('Response data:', data);

        await expect(data.length).toBeGreaterThan(5);

    } finally {

        // Always dispose of manually created request contexts.
        await requestContext.dispose();

    }
});


// =====================================================
// POST REQUEST
// =====================================================

test('POST - Create User', async ({ request }) => {

    const response = await request.post(
        'https://reqres.in/api/users',
        {
            data: {
                name: 'Atharva Deshmukh',
                job: 'SDET-1'
            },

            headers: {
                'x-api-key': 'reqres-free-v1',
                'Content-Type': 'application/json'
            },

            failOnStatusCode: false
        }
    );

    await expect(response.status()).toBe(201);

    const data = await response.json();

    await expect(data.name).toBe('Atharva Deshmukh');
    await expect(data.job).toBe('SDET-1');
});


// =====================================================
// PUT REQUEST
// =====================================================

test('PUT - Update User', async ({ request }) => {

    const response = await request.put(
        'https://reqres.in/api/users/2',
        {
            data: {
                name: 'USER_UPDATED',
                job: 'SDET-1'
            },

            headers: {
                'x-api-key': 'reqres-free-v1',
                'Content-Type': 'application/json'
            }
        }
    );

    await expect(response.status()).toBe(200);

    const data = await response.json();

    await expect(data.name).toBe('USER_UPDATED');
    await expect(data.job).toBe('SDET-1');
});


// =====================================================
// DELETE REQUEST
// =====================================================

test('DELETE - Delete User', async ({ request }) => {

    const response = await request.delete(
        'https://reqres.in/api/users/2',
        {
            headers: {
                'x-api-key': 'reqres-free-v1',
                'Content-Type': 'application/json'
            }
        }
    );

    await expect(response.status()).toBe(204);
});
