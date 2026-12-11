import {screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {renderWithRouter} from '@/test/render-with-router';
import {todo} from '@/test/todo-fixture';
import {TodoQuickActions} from './TodoQuickActions';

async function setup(completed = false) {
  const onToggle = jest.fn();
  const onDelete = jest.fn();
  const rendered = await renderWithRouter(
    <TodoQuickActions
      todo={todo('ZEN00001', {completed})}
      onToggle={onToggle}
      onDelete={onDelete}
    />
  );
  const trigger = await screen.findByRole('button', {name: 'More actions'});
  return {onToggle, onDelete, trigger, ...rendered};
}

describe('TodoQuickActions', () => {
  it('offers "Complete" and "Delete" for an open todo', async () => {
    const {trigger} = await setup(false);

    await userEvent.click(trigger);

    expect(await screen.findByRole('menuitem', {name: 'Complete'})).toBeVisible();
    expect(screen.getByRole('menuitem', {name: 'Delete'})).toBeVisible();
  });

  it('offers "Mark as incomplete" for a completed todo', async () => {
    const {trigger} = await setup(true);

    await userEvent.click(trigger);

    expect(await screen.findByRole('menuitem', {name: 'Mark as incomplete'})).toBeVisible();
  });

  it('calls the handler of the chosen item and closes', async () => {
    const {trigger, onToggle, onDelete} = await setup();

    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole('menuitem', {name: 'Complete'}));
    expect(onToggle).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());

    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole('menuitem', {name: 'Delete'}));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('works from the keyboard: open with Enter, move with arrows, choose with Enter', async () => {
    const {trigger, onDelete} = await setup(false);

    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await screen.findByRole('menuitem', {name: 'Complete'});
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{Enter}');

    await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1));
  });

  it('closes on Escape', async () => {
    const {trigger} = await setup();

    await userEvent.click(trigger);
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });

  it('closes on an outside click', async () => {
    const {trigger} = await setup();

    await userEvent.click(trigger);
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    await userEvent.click(document.body);

    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });

  it('"Edit" links to the edit screen, between toggle and Delete', async () => {
    const {trigger} = await setup();

    await userEvent.click(trigger);

    const items = await screen.findAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual(['Complete', 'Edit', 'Delete']);
    expect(screen.getByRole('menuitem', {name: 'Edit'})).toHaveAttribute(
      'href',
      '/todos/ZEN00001/edit'
    );
  });

  it('opening the menu does not navigate', async () => {
    const {trigger, router} = await setup();

    await userEvent.click(trigger);

    expect(router.state.location.pathname).toBe('/');
  });
});
