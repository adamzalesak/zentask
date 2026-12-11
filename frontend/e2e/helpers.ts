import {expect, type Page} from '@playwright/test';

export const PASSWORD = 'correct horse battery';

export function uniqueUsername(prefix = 'user'): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Registers through the UI and waits for the greeting. Returns the username. */
export async function register(
  page: Page,
  {firstName = 'Anette', lastName = 'Black', username = uniqueUsername()} = {}
): Promise<string> {
  await page.goto('/register');
  await page.getByLabel('First name').fill(firstName);
  await page.getByLabel('Last name').fill(lastName);
  await page.getByLabel('Username').fill(username);
  await page.getByLabel(/^\*?\s*Password$/).fill(PASSWORD);
  await page.getByRole('button', {name: /Register/}).click();
  await expect(page.getByRole('heading', {name: `Hello ${firstName}!`})).toBeVisible();
  return username;
}

export async function login(page: Page, username: string): Promise<void> {
  await page.getByLabel('Username').fill(username);
  await page.getByLabel(/^\*?\s*Password$/).fill(PASSWORD);
  await page.getByRole('button', {name: /Log in/}).click();
}

export async function logout(page: Page): Promise<void> {
  await page.getByRole('button', {name: 'Log out'}).click();
  await expect(page).toHaveURL(/\/login$/);
}

/** Creates a todo through the "New task" screen and waits for the list. */
export async function createTodo(page: Page, title: string, description?: string): Promise<void> {
  await page.getByRole('link', {name: /Add task/}).click();
  await page.getByLabel(/Task name/).fill(title);
  if (description) {
    await page.getByLabel('Description (Optional)').fill(description);
  }
  await page.getByRole('button', {name: /Create task/}).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', {name: title, exact: true})).toBeVisible();
}

export function section(page: Page, name: 'To-do' | 'Completed') {
  return page.locator('section').filter({has: page.getByRole('heading', {name, exact: true})});
}
