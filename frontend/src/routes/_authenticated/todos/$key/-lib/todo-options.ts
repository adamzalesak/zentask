import {queryOptions, type QueryClient} from '@tanstack/react-query';
import {notFound} from '@tanstack/react-router';
import {ProblemType, isApiError, type ApiError} from '@/api/api-error';
import {
  getGetTodoQueryKey,
  getTodo,
  type TodoListView,
  type TodoView,
} from '@/api/generated/zentask';
import {listTodosQueryOptions} from '../../../-lib/list-todos-query';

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

/**
 * Route loader of the detail and edit screens: a missing or foreign todo (API 404) is the
 * router's "not found", rendered by the route's `notFoundComponent`; any other failure is an
 * error for the `errorComponent`.
 */
export async function loadTodo(queryClient: QueryClient, key: string): Promise<TodoView> {
  try {
    // The list first: a deep-linked todo then comes from it (one request either way), and
    // an optimistic edit or toggle always has a list to patch — otherwise the list would
    // load after the change and show the old state until the next refetch.
    await queryClient.query({...listTodosQueryOptions(), staleTime: 'static'});
    return await queryClient.query({...todoOptions(queryClient, key), staleTime: 'static'});
  } catch (error) {
    if (isApiError(error) && error.type === ProblemType.notFound) {
      throw notFound();
    }
    throw error;
  }
}
