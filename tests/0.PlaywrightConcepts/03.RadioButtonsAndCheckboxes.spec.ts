import { test, expect } from '@playwright/test';

test('Radio buttons', async ({page}) => {
    await page.goto('https://testautomationpractice.blogspot.com/');
    await expect(page).toHaveTitle('Automation Testing Practice');

    const maleRadioButton = page.locator('[value="male"]');
    const femaleRadioButton = page.locator('[value="female"]');

    await expect(maleRadioButton).toBeVisible();
    await expect(maleRadioButton).not.toBeChecked();

    await expect(femaleRadioButton).toBeVisible();
    await expect(femaleRadioButton).not.toBeChecked();

    /* Check and verify checked state */
    await maleRadioButton.click();
    // await maleRadioButton.check();  // This can also be used
    await expect(maleRadioButton).toBeChecked();
});

test('Checkboxes', async ({page}) => {
    await page.goto('https://testautomationpractice.blogspot.com/');
    await expect(page).toHaveTitle('Automation Testing Practice');

    const sundayCheckbox = page.locator('[value="sunday"]');
    const valueArray: string[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const genericCheckBoxByValue = (value: string) => page.locator(`[value="${value}"]`);

    await expect(sundayCheckbox).toBeVisible();
    await expect(sundayCheckbox).not.toBeChecked();

    /* Check single checkbox */
    await sundayCheckbox.check();
    await expect(sundayCheckbox).toBeChecked();
    expect(await sundayCheckbox.isChecked()).toBeTruthy();

    /* Check multiple checkboxes 
       use for..of loop for async/await inside for loop */
    for(let value of valueArray) {
        await genericCheckBoxByValue(value).check();
        await expect(genericCheckBoxByValue(value)).toBeChecked();
        await genericCheckBoxByValue(value).uncheck();
        await expect(genericCheckBoxByValue(value)).not.toBeChecked();
    }
});