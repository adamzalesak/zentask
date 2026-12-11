import {screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {renderWithRouter} from '@/test/render-with-router';
import {todo} from '@/test/todo-fixture';
import {TodoItem} from './TodoItem';

describe('TodoItem', () => {
  it('shows the title as a link to the detail, the key and a one-line description', async () => {
    await renderWithRouter(
      <TodoItem
        todo={todo('ZEN00001', {title: 'Buy milk', description: 'Two litres'})}
        onToggle={jest.fn()}
        actions={null}
      />
    );

    const link = await screen.findByRole('link', {name: 'Buy milk'});
    expect(link).toHaveAttribute('href', '/todos/ZEN00001');
    expect(screen.getByText('ZEN00001')).toBeVisible();
    expect(screen.getByText('Two litres')).toHaveClass('truncate');
  });

  it('styles a completed todo', async () => {
    await renderWithRouter(
      <TodoItem todo={todo('ZEN00001', {completed: true})} onToggle={jest.fn()} actions={null} />
    );

    expect(await screen.findByRole('link', {name: 'Title ZEN00001'})).toHaveClass(
      'text-text-tertiary'
    );
    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('keeps the checkbox and actions out of the link', async () => {
    await renderWithRouter(
      <TodoItem todo={todo('ZEN00001')} onToggle={jest.fn()} actions={<button>More</button>} />
    );

    const link = await screen.findByRole('link');
    expect(link).not.toContainElement(screen.getByRole('checkbox'));
    expect(link).not.toContainElement(screen.getByRole('button', {name: 'More'}));
  });

  it('toggles from the checkbox without navigating', async () => {
    const onToggle = jest.fn();
    const {router} = await renderWithRouter(
      <TodoItem todo={todo('ZEN00001')} onToggle={onToggle} actions={null} />
    );

    await userEvent.click(await screen.findByRole('checkbox', {name: 'Toggle Title ZEN00001'}));

    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(router.state.location.pathname).toBe('/');
  });

  it('wraps long unbroken titles', async () => {
    await renderWithRouter(
      <TodoItem
        todo={todo('ZEN00001', {title: 'a'.repeat(200)})}
        onToggle={jest.fn()}
        actions={null}
      />
    );

    // The wrapping rule sits on the title line; the browser check is the E2E overflow test.
    expect(await screen.findByText('a'.repeat(200))).toBeVisible();
  });
});
