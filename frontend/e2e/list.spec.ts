import {expect, test} from '@playwright/test';
import {createTodo, createTodoViaApi, register, registerViaApi, row, section} from './helpers';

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
  await row(page, 'Completed', 'First')
    .getByRole('button', {name: /^More actions for /})
    .click();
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

  await page.getByRole('button', {name: /^More actions for /}).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toBeHidden();
  await expect(page).toHaveURL('/');

  await page.getByRole('button', {name: /^More actions for /}).click();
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

test('the page title names the screen', async ({page}) => {
  await registerViaApi(page);
  await page.goto('/');

  await expect(page).toHaveTitle('Tasks - Zentask');
});

test('a 200-character title without spaces does not overflow the card', async ({page}) => {
  await registerViaApi(page);
  const title = 'a'.repeat(200);
  await createTodoViaApi(page, title);
  await page.goto('/');

  const item = row(page, 'To-do', title);
  await expect(item).toBeVisible();
  const overflows = await item.evaluate((el) => el.scrollWidth > el.clientWidth);
  expect(overflows).toBe(false);
});

test('keyboard focus follows the todo after toggling and moves on after deleting', async ({
  page,
}) => {
  await registerViaApi(page);
  await createTodoViaApi(page, 'First');
  await createTodoViaApi(page, 'Second');
  await page.goto('/');

  // Space on a checkbox: the todo moves to "Completed" and keeps the focus.
  await page.getByRole('checkbox', {name: 'Toggle First'}).focus();
  await page.keyboard.press('Space');
  await expect(row(page, 'Completed', 'First')).toBeVisible();
  await expect(page.getByRole('checkbox', {name: 'Toggle First'})).toBeFocused();

  // Delete from the menu with the keyboard: focus goes to the next todo.
  await row(page, 'To-do', 'Second')
    .getByRole('button', {name: /^More actions for /})
    .focus();
  await page.keyboard.press('Enter');
  await page.getByRole('menuitem', {name: 'Delete'}).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', {name: 'Second'})).toBeHidden();
  await expect(page.getByRole('checkbox', {name: 'Toggle First'})).toBeFocused();

  // Deleting the last todo: focus goes to "Add task".
  await row(page, 'Completed', 'First')
    .getByRole('button', {name: /^More actions for /})
    .focus();
  await page.keyboard.press('Enter');
  await page.getByRole('menuitem', {name: 'Delete'}).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', {name: /Add task/})).toBeFocused();
});

test('a deleted todo can be brought back with Undo, key and all', async ({page}) => {
  await registerViaApi(page);
  await createTodoViaApi(page, 'First');
  await createTodoViaApi(page, 'Second');
  await page.goto('/');

  await row(page, 'To-do', 'First')
    .getByRole('button', {name: /^More actions for /})
    .click();
  await page.getByRole('menuitem', {name: 'Delete'}).click();
  await expect(page.getByRole('link', {name: 'First'})).toBeHidden();
  await expect(page.getByText('“First” deleted')).toBeVisible();

  await page.getByRole('button', {name: 'Undo'}).click();

  await expect(row(page, 'To-do', 'First')).toBeVisible();
  await page.reload();
  await expect(row(page, 'To-do', 'First')).toBeVisible();
  await expect(page.getByText('ZEN00001')).toBeVisible();
});
