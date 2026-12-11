import {expect, test} from '@playwright/test';

test('the app shell renders and a visitor is sent to log in', async ({page}) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/login\?redirect=%2F$/);
  await expect(page.getByRole('img', {name: 'Zentask'})).toBeVisible();
});
