import {queryOptions} from '@tanstack/react-query';
import type {ApiError} from '@/api/api-error';
import {getListTodosQueryKey, listTodos, type TodoListView} from '@/api/generated/zentask';

/** The user's todos (route loader + `useSuspenseQuery`, ADR 0012). */
export function listTodosQueryOptions() {
  return queryOptions<TodoListView, ApiError>({
    queryKey: getListTodosQueryKey(),
    queryFn: ({signal}) => listTodos({signal}),
  });
}
