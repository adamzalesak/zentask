import {expect, test} from '@playwright/test';
import {
  createTodo,
  createTodoViaApi,
  login,
  logout,
  register,
  registerViaApi,
  section,
} from './helpers';

test('full flow: create, complete, edit, discard, delete, persist across login', async ({page}) => {
  const username = await register(page);
  await expect(page.getByText('You are amazing!')).toBeVisible();

  await createTodo(page, 'First');
  await createTodo(page, 'Second', 'Line one\nLine two');
  await expect(page.getByText('ZEN00001')).toBeVisible();
  await expect(page.getByText('ZEN00002')).toBeVisible();

  await page.getByRole('checkbox', {name: 'Toggle First'}).click();
  await expect(section(page, 'Completed').getByRole('link', {name: 'First'})).toBeVisible();

  // Detail, then edit the title.
  await page.getByRole('link', {name: 'Second'}).click();
  await expect(page).toHaveURL('/todos/ZEN00002');
  await expect(page.getByRole('heading', {name: 'Second'})).toBeVisible();
  await expect(page.getByText('Line one')).toBeVisible();
  await page.getByRole('link', {name: /Edit/}).click();
  await expect(page).toHaveURL('/todos/ZEN00002/edit');
  await page.getByLabel(/Task name/).fill('Second (edited)');
  await page.getByRole('button', {name: /Save changes/}).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', {name: 'Second (edited)'})).toBeVisible();

  // Discard leaves it unchanged.
  await page.getByRole('link', {name: 'Second (edited)'}).click();
  await page.getByRole('link', {name: /Edit/}).click();
  await page.getByLabel(/Task name/).fill('Should not be saved');
  await page.getByRole('link', {name: 'Discard changes'}).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', {name: 'Second (edited)'})).toBeVisible();

  // Toggle on detail is reflected on the list.
  await page.getByRole('link', {name: 'Second (edited)'}).click();
  await page.getByRole('button', {name: 'Mark as completed'}).click();
  await expect(page.getByRole('button', {name: 'Mark as incomplete'})).toBeVisible();
  await page.getByRole('button', {name: 'Mark as incomplete'}).click();
  await expect(page.getByRole('button', {name: 'Mark as completed'})).toBeVisible();

  // Delete from detail: back on the list, and the deleted todo is never fetched again.
  const detailFetches: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'GET' && request.url().endsWith('/api/todos/ZEN00002')) {
      detailFetches.push(request.url());
    }
  });
  await page.getByRole('button', {name: 'Delete'}).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', {name: 'Second (edited)'})).toBeHidden();
  // The point is that no further request follows; networkidle is exactly that signal.
  // eslint-disable-next-line playwright/no-networkidle
  await page.waitForLoadState('networkidle');
  expect(detailFetches).toEqual([]);

  await logout(page);
  await login(page, username);
  await expect(section(page, 'Completed').getByRole('link', {name: 'First'})).toBeVisible();
  await expect(page.getByRole('link', {name: /Second/})).toBeHidden();
});

test('deep link and refresh load the detail by key; a missing key is "Task not found"', async ({
  page,
}) => {
  await register(page);
  await createTodo(page, 'Deep linked');

  await page.goto('/todos/ZEN00001');
  await expect(page.getByRole('heading', {name: 'Deep linked'})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', {name: 'Deep linked'})).toBeVisible();

  await page.goto('/todos/ZEN99999');
  await expect(page.getByRole('heading', {name: 'Task not found'})).toBeVisible();
  await page.goto('/todos/zen00001');
  await expect(page.getByRole('heading', {name: 'Task not found'})).toBeVisible();
  await page.getByRole('link', {name: 'Back to tasks'}).click();
  await expect(page).toHaveURL('/');
});

test('empty name on edit shows "The field is mandatory" and sends nothing', async ({page}) => {
  await register(page);
  await createTodo(page, 'Keep me');
  await page.goto('/todos/ZEN00001/edit');

  let updates = 0;
  page.on('request', (request) => {
    if (request.method() === 'PUT') {
      updates += 1;
    }
  });
  await page.getByLabel(/Task name/).fill('   ');
  await page.getByRole('button', {name: /Save changes/}).click();

  await expect(page.getByText('The field is mandatory')).toBeVisible();
  expect(updates).toBe(0);
});

test('an edit opened by deep link shows the new title on the list right away', async ({page}) => {
  await registerViaApi(page);
  await createTodoViaApi(page, 'Old title');

  await page.goto('/todos/ZEN00001/edit');
  await page.getByLabel(/Task name/).fill('New title');
  await page.getByRole('button', {name: /Save changes/}).click();

  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', {name: 'New title'})).toBeVisible();
  await expect(page.getByRole('link', {name: 'Old title'})).toBeHidden();
});

test('a double click on Delete deletes once, without an error', async ({page}) => {
  await registerViaApi(page);
  await createTodoViaApi(page, 'To delete');
  const deletes: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'DELETE') {
      deletes.push(request.url());
    }
  });

  await page.goto('/todos/ZEN00001');
  await page.getByRole('button', {name: 'Delete'}).dblclick();

  await expect(page).toHaveURL('/');
  await expect(page.getByText('You are amazing!')).toBeVisible();
  await expect(page.getByText(/Task not found|went wrong/)).toBeHidden();
  expect(deletes).toHaveLength(1);
});

test('a create whose response was lost is not duplicated by submitting again', async ({page}) => {
  await registerViaApi(page);
  await page.goto('/todos/new');
  let loseNextAnswer = true;
  await page.route('**/api/todos', async (route) => {
    if (route.request().method() !== 'POST' || !loseNextAnswer) {
      return route.fallback();
    }
    loseNextAnswer = false;
    await route.fetch(); // reaches the server: the todo is created…
    await route.abort('connectionreset'); // …but the answer never arrives
  });

  await page.getByLabel(/Task name/).fill('Buy milk');
  await page.getByRole('button', {name: /Create task/}).click();
  await expect(page.getByText(/Cannot reach the server/)).toBeVisible();
  await page.getByRole('button', {name: /Create task/}).click();

  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', {name: 'Buy milk'})).toHaveCount(1);
  await expect(page.getByText('ZEN00001')).toBeVisible();
  await expect(page.getByText('ZEN00002')).toBeHidden();
});
