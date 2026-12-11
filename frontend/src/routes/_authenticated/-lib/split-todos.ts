import type {TodoView} from '@/api/generated/zentask';

/** "To-do" and "Completed" sections; each keeps the API order (by number). */
export function splitTodos(todos: TodoView[]): {open: TodoView[]; completed: TodoView[]} {
  return {
    open: todos.filter((todo) => !todo.completed),
    completed: todos.filter((todo) => todo.completed),
  };
}
