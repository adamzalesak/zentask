import {screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {renderWithRouter} from '@/test/render-with-router';
import {todo} from '@/test/todo-fixture';
import {TodoDetail} from './TodoDetail';

function setup(overrides = {}) {
  const onToggle = jest.fn();
  const onDelete = jest.fn();
  const view = renderWithRouter(
    <TodoDetail
      todo={todo('ZEN00001', {title: 'Buy milk', ...overrides})}
      onToggle={onToggle}
      onDelete={onDelete}
    />
  );
  return {onToggle, onDelete, view};
}

describe('TodoDetail', () => {
  it('shows the full title, key and description keeping line breaks', async () => {
    setup({description: 'Line one\nLine two'});

    expect(await screen.findByRole('heading', {name: 'Buy milk'})).toBeVisible();
    expect(screen.getByText('ZEN00001')).toBeVisible();
    const description = screen.getByText(/Line one/);
    expect(description).toHaveClass('whitespace-pre-wrap');
    expect(description).toHaveTextContent('Line one Line two', {normalizeWhitespace: true});
  });

  it('says "No description." when there is none', async () => {
    setup({description: null});

    expect(await screen.findByText('No description.')).toHaveClass('text-text-tertiary');
  });

  it('toggle reads "Mark as completed" for an open todo and calls onToggle', async () => {
    const {onToggle} = setup({completed: false});

    await userEvent.click(await screen.findByRole('button', {name: 'Mark as completed'}));

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('toggle reads "Mark as incomplete" for a completed todo', async () => {
    setup({completed: true});

    expect(await screen.findByRole('button', {name: 'Mark as incomplete'})).toBeVisible();
  });

  it('Delete calls onDelete', async () => {
    const {onDelete} = setup();

    await userEvent.click(await screen.findByRole('button', {name: 'Delete'}));

    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});
