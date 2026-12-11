import {useEffect, useRef} from 'react';
import {useTranslation} from 'react-i18next';
import type {TodoView} from '@/api/generated/zentask';
import {splitTodos} from '../-lib/split-todos';
import {EmptyState} from './EmptyState';
import {TodoRow, type ListFocus} from './TodoRow';

/** Id of the "Add task" link: where focus goes when the last todo is deleted. */
export const ADD_TASK_ID = 'add-task';

function Section({title, todos, focus}: {title: string; todos: TodoView[]; focus: ListFocus}) {
  return (
    <section className="mt-6" aria-label={title}>
      <h2 className="border-b border-fill-gray-hover pb-2 text-small font-h2">{title}</h2>
      <ul>
        {todos.map((todo) => (
          <li key={todo.key}>
            <TodoRow todo={todo} focus={focus} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * "To-do" (or the empty state) and "Completed" (hidden when empty).
 *
 * Keyboard focus survives list actions: a toggled todo moves to the other section (its
 * row remounts) and takes the focus back; after a delete the next todo (or the previous,
 * or "Add task") gets it — otherwise focus would fall to <body>.
 */
export function TodoList({todos}: {todos: TodoView[]}) {
  const {t} = useTranslation();
  const {open, completed} = splitTodos(todos);
  // Where focus goes once the list shows the action's result (optimistic updates land
  // a moment after the click).
  const pending = useRef<{target: string; ready: (todos: TodoView[]) => boolean} | null>(null);

  const focus: ListFocus = {
    afterToggle: (key, completed) => {
      pending.current = {
        target: key,
        ready: (list) => list.some((todo) => todo.key === key && todo.completed === completed),
      };
    },
    afterDelete: (key) => {
      const order = [...open, ...completed];
      const index = order.findIndex((todo) => todo.key === key);
      pending.current = {
        target: (order[index + 1] ?? order[index - 1])?.key ?? ADD_TASK_ID,
        ready: (list) => !list.some((todo) => todo.key === key),
      };
    },
  };

  useEffect(() => {
    if (!pending.current?.ready(todos)) {
      return;
    }
    const {target} = pending.current;
    pending.current = null;
    const element =
      target === ADD_TASK_ID
        ? document.getElementById(ADD_TASK_ID)
        : document.querySelector<HTMLElement>(`[data-todo-key="${target}"]`);
    element?.focus();
  });

  return (
    <>
      {open.length > 0 ? (
        <Section title={t('list.open')} todos={open} focus={focus} />
      ) : (
        <EmptyState />
      )}
      {completed.length > 0 && (
        <Section title={t('list.completed')} todos={completed} focus={focus} />
      )}
    </>
  );
}
