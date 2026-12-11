import {expect, test} from '@playwright/test';
import {createTodo, register} from './helpers';

test("another user's todo is not found and never listed", async ({page, browser}) => {
  await register(page, {firstName: 'Alice', lastName: 'Owner'});
  await createTodo(page, 'Private plans');

  const context = await browser.newContext();
  const other = await context.newPage();
  await register(other, {firstName: 'Bob', lastName: 'Other'});

  await expect(other.getByText('You are amazing!')).toBeVisible();
  await expect(other.getByText('Private plans')).toBeHidden();

  await other.goto('/todos/ZEN00001');
  await expect(other.getByRole('heading', {name: 'Task not found'})).toBeVisible();
  await other.goto('/todos/ZEN00001/edit');
  await expect(other.getByRole('heading', {name: 'Task not found'})).toBeVisible();

  // Alice's todo is untouched.
  await page.reload();
  await expect(page.getByRole('link', {name: 'Private plans'})).toBeVisible();
  await context.close();
});
