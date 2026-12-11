import {Link} from '@tanstack/react-router';
import type {ReactNode} from 'react';
import {useTranslation} from 'react-i18next';
import type {TodoView} from '@/api/generated/zentask';
import {Checkbox} from '@/components/ui/checkbox';
import {cn} from '@/lib/utils';
import {TodoKey} from './TodoKey';

type TodoItemProps = {
  todo: TodoView;
  onToggle: () => void;
  actions: ReactNode;
};

/**
 * One row of the list (prototype `.item`). Stretched-link pattern: the title link's
 * `::after` covers the whole row, while the checkbox and the actions sit above it —
 * no interactive element is nested inside the link.
 */
export function TodoItem({todo, onToggle, actions}: TodoItemProps) {
  const {t} = useTranslation();

  return (
    <div className="relative flex items-start gap-3 py-3">
      <Checkbox
        // The list moves keyboard focus here after an action (TodoList).
        data-todo-key={todo.key}
        className="relative z-10 mt-0.5"
        checked={todo.completed}
        onCheckedChange={onToggle}
        aria-label={t('todo.toggle', {title: todo.title})}
      />
      <div className="min-w-0 flex-1">
        <div className="text-small font-alt [overflow-wrap:anywhere]">
          <Link
            to="/todos/$key"
            params={{key: todo.key}}
            className={cn(
              'outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-3 focus-visible:after:ring-ring/50',
              todo.completed && 'text-text-tertiary'
            )}
          >
            {todo.title}
          </Link>
          <TodoKey value={todo.key} className="ml-2 font-normal" />
        </div>
        {todo.description && (
          <p className="mt-0.5 truncate text-xs text-text-tertiary">{todo.description}</p>
        )}
      </div>
      <div className="relative z-10">{actions}</div>
    </div>
  );
}
