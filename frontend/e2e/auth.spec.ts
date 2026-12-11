import {expect, test} from '@playwright/test';
import {login, logout, register} from './helpers';

test('register, guest redirect, log out, back button, log in with any casing', async ({page}) => {
  const username = await register(page, {firstName: 'Anette', lastName: 'Black'});

  await expect(page).toHaveURL('/');
  await expect(page.getByText('Anette Black')).toBeVisible();
  await expect(page.getByText('AB', {exact: true})).toBeVisible();

  // A logged-in user opening a guest screen lands on the list.
  await page.goto('/login');
  await expect(page).toHaveURL('/');

  await logout(page);
  await page.goBack();
  await expect(page.getByRole('heading', {name: 'Hello Anette!'})).toBeHidden();
  await expect(page).toHaveURL(/\/login/);

  await page.goto('/login');
  await login(page, username.toUpperCase());
  await expect(page.getByRole('heading', {name: 'Hello Anette!'})).toBeVisible();
});

test('a protected URL sends to login and back after logging in', async ({page, browser}) => {
  const username = await register(page);
  const visitor = await browser.newPage();

  await visitor.goto('/?from=bookmark');
  await expect(visitor).toHaveURL(/\/login\?redirect=/);
  await login(visitor, username);

  await expect(visitor).toHaveURL('/?from=bookmark');
  await visitor.close();
});

test('wrong password shows a form error', async ({page}) => {
  const username = await register(page);
  await logout(page);

  await page.getByLabel('Username').fill(username);
  await page.getByLabel(/^\*?\s*Password$/).fill('wrong password');
  await page.getByRole('button', {name: /Log in/}).click();

  await expect(page.getByRole('alert')).toHaveText('Wrong username or password.');
});

test('visiting /login logged out asks for the session exactly once', async ({page}) => {
  const meRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/api/auth/me')) {
      meRequests.push(request.url());
    }
  });

  await page.goto('/login');
  await expect(page.getByRole('heading', {name: 'It’s good to have you back!'})).toBeVisible();
  // No request may follow (a redirect loop would keep asking).
  // The point is that no further request follows; networkidle is exactly that signal.
  // eslint-disable-next-line playwright/no-networkidle
  await page.waitForLoadState('networkidle');

  expect(meRequests).toHaveLength(1);
});
