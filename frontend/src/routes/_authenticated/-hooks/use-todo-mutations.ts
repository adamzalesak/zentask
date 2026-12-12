import {MutationObserver, useQueryClient, type QueryClient} from '@tanstack/react-query';
import {useRef} from 'react';
import {toast} from 'sonner';
import {ProblemType, isApiError, type ApiError} from '@/api/api-error';
import {
  getGetTodoQueryKey,
  getRestoreTodoMutationOptions,
  useCreateTodo,
  useDeleteTodo,
  useSetTodoCompletion,
  useUpdateTodo,
  type TodoInput,
  type TodoListView,
  type RestoreTodoMutationVariables,
  type TodoView,
} from '@/api/generated/zentask';
import i18n from '@/i18n/i18n';
import {phpTrim} from '@/lib/form-schemas';
import {getErrorMessage} from '@/lib/get-error-message';
import {sessionEpoch} from '@/lib/session';
import {listTodosQueryOptions} from '../-lib/list-todos-query';

/*
 * Todo mutations (ADR 0012), built on the orval-generated hooks: the request, URL and
 * variables (`{key, data}`) come from the contract; this file adds only the behaviour.
 * Create is pessimistic; toggle, update and delete are
 * optimistic: cancel in-flight reads, snapshot, patch the list and detail caches,
 * roll back + toast on error. A delete offers Undo, an optimistic restore (ADR 0019).
 *
 * Mutations of one todo share a scope, so they run one after another in click order
 * (their optimistic patches still apply immediately). The list is refreshed only when
 * the last todo mutation settles, so a refetch never overwrites a pending intent.
 */

const TODO_MUTATION_KEY = ['todo'];

function listKey() {
  return listTodosQueryOptions().queryKey;
}

/**
 * What a mutation changed, so it can be undone: only this todo (and where it was in the
 * list), never the whole list — other todos may change meanwhile. The epoch ties it to the
 * session it was taken in.
 */
type Snapshot = {epoch: number; item?: TodoView; index: number; detail?: TodoView};

async function takeSnapshot(queryClient: QueryClient, key: string): Promise<Snapshot> {
  // Read before any await: a session reset during it must leave this snapshot stale.
  const epoch = sessionEpoch();
  const detailKey = getGetTodoQueryKey(key);
  await Promise.all([
    queryClient.cancelQueries({queryKey: listKey()}),
    queryClient.cancelQueries({queryKey: detailKey}),
  ]);
  const items = queryClient.getQueryData<TodoListView>(listKey())?.items ?? [];
  const index = items.findIndex((t) => t.key === key);
  return {
    epoch,
    item: index >= 0 ? items[index] : undefined,
    index,
    detail: queryClient.getQueryData<TodoView>(detailKey),
  };
}

/** Applies `patch` to the todo in the list and detail caches; returns the snapshot. */
async function patchTodo(
  queryClient: QueryClient,
  key: string,
  patch: (todo: TodoView) => TodoView
): Promise<Snapshot> {
  const snapshot = await takeSnapshot(queryClient, key);
  queryClient.setQueryData<TodoListView>(listKey(), (list) =>
    list ? {...list, items: list.items.map((t) => (t.key === key ? patch(t) : t))} : list
  );
  queryClient.setQueryData<TodoView>(getGetTodoQueryKey(key), (detail) =>
    detail ? patch(detail) : detail
  );
  return snapshot;
}

/**
 * Puts this todo back as it was; any other todo keeps its current state. The whole item is
 * restored, so a concurrent change to the same todo is undone too until the list refetch
 * (after the last todo mutation settles) corrects it — accepted for simplicity.
 */
function restoreItem(items: TodoView[], snapshot: Snapshot): TodoView[] {
  const {item, index} = snapshot;
  if (!item) {
    return items;
  }
  if (items.some((t) => t.key === item.key)) {
    return items.map((t) => (t.key === item.key ? item : t));
  }
  const at = index < 0 ? items.length : Math.min(index, items.length);
  return [...items.slice(0, at), item, ...items.slice(at)];
}

function rollback(
  queryClient: QueryClient,
  key: string,
  snapshot: Snapshot | undefined,
  error: unknown
) {
  // The session was reset meanwhile (logout, expired session): the cache belongs to
  // nobody now, so writing the old user's data back would leak it to the next one.
  if (!snapshot || snapshot.epoch !== sessionEpoch()) {
    return;
  }
  queryClient.setQueryData<TodoListView>(listKey(), (list) =>
    list ? {...list, items: restoreItem(list.items, snapshot)} : list
  );
  if (snapshot.detail) {
    queryClient.setQueryData(getGetTodoQueryKey(key), snapshot.detail);
  }
  toast.error(getErrorMessage(error));
}

/** How long Undo stays offered; sonner pauses the timer while the toast is hovered or focused. */
const UNDO_TOAST_MS = 8000;

function offerUndo(queryClient: QueryClient, key: string, snapshot: Snapshot) {
  const title = snapshot.item?.title ?? snapshot.detail?.title ?? key;
  toast(i18n.t('list.deleted', {title}), {
    id: `deleted:${key}`,
    duration: UNDO_TOAST_MS,
    action: {label: i18n.t('list.undo'), onClick: () => undoDelete(queryClient, key, snapshot)},
  });
}

function putBack(queryClient: QueryClient, snapshot: Snapshot, item: TodoView | undefined) {
  queryClient.setQueryData<TodoListView>(listKey(), (list) =>
    list ? {...list, items: restoreItem(list.items, {...snapshot, item})} : list
  );
}

/**
 * Restores a deleted todo: back at its place at once, then confirmed (or taken out again)
 * by the server. The row that deleted it is gone, so this runs outside React through a
 * MutationObserver — still a todo mutation (scope, refresh when idle) like the others.
 */
