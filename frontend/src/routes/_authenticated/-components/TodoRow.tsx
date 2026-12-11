import type {TodoView} from '@/api/generated/zentask';
import {useDeleteTodoMutation, useSetCompletionMutation} from '../-hooks/use-todo-mutations';
import {TodoItem} from './TodoItem';
import {TodoQuickActions} from './TodoQuickActions';

/** A list item wired to its own optimistic mutations (one hook instance per todo). */
export function TodoRow({todo}: {todo: TodoView}) {
  const setCompletion = useSetCompletionMutation(todo.key);
  const remove = useDeleteTodoMutation(todo.key);
  const toggle = () => setCompletion.mutate({key: todo.key, data: {completed: !todo.completed}});

  return (
    <TodoItem
      todo={todo}
      onToggle={toggle}
      actions={
        <TodoQuickActions
          todo={todo}
          onToggle={toggle}
          onDelete={() => remove.mutate({key: todo.key})}
        />
      }
    />
  );
}
