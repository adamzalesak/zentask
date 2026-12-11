import {expect, test} from '@playwright/test';
import {createTodo, register, section} from './helpers';

test('create, complete, delete — keys and sections', async ({page}) => {
  await register(page);
  await expect(page.getByText('You are amazing!')).toBeVisible();

  await createTodo(page, 'First');
  await createTodo(page, 'Second');
  await expect(section(page, 'To-do').getByText('ZEN00001')).toBeVisible();
  await expect(section(page, 'To-do').getByText('ZEN00002')).toBeVisible();

  await page.getByRole('checkbox', {name: 'Toggle First'}).click();
  await expect(section(page, 'Completed').getByRole('link', {name: 'First'})).toBeVisible();

  // Quick actions: delete the completed one.
  const row = section(page, 'Completed').locator('div.relative', {hasText: 'First'}).first();
  await row.getByRole('button', {name: 'More actions'}).click();
  await page.getByRole('menuitem', {name: 'Delete'}).click();
  await expect(page.getByRole('link', {name: 'First'})).toBeHidden();
  await expect(page.getByRole('heading', {name: 'Completed'})).toBeHidden();

  await page.reload();
  await expect(page.getByRole('link', {name: 'Second'})).toBeVisible();
  await expect(page.getByRole('link', {name: 'First'})).toBeHidden();

  // The deleted number is never reused.
  await createTodo(page, 'Third');
  await expect(page.getByText('ZEN00003')).toBeVisible();
});

test('quick actions: complete from the menu, Escape closes it', async ({page}) => {
  await register(page);
  await createTodo(page, 'Menu task');

  await page.getByRole('button', {name: 'More actions'}).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toBeHidden();
  await expect(page).toHaveURL('/');

  await page.getByRole('button', {name: 'More actions'}).click();
  await page.getByRole('menuitem', {name: 'Complete'}).click();
  await expect(section(page, 'Completed').getByRole('link', {name: 'Menu task'})).toBeVisible();
  await expect(page.getByText('You are amazing!')).toBeVisible();
});

test('a failed toggle rolls back and shows a toast', async ({page}) => {
  await register(page);
  await createTodo(page, 'Fragile');
  await page.route('**/api/todos/*/completion', (route) =>
    route.fulfill({
      status: 500,
      contentType: 'application/problem+json',
      body: JSON.stringify({type: '/problems/internal-error', title: 'x', status: 500}),
    })
  );

  await page.getByRole('checkbox', {name: 'Toggle Fragile'}).click();

  await expect(page.getByText('Something went wrong on our side. Please try again.')).toBeVisible();
  await expect(section(page, 'To-do').getByRole('link', {name: 'Fragile'})).toBeVisible();
});

test('slow list shows the pending state; a failed one the error state with a working retry', async ({
  page,
}) => {
  await register(page);
  await page.goto('/todos/new');

  await page.route('**/api/todos', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  await page.getByRole('link', {name: 'Back'}).click();
  await expect(page.getByRole('status')).toBeVisible();
  await expect(page.getByRole('heading', {name: /Hello/})).toBeVisible();

  await page.unroute('**/api/todos');
  await page.goto('/todos/new');
  await page.route('**/api/todos', (route) =>
    route.fulfill({
      status: 500,
      contentType: 'application/problem+json',
      body: JSON.stringify({type: '/problems/internal-error', title: 'x', status: 500}),
    })
  );
  await page.getByRole('link', {name: 'Back'}).click();
  await expect(page.getByText('Something went wrong on our side. Please try again.')).toBeVisible();

  await page.unroute('**/api/todos');
  await page.getByRole('button', {name: 'Try again'}).click();
  await expect(page.getByRole('heading', {name: /Hello/})).toBeVisible();
});
