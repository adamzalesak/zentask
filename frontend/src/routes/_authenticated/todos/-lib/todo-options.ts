import {queryOptions, type QueryClient} from '@tanstack/react-query';
import type {ApiError} from '@/api/api-error';
import {
  getGetTodoQueryKey,
  getTodo,
  type TodoListView,
  type TodoView,
} from '@/api/generated/zentask';
import {listTodosQueryOptions} from '../../-lib/list-todos-query';

/**
 * One todo by key. Seeded from the list cache when present, so opening a todo from
 * the list is instant (ADR 0012); a deep link or refresh loads it from the API.
 */
export function todoOptions(queryClient: QueryClient, key: string) {
  const listKey = listTodosQueryOptions().queryKey;

  return queryOptions<TodoView, ApiError>({
    queryKey: getGetTodoQueryKey(key),
    queryFn: ({signal}) => getTodo(key, {signal}),
    initialData: () =>
      queryClient.getQueryData<TodoListView>(listKey)?.items.find((todo) => todo.key === key),
    initialDataUpdatedAt: () => queryClient.getQueryState(listKey)?.dataUpdatedAt,
  });
}