function undoDelete(queryClient: QueryClient, key: string, deleted: Snapshot) {
  // The toast outlived the session (it is dismissed on reset, but a click may race it).
  if (deleted.epoch !== sessionEpoch()) {
    return;
  }
  const observer = new MutationObserver<TodoView, ApiError, RestoreTodoMutationVariables, Snapshot>(
    queryClient,
    getRestoreTodoMutationOptions<ApiError, Snapshot>({
      mutation: {
        ...todoScope(key),
        onMutate: () => {
          putBack(queryClient, deleted, deleted.item);
          return {...deleted, epoch: sessionEpoch()};
        },
        onSuccess: (restored, _variables, snapshot) => {
          if (snapshot.epoch !== sessionEpoch()) {
            return;
          }
          putBack(queryClient, snapshot, restored);
          queryClient.setQueryData(getGetTodoQueryKey(key), restored);
        },
        onError: (error, _variables, snapshot) => {
          if (!snapshot || snapshot.epoch !== sessionEpoch()) {
            return;
          }
          queryClient.setQueryData<TodoListView>(listKey(), (list) =>
            list ? {...list, items: list.items.filter((t) => t.key !== key)} : list
          );
          toast.error(getErrorMessage(error));
        },
        onSettled: () => refreshWhenIdle(queryClient),
      },
    })
  );
  // A failure is handled (and shown) in onError.
  observer.mutate({key}).catch(() => undefined);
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

  return useCreateTodo<ApiError, {epoch: number}>({
    mutation: {
      onMutate: () => ({epoch: sessionEpoch()}),
      onSuccess: async (created, _variables, context) => {
        // Answered after a session reset: the cache is the next user's now.
        if (context.epoch !== sessionEpoch()) {
          return;
        }
        queryClient.setQueryData<TodoListView>(listKey(), (old) =>
          old ? {...old, items: [...old.items, created]} : old
        );
        await queryClient.invalidateQueries({queryKey: listKey()});
      },
    },
  });
}

/**
 * Submits the new-todo form so that the server creates it at most once (ADR 0018): a
 * resubmit of the same values — after a lost response, a timeout, a 5xx — reuses the
 * Idempotency-Key, and the server answers with the todo it already created; changed
 * values are a new intent with a new key. Resolves true when created in the current
 * session (false: the session ended meanwhile and the caller must not navigate).
 */
export function useCreateTodoSubmit() {
  const mutation = useCreateTodoMutation();
  const attempt = useRef<{body: string; key: string} | null>(null);

  return async (data: TodoInput): Promise<boolean> => {
    const body = JSON.stringify(data);
    if (attempt.current?.body !== body) {
      attempt.current = {body, key: crypto.randomUUID()};
    }
    const epoch = sessionEpoch();
    await mutation.mutateAsync({data, headers: {'Idempotency-Key': attempt.current.key}});
    return epoch === sessionEpoch();
  };
}

export function useSetCompletionMutation(key: string) {
  const queryClient = useQueryClient();

  return useSetTodoCompletion<ApiError, Snapshot>({
    mutation: {
      ...todoScope(key),
      onMutate: ({data: {completed}}) => {
        const now = new Date().toISOString();
        return patchTodo(queryClient, key, (t) => ({
          ...t,
          completed,
          completedAt: completed ? (t.completedAt ?? now) : null,
        }));
      },
      onError: (error, _variables, snapshot) => rollback(queryClient, key, snapshot, error),
      onSettled: () => refreshWhenIdle(queryClient),
    },
  });
}

export function useDeleteTodoMutation(key: string) {
  const queryClient = useQueryClient();

  return useDeleteTodo<ApiError, Snapshot>({
    mutation: {
      ...todoScope(key),
      onMutate: async () => {
        const snapshot = await takeSnapshot(queryClient, key);
        queryClient.setQueryData<TodoListView>(listKey(), (list) =>
          list ? {...list, items: list.items.filter((t) => t.key !== key)} : list
        );
        return snapshot;
      },
      // Gone for good: drop the detail so nothing refetches it. Not in onMutate — the detail
      // screen may still be mounted then and would suspend and refetch.
      onSuccess: (_data, _variables, snapshot) => {
        queryClient.removeQueries({queryKey: getGetTodoQueryKey(key), exact: true});
        if (snapshot.epoch === sessionEpoch()) {
          offerUndo(queryClient, key, snapshot);
        }
      },
      onError: (error, _variables, snapshot) => {
        // Already deleted (another tab, a second click): that is what the user wanted.
        if (isApiError(error) && error.type === ProblemType.notFound) {
          queryClient.removeQueries({queryKey: getGetTodoQueryKey(key), exact: true});
          return;
        }
        rollback(queryClient, key, snapshot, error);
      },
      onSettled: () => refreshWhenIdle(queryClient),
    },
  });
}

export function useUpdateTodoMutation(key: string) {
  const queryClient = useQueryClient();

  return useUpdateTodo<ApiError, Snapshot>({
    mutation: {
      ...todoScope(key),
      // Show what the server will store: it trims, and blank descriptions become null.
      onMutate: ({data: {title, description}}) =>
        patchTodo(queryClient, key, (t) => ({
          ...t,
          title: phpTrim(title),
          description: phpTrim(description ?? '') || null,
          updatedAt: new Date().toISOString(),
        })),
      onError: (error, _variables, snapshot) => rollback(queryClient, key, snapshot, error),
      onSettled: async () => {
        await queryClient.invalidateQueries({queryKey: getGetTodoQueryKey(key), exact: true});
        await refreshWhenIdle(queryClient);
      },
    },
  });
}
