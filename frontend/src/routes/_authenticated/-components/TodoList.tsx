import type {ReactNode} from 'react';
import {useTranslation} from 'react-i18next';
import type {TodoView} from '@/api/generated/zentask';
import {splitTodos} from '../-lib/split-todos';
import {EmptyState} from './EmptyState';

type TodoListProps = {
  todos: TodoView[];
  renderItem: (todo: TodoView) => ReactNode;
};

function Section({title, children}: {title: string; children: ReactNode}) {
  return (
    <section className="mt-6">
      <h2 className="border-b border-fill-gray-hover pb-2 text-small font-h2">{title}</h2>
      {children}
    </section>
  );
}

/** "To-do" (or the empty state) and "Completed" (hidden when empty). */
export function TodoList({todos, renderItem}: TodoListProps) {
  const {t} = useTranslation();
  const {open, completed} = splitTodos(todos);

  return (
    <>
      {open.length > 0 ? (
        <Section title={t('list.open')}>{open.map(renderItem)}</Section>
      ) : (
        <EmptyState />
      )}
      {completed.length > 0 && (
        <Section title={t('list.completed')}>{completed.map(renderItem)}</Section>
      )}
    </>
  );
}
