import {expect, test, type Page} from '@playwright/test';
import path from 'node:path';
import {createTodo, register, section} from './helpers';

/*
 * Screenshots for review (`make screenshots`), not a test of behaviour. Tagged
 * @screenshots and excluded from `make e2e`.
 */

const DIR = path.resolve(__dirname, '../../docs/screenshots');
const LOREM =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nam in tortor at purus pulvinar porta. Suspendisse eu ultrices neque, sed laoreet ante. Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia curae; Integer vitae libero ac risus egestas placerat.\n\nAgenda:\n- release notes\n- contributor guidelines';

test.use({viewport: {width: 1280, height: 800}});

async function shot(page: Page, name: string) {
  // Let menus, fonts and the route transition settle (screenshots only, not assertions).
  // eslint-disable-next-line playwright/no-wait-for-timeout
  await page.waitForTimeout(300);
  await page.screenshot({path: path.join(DIR, `${name}.png`), fullPage: true});
}

test('screenshots @screenshots', async ({page, browser}) => {
  test.setTimeout(120_000);

  await page.goto('/login');
  await expect(page.getByRole('heading', {name: 'It’s good to have you back!'})).toBeVisible();
  await shot(page, '01-login');

  await page.goto('/register');
  await expect(page.getByRole('heading', {name: 'Create your account!'})).toBeVisible();
  await shot(page, '02-register');

  await register(page, {firstName: 'Anette', lastName: 'Black'});
  await createTodo(page, 'Meeting with the contributors', LOREM);
  await createTodo(
    page,
    'Work on the first book chapter',
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Vestibulum pulvinar fermentum.'
  );
  await createTodo(
    page,
    'Lunch with Eddie',
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit.'
  );
  await page.getByRole('checkbox', {name: 'Toggle Lunch with Eddie'}).click();
  await expect(
    section(page, 'Completed').getByRole('link', {name: 'Lunch with Eddie'})
  ).toBeVisible();
  await shot(page, '03-list');

  await page
    .getByRole('button', {name: /^More actions for /})
    .first()
    .click();
  await expect(page.getByRole('menu')).toBeVisible();
  await shot(page, '05-quick-actions');
  await page.keyboard.press('Escape');

  await page.getByRole('link', {name: 'Meeting with the contributors'}).click();
  await expect(page.getByRole('heading', {name: 'Meeting with the contributors'})).toBeVisible();
  await shot(page, '06-detail');

  await page.goto('/todos/ZEN00001/edit');
  await expect(page.getByLabel(/Task name/)).toHaveValue('Meeting with the contributors');
  await shot(page, '08-edit');

  await page.goto('/todos/new');
  await expect(page.getByRole('heading', {name: 'New task'})).toBeVisible();
  await shot(page, '07-new');

  await page.getByRole('button', {name: /Create task/}).click();
  await expect(page.getByText('The field is mandatory')).toBeVisible();
  await shot(page, '10-form-errors');

  await page.goto('/todos/ZEN99999');
  await expect(page.getByRole('heading', {name: 'Task not found'})).toBeVisible();
  await shot(page, '09-not-found');

  const context = await browser.newContext({viewport: {width: 1280, height: 800}});
  const fresh = await context.newPage();
  await register(fresh, {firstName: 'Anette', lastName: 'Black'});
  await expect(fresh.getByText('You are amazing!')).toBeVisible();
  await shot(fresh, '04-list-empty');
  await context.close();
});
