import {useTranslation} from 'react-i18next';
import type {TodoView} from '@/api/generated/zentask';
import {splitTodos} from '../-lib/split-todos';
import {EmptyState} from './EmptyState';
import {TodoRow} from './TodoRow';

function Section({title, todos}: {title: string; todos: TodoView[]}) {
  return (
    <section className="mt-6" aria-label={title}>
      <h2 className="border-b border-fill-gray-hover pb-2 text-small font-h2">{title}</h2>
      <ul>
        {todos.map((todo) => (
          <li key={todo.key}>
            <TodoRow todo={todo} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** "To-do" (or the empty state) and "Completed" (hidden when empty). */
export function TodoList({todos}: {todos: TodoView[]}) {
  const {t} = useTranslation();
  const {open, completed} = splitTodos(todos);

  return (
    <>
      {open.length > 0 ? <Section title={t('list.open')} todos={open} /> : <EmptyState />}
      {completed.length > 0 && <Section title={t('list.completed')} todos={completed} />}
    </>
  );
}
