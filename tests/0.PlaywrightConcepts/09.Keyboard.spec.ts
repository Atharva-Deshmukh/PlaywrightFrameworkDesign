import { test, expect } from '@playwright/test';

// filling form fields

// Text input
await page.getByRole('textbox').fill('Peter');

// Date input
await page.getByLabel('Birth date').fill('2020-02-02');

// Time input
await page.getByLabel('Appointment time').fill('13:15');

// Local datetime input
await page.getByLabel('Local time').fill('2020-03-02T05:15');

// Hit Enter
await page.getByText('Submit').press('Enter');

await page.locator('#name').press('Shift+A');

// Dispatch Control+Right
await page.getByRole('textbox').press('Control+ArrowRight');

// Press $ sign on keyboard
await page.getByRole('textbox').press('$');

/* page.fill vs pressSequentially()

  page.fill() fills an input field or textarea with the specified text directly.
              It does not simulate typing each character individually.

  locator.pressSequentially() types text character by character, simulating keyboard input.
                              Generates keyboard events

  You can also specify a delay between characters: await username.pressSequentially('John', { delay: 200 });

  Copy paste using keyboard

    await page.keyboard.press('Control+A');
    await page.keyboard.press('Control+C');

    await input2.click();
    await page.keyboard.press('Control+V');

*/