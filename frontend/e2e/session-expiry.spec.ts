import {expect, test} from '@playwright/test';
import {PASSWORD, registerViaApi} from './helpers';

test('an expired session sends the user to login and back to the page afterwards', async ({
  page,
  context,
}) => {
  const username = await registerViaApi(page);
  await page.goto('/todos/new');
  await page.getByLabel(/Task name/).fill('Written before the session expired');

  // The session ends on the server's side (expired / logged out elsewhere).
  await context.clearCookies();
  await page.getByRole('button', {name: /Create task/}).click();

  await expect(page).toHaveURL(/\/login\?redirect=/);
  await page.getByLabel('Username').fill(username);
  await page.getByLabel(/^\*?\s*Password$/).fill(PASSWORD);
  await page.getByRole('button', {name: /Log in/}).click();
  await expect(page).toHaveURL('/todos/new');
});
