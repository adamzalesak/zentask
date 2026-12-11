import type {TodoView} from '@/api/generated/zentask';
import {useDeleteTodoMutation, useSetCompletionMutation} from '../-hooks/use-todo-mutations';
import {TodoItem} from './TodoItem';
import {TodoQuickActions} from './TodoQuickActions';

/** Where keyboard focus goes after a list action (see TodoList). */
export type ListFocus = {
  afterToggle(key: string, completed: boolean): void;
  afterDelete(key: string): void;
};

/** A list item wired to its own optimistic mutations (one hook instance per todo). */
export function TodoRow({todo, focus}: {todo: TodoView; focus: ListFocus}) {
  const setCompletion = useSetCompletionMutation(todo.key);
  const remove = useDeleteTodoMutation(todo.key);
  const toggle = () => {
    focus.afterToggle(todo.key, !todo.completed);
    setCompletion.mutate({key: todo.key, data: {completed: !todo.completed}});
  };

  return (
    <TodoItem
      todo={todo}
      onToggle={toggle}
      actions={
        <TodoQuickActions
          todo={todo}
          onToggle={toggle}
          onDelete={() => {
            focus.afterDelete(todo.key);
            remove.mutate({key: todo.key});
          }}
        />
      }
    />
  );
}
