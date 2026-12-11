import {useMutation, useQueryClient} from '@tanstack/react-query';
import type {ApiError} from '@/api/api-error';
import {createTodo, type TodoInput, type TodoListView} from '@/api/generated/zentask';
import {listTodosQueryOptions} from '../-lib/list-todos-query';

/**
 * Create is pessimistic (ADR 0012): the server assigns the key, so nothing is shown
 * before it answers. On success the todo joins the list cache — only if the list is
 * already loaded — and the list is refreshed.
 */
export function useCreateTodoMutation() {
  const queryClient = useQueryClient();
  const listKey = listTodosQueryOptions().queryKey;

  return useMutation<Awaited<ReturnType<typeof createTodo>>, ApiError, TodoInput>({
    mutationFn: (input) => createTodo(input),
    onSuccess: async (created) => {
      queryClient.setQueryData<TodoListView>(listKey, (old) =>
        old ? {...old, items: [...old.items, created]} : old
      );
      await queryClient.invalidateQueries({queryKey: listKey});
    },
  });
}
