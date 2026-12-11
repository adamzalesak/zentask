import {useMutation, useQueryClient, type QueryClient} from '@tanstack/react-query';
import {toast} from 'sonner';
import type {ApiError} from '@/api/api-error';
import {
  createTodo,
  deleteTodo,
  getGetTodoQueryKey,
  setTodoCompletion,
  updateTodo,
  type TodoInput,
  type TodoListView,
  type TodoView,
} from '@/api/generated/zentask';
import {getErrorMessage} from '@/lib/get-error-message';
import {listTodosQueryOptions} from '../-lib/list-todos-query';

/*
 * Todo mutations (ADR 0012). Create is pessimistic; toggle, update and delete are
 * optimistic: cancel in-flight reads, snapshot, patch the list and detail caches,
 * roll back + toast on error.
 *
 * Mutations of one todo share a scope, so they run one after another in click order
 * (their optimistic patches still apply immediately). The list is refreshed only when
 * the last todo mutation settles, so a refetch never overwrites a pending intent.
 */

const TODO_MUTATION_KEY = ['todo'];

function listKey() {
  return listTodosQueryOptions().queryKey;
}

type Snapshot = {list?: TodoListView; detail?: TodoView};

/** Applies `patch` to the todo in the list and detail caches; returns the snapshot. */
async function patchTodo(
  queryClient: QueryClient,
  key: string,
  patch: (todo: TodoView) => TodoView
): Promise<Snapshot> {
  const detailKey = getGetTodoQueryKey(key);
  await Promise.all([
    queryClient.cancelQueries({queryKey: listKey()}),
    queryClient.cancelQueries({queryKey: detailKey}),
  ]);
  const list = queryClient.getQueryData<TodoListView>(listKey());
  const detail = queryClient.getQueryData<TodoView>(detailKey);
  if (list) {
    queryClient.setQueryData<TodoListView>(listKey(), {
      ...list,
      items: list.items.map((t) => (t.key === key ? patch(t) : t)),
    });
  }
  if (detail) {
    queryClient.setQueryData<TodoView>(detailKey, patch(detail));
  }
  return {list, detail};
}

function rollback(
  queryClient: QueryClient,
  key: string,
  snapshot: Snapshot | undefined,
  error: unknown
) {
  if (snapshot?.list) {
    queryClient.setQueryData(listKey(), snapshot.list);
  }
  if (snapshot?.detail) {
    queryClient.setQueryData(getGetTodoQueryKey(key), snapshot.detail);
  }
  toast.error(getErrorMessage(error));
}

async function refreshWhenIdle(queryClient: QueryClient) {
  // This mutation still counts as running while its onSettled executes.
  if (queryClient.isMutating({mutationKey: TODO_MUTATION_KEY}) === 1) {
    await queryClient.invalidateQueries({queryKey: listKey()});
  }
}

function todoScope(key: string) {
  return {mutationKey: TODO_MUTATION_KEY, scope: {id: `todo:${key}`}};
}

export function useCreateTodoMutation() {
  const queryClient = useQueryClient();

  return useMutation<TodoView, ApiError, TodoInput>({
    mutationFn: (input) => createTodo(input),
    onSuccess: async (created) => {
      queryClient.setQueryData<TodoListView>(listKey(), (old) =>
        old ? {...old, items: [...old.items, created]} : old
      );
      await queryClient.invalidateQueries({queryKey: listKey()});
    },
  });
}

export function useSetCompletionMutation(key: string) {
  const queryClient = useQueryClient();

  return useMutation<TodoView, ApiError, {completed: boolean}, Snapshot>({
    ...todoScope(key),
    mutationFn: ({completed}) => setTodoCompletion(key, {completed}),
    onMutate: ({completed}) => {
      const now = new Date().toISOString();
      return patchTodo(queryClient, key, (t) => ({
        ...t,
        completed,
        completedAt: completed ? (t.completedAt ?? now) : null,
      }));
    },
    onError: (error, _variables, snapshot) => rollback(queryClient, key, snapshot, error),
    onSettled: () => refreshWhenIdle(queryClient),
  });
}

export function useDeleteTodoMutation(key: string) {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError, void, Snapshot>({
    ...todoScope(key),
    mutationFn: () => deleteTodo(key),
    onMutate: async () => {
      const detailKey = getGetTodoQueryKey(key);
      await Promise.all([
        queryClient.cancelQueries({queryKey: listKey()}),
        queryClient.cancelQueries({queryKey: detailKey}),
      ]);
      const list = queryClient.getQueryData<TodoListView>(listKey());
      const detail = queryClient.getQueryData<TodoView>(detailKey);
      if (list) {
        queryClient.setQueryData<TodoListView>(listKey(), {
          ...list,
          items: list.items.filter((t) => t.key !== key),
        });
      }
      // Drop the detail entirely so nothing refetches a todo that is being deleted.
      queryClient.removeQueries({queryKey: detailKey, exact: true});
      return {list, detail};
    },
    onError: (error, _variables, snapshot) => rollback(queryClient, key, snapshot, error),
    onSettled: () => refreshWhenIdle(queryClient),
  });
}

export function useUpdateTodoMutation(key: string) {
  const queryClient = useQueryClient();

  return useMutation<TodoView, ApiError, TodoInput, Snapshot>({
    ...todoScope(key),
    mutationFn: (input) => updateTodo(key, input),
    // Show what the server will store: it trims, and blank descriptions become null.
    onMutate: ({title, description}) =>
      patchTodo(queryClient, key, (t) => ({
        ...t,
        title: title.trim(),
        description: description?.trim() || null,
        updatedAt: new Date().toISOString(),
      })),
    onError: (error, _variables, snapshot) => rollback(queryClient, key, snapshot, error),
    onSettled: async () => {
      await queryClient.invalidateQueries({queryKey: getGetTodoQueryKey(key), exact: true});
      await refreshWhenIdle(queryClient);
    },
  });
}
