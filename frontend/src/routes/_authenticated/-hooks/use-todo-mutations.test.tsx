import {QueryClientProvider, type QueryClient} from '@tanstack/react-query';
import {act, renderHook, waitFor} from '@testing-library/react';
import type {ReactNode} from 'react';
import {toast} from 'sonner';
import {ApiError, ProblemType} from '@/api/api-error';
import {getGetTodoQueryKey, type TodoListView, type TodoView} from '@/api/generated/zentask';
import {customFetch} from '@/api/http';
import {createTestQueryClient} from '@/test/render-with-router';
import {todo} from '@/test/todo-fixture';
import {resetSession} from '@/lib/session';
import {listTodosQueryOptions} from '../-lib/list-todos-query';
import {
  useCreateTodoMutation,
  useCreateTodoSubmit,
  useDeleteTodoMutation,
  useSetCompletionMutation,
  useUpdateTodoMutation,
} from './use-todo-mutations';

// The generated hooks call the API through the mutator, so the tests fake the server there.
jest.mock('@/api/http', () => ({customFetch: jest.fn()}));
jest.mock('sonner', () => ({
  toast: Object.assign(jest.fn(), {error: jest.fn(), dismiss: jest.fn()}),
}));

const listKey = listTodosQueryOptions().queryKey;
const serverError = () => new ApiError({status: 500, type: ProblemType.internalError, title: ''});

function wrapper(queryClient: QueryClient) {
  return function Wrapper({children}: {children: ReactNode}) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return {promise, resolve, reject};
}

function seed(queryClient: QueryClient, items: TodoView[]) {
  queryClient.setQueryData<TodoListView>(listKey, {items});
}

function cached(queryClient: QueryClient) {
  return queryClient.getQueryData<TodoListView>(listKey)?.items;
}

type Responder = (body: unknown) => Promise<unknown>;
let routes: Array<{method: string; url: string; respond: Responder}> = [];

/** Answers `method url` with the given responses in order (the last one repeats). */
function on(method: string, url: string, ...responses: Array<Promise<unknown> | Responder>) {
  let call = 0;
  routes.push({
    method,
    url,
    respond: (body) => {
      const next = responses[Math.min(call++, responses.length - 1)];
      return typeof next === 'function' ? next(body) : next;
    },
  });
}

/** Bodies sent to `method url`, in order. */
function sent(method: string, url: string): unknown[] {
  return jest
    .mocked(customFetch)
    .mock.calls.filter(([u, init]) => u === url && (init?.method ?? 'GET') === method)
    .map(([, init]) => (init?.body ? JSON.parse(String(init.body)) : undefined));
}

beforeEach(() => {
  jest.clearAllMocks();
  routes = [];
  // Anything not routed (e.g. refetches after settling) never resolves.
  jest.mocked(customFetch).mockImplementation((url, init) => {
    const method = init?.method ?? 'GET';
    const route = routes.find((r) => r.url === url && r.method === method);
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    return (route ? route.respond(body) : new Promise(() => {})) as never;
  });
});

const TODOS = '/api/todos';
const completion = (key: string) => `/api/todos/${key}/completion`;
const one = (key: string) => `/api/todos/${key}`;

describe('useCreateTodoMutation', () => {
  it('appends the created todo to a loaded list', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001')]);
    on('POST', TODOS, Promise.resolve(todo('ZEN00002')));
    const {result} = renderHook(() => useCreateTodoMutation(), {wrapper: wrapper(queryClient)});

    await act(() =>
      result.current.mutateAsync({data: {title: 'Title ZEN00002', description: null}})
    );

    expect(cached(queryClient)?.map((t) => t.key)).toEqual(['ZEN00001', 'ZEN00002']);
  });

  it('leaves an unloaded list alone', async () => {
    const queryClient = createTestQueryClient();
    on('POST', TODOS, Promise.resolve(todo('ZEN00001')));
    const {result} = renderHook(() => useCreateTodoMutation(), {wrapper: wrapper(queryClient)});

    await act(() => result.current.mutateAsync({data: {title: 'x', description: null}}));

    expect(queryClient.getQueryData(listKey)).toBeUndefined();
  });
});

describe('useSetCompletionMutation', () => {
  it('moves the todo to completed immediately', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001')]);
    const response = deferred<TodoView>();
    on('PUT', completion('ZEN00001'), response.promise);
    const {result} = renderHook(() => useSetCompletionMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({key: 'ZEN00001', data: {completed: true}}));

    await waitFor(() => expect(cached(queryClient)?.[0].completed).toBe(true));
    expect(sent('PUT', completion('ZEN00001'))).toEqual([{completed: true}]);
  });

  it('rolls back and shows a toast when the server fails', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001')]);
    on('PUT', completion('ZEN00001'), () => Promise.reject(serverError()));
    const {result} = renderHook(() => useSetCompletionMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({key: 'ZEN00001', data: {completed: true}}));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        'Something went wrong on our side. Please try again.'
      )
    );
    expect(cached(queryClient)?.[0].completed).toBe(false);
  });

  it('two quick toggles: requests in order, final state = last intent, no flip-back', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001')]);
    const first = deferred<TodoView>();
    const second = deferred<TodoView>();
    on('PUT', completion('ZEN00001'), first.promise, second.promise);
    const states: boolean[] = [];
    queryClient.getQueryCache().subscribe(() => {
      const value = cached(queryClient)?.[0].completed;
      if (value !== undefined && states[states.length - 1] !== value) {
        states.push(value);
      }
    });
    const {result} = renderHook(() => useSetCompletionMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({key: 'ZEN00001', data: {completed: true}}));
    await waitFor(() => expect(cached(queryClient)?.[0].completed).toBe(true));
    act(() => result.current.mutate({key: 'ZEN00001', data: {completed: false}}));
    await waitFor(() => expect(cached(queryClient)?.[0].completed).toBe(false));

    // Serialized: the second request waits for the first response.
    expect(sent('PUT', completion('ZEN00001'))).toHaveLength(1);
    await act(async () => first.resolve(todo('ZEN00001', {completed: true})));
    await waitFor(() => expect(sent('PUT', completion('ZEN00001'))).toHaveLength(2));
    expect(sent('PUT', completion('ZEN00001'))).toEqual([{completed: true}, {completed: false}]);
    await act(async () => second.resolve(todo('ZEN00001', {completed: false})));

    await waitFor(() => expect(queryClient.isMutating()).toBe(0));
    expect(cached(queryClient)?.[0].completed).toBe(false);
    expect(states).toEqual([true, false]);
  });

  it('refreshes the list only after the last todo mutation settles', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001'), todo('ZEN00002')]);
    const first = deferred<TodoView>();
    const second = deferred<TodoView>();
    on('PUT', completion('ZEN00001'), first.promise);
    on('PUT', completion('ZEN00002'), second.promise);
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    const {result: firstToggle} = renderHook(() => useSetCompletionMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });
    const {result: secondToggle} = renderHook(() => useSetCompletionMutation('ZEN00002'), {
      wrapper: wrapper(queryClient),
    });

    act(() => firstToggle.current.mutate({key: 'ZEN00001', data: {completed: true}}));
    act(() => secondToggle.current.mutate({key: 'ZEN00002', data: {completed: true}}));
    await act(async () => first.resolve(todo('ZEN00001', {completed: true})));
    expect(invalidate).not.toHaveBeenCalled();

    await act(async () => second.resolve(todo('ZEN00002', {completed: true})));
    await waitFor(() => expect(invalidate).toHaveBeenCalledTimes(1));
  });
});

describe('useCreateTodoSubmit (idempotent create, ADR 0018)', () => {
  const keysSent = () =>
    jest
      .mocked(customFetch)
      .mock.calls.filter(([url, init]) => url === TODOS && init?.method === 'POST')
      .map(([, init]) => new Headers(init?.headers).get('Idempotency-Key'));
  const input = (title: string) => ({title, description: null});

  it('sends a UUID Idempotency-Key with the create', async () => {
    on('POST', TODOS, Promise.resolve(todo('ZEN00001')));
    const {result} = renderHook(() => useCreateTodoSubmit(), {
      wrapper: wrapper(createTestQueryClient()),
    });

    await act(() => result.current(input('Buy milk')));

    expect(keysSent()).toEqual([expect.stringMatching(/^[0-9a-f-]{36}$/)]);
  });

  it('a resubmit of the same values after a failure reuses the key', async () => {
    on('POST', TODOS, Promise.reject(serverError()), Promise.resolve(todo('ZEN00001')));
    const {result} = renderHook(() => useCreateTodoSubmit(), {
      wrapper: wrapper(createTestQueryClient()),
    });

    await act(() => expect(result.current(input('Buy milk'))).rejects.toBeInstanceOf(ApiError));
    await act(() => result.current(input('Buy milk')));

    const [first, retry] = keysSent();
    expect(retry).toBe(first);
  });

  it('changed values get a new key', async () => {
    on('POST', TODOS, Promise.reject(serverError()), Promise.resolve(todo('ZEN00001')));
    const {result} = renderHook(() => useCreateTodoSubmit(), {
      wrapper: wrapper(createTestQueryClient()),
    });

    await act(() => expect(result.current(input('Buy milk'))).rejects.toBeInstanceOf(ApiError));
    await act(() => result.current(input('Buy bread')));

    const [first, second] = keysSent();
    expect(second).not.toBe(first);
  });

  it('resolves false when the session ended while it was in flight', async () => {
    const queryClient = createTestQueryClient();
    const response = deferred<TodoView>();
    on('POST', TODOS, response.promise);
    const {result} = renderHook(() => useCreateTodoSubmit(), {wrapper: wrapper(queryClient)});

    const submitted = result.current(input('Buy milk'));
    act(() => resetSession(queryClient));
    response.resolve(todo('ZEN00001'));

    await expect(submitted).resolves.toBe(false);
  });
});

describe('session safety', () => {
  it("a create answered after the session was reset leaves the next user's list alone", async () => {
    const queryClient = createTestQueryClient();
    const response = deferred<TodoView>();
    on('POST', TODOS, response.promise);
    const {result} = renderHook(() => useCreateTodoMutation(), {wrapper: wrapper(queryClient)});
    const done = result.current.mutateAsync({data: {title: 'Secret of user A', description: null}});

    // User A logs out, user B logs in and loads their list; then A's create answers.
    act(() => resetSession(queryClient));
    seed(queryClient, [todo('ZEN00001', {title: 'Todo of user B'})]);
    await act(async () => {
      response.resolve(todo('ZEN00002', {title: 'Secret of user A'}));
      await done;
    });

    expect(cached(queryClient)?.map((t) => t.title)).toEqual(['Todo of user B']);
  });

  it('a rollback after the session was reset writes nothing back', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001', {title: 'Secret of user A'})]);
    queryClient.setQueryData(
      getGetTodoQueryKey('ZEN00001'),
      todo('ZEN00001', {title: 'Secret of user A'})
    );
    const response = deferred<TodoView>();
    on('PUT', completion('ZEN00001'), response.promise);
    const {result} = renderHook(() => useSetCompletionMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });
    act(() => result.current.mutate({key: 'ZEN00001', data: {completed: true}}));
    await waitFor(() => expect(cached(queryClient)?.[0].completed).toBe(true));

    // Session expires / user logs out while the request is in flight.
    act(() => resetSession(queryClient));
    await act(async () =>
      response.reject(new ApiError({status: 401, type: ProblemType.unauthenticated, title: ''}))
    );

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(queryClient.getQueryData(listKey)).toBeUndefined();
    expect(queryClient.getQueryData(getGetTodoQueryKey('ZEN00001'))).toBeUndefined();
  });

  it('a failed toggle of one todo does not undo a successful toggle of another', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001'), todo('ZEN00002')]);
    const slowFailure = deferred<TodoView>();
    on('PUT', completion('ZEN00001'), slowFailure.promise);
    on('PUT', completion('ZEN00002'), Promise.resolve(todo('ZEN00002', {completed: true})));
    const {result: a} = renderHook(() => useSetCompletionMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });
    const {result: b} = renderHook(() => useSetCompletionMutation('ZEN00002'), {
      wrapper: wrapper(queryClient),
    });

    act(() => a.current.mutate({key: 'ZEN00001', data: {completed: true}}));
    act(() => b.current.mutate({key: 'ZEN00002', data: {completed: true}}));
    await waitFor(() => expect(b.current.isSuccess).toBe(true));
    await act(async () => slowFailure.reject(serverError()));
    await waitFor(() => expect(a.current.isError).toBe(true));

    expect(cached(queryClient)?.map((t) => [t.key, t.completed])).toEqual([
      ['ZEN00001', false],
      ['ZEN00002', true],
    ]);
  });

  it('a failed delete puts the todo back at its position', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001'), todo('ZEN00002'), todo('ZEN00003')]);
    on('DELETE', one('ZEN00002'), () => Promise.reject(serverError()));
    const {result} = renderHook(() => useDeleteTodoMutation('ZEN00002'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({key: 'ZEN00002'}));
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(cached(queryClient)?.map((t) => t.key)).toEqual(['ZEN00001', 'ZEN00002', 'ZEN00003']);
  });
});

describe('undo a delete (ADR 0019)', () => {
  const restore = (key: string) => `/api/todos/${key}/restore`;

  /** Deletes ZEN00001 of [1, 2, 3] and returns the Undo action of the toast. */
  async function deleteAndGetUndo(queryClient: QueryClient) {
    seed(queryClient, [todo('ZEN00001'), todo('ZEN00002'), todo('ZEN00003')]);
    on('DELETE', one('ZEN00002'), Promise.resolve(null));
    const {result} = renderHook(() => useDeleteTodoMutation('ZEN00002'), {
      wrapper: wrapper(queryClient),
    });
    await act(() => result.current.mutateAsync({key: 'ZEN00002'}));
    const [message, options] = jest.mocked(toast).mock.calls[0];
    const action = options?.action;
    if (!(action && typeof action === 'object' && 'onClick' in action)) {
      throw new Error('The toast offers no Undo action.');
    }
    // The click event is not used.
    return {message, undo: () => action.onClick({} as never)};
  }

  it('a deleted todo shows a toast with Undo', async () => {
    const {message} = await deleteAndGetUndo(createTestQueryClient());

    expect(message).toBe('“Title ZEN00002” deleted');
  });

  it('Undo puts the todo back at its place at once and restores it on the server', async () => {
    const queryClient = createTestQueryClient();
    const response = deferred<TodoView>();
    on('POST', restore('ZEN00002'), response.promise);
    const {undo} = await deleteAndGetUndo(queryClient);

    act(() => undo());

    await waitFor(() =>
      expect(cached(queryClient)?.map((t) => t.key)).toEqual(['ZEN00001', 'ZEN00002', 'ZEN00003'])
    );
    expect(sent('POST', restore('ZEN00002'))).toHaveLength(1);
    await act(async () => response.resolve(todo('ZEN00002', {title: 'Restored'})));
    await waitFor(() => expect(cached(queryClient)?.[1].title).toBe('Restored'));
  });

  it('a failed Undo takes the todo out again and says why', async () => {
    const queryClient = createTestQueryClient();
    on('POST', restore('ZEN00002'), () => Promise.reject(serverError()));
    const {undo} = await deleteAndGetUndo(queryClient);

    act(() => undo());

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(cached(queryClient)?.map((t) => t.key)).toEqual(['ZEN00001', 'ZEN00003']);
  });

  it('Undo after the session ended does nothing', async () => {
    const queryClient = createTestQueryClient();
    const {undo} = await deleteAndGetUndo(queryClient);
    act(() => resetSession(queryClient));

    act(() => undo());

    expect(sent('POST', restore('ZEN00002'))).toHaveLength(0);
    expect(queryClient.getQueryData(listKey)).toBeUndefined();
  });
});

describe('useDeleteTodoMutation', () => {
  it('removes the todo immediately', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001'), todo('ZEN00002')]);
    on('DELETE', one('ZEN00001'), new Promise(() => {}));
    const {result} = renderHook(() => useDeleteTodoMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({key: 'ZEN00001'}));

    await waitFor(() => expect(cached(queryClient)?.map((t) => t.key)).toEqual(['ZEN00002']));
  });

  it('puts the todo back and shows a toast when the server fails', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001'), todo('ZEN00002')]);
    on('DELETE', one('ZEN00001'), () => Promise.reject(serverError()));
    const {result} = renderHook(() => useDeleteTodoMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({key: 'ZEN00001'}));

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(cached(queryClient)?.map((t) => t.key)).toEqual(['ZEN00001', 'ZEN00002']);
  });
});

describe('detail cache', () => {
  const detailKey = getGetTodoQueryKey('ZEN00001');

  it('toggle patches the detail too, and rolls it back on failure', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001')]);
    queryClient.setQueryData(detailKey, todo('ZEN00001'));
    const response = deferred<TodoView>();
    on('PUT', completion('ZEN00001'), response.promise);
    const {result} = renderHook(() => useSetCompletionMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({key: 'ZEN00001', data: {completed: true}}));
    await waitFor(() =>
      expect(queryClient.getQueryData<TodoView>(detailKey)?.completed).toBe(true)
    );

    await act(async () => response.reject(serverError()));
    await waitFor(() =>
      expect(queryClient.getQueryData<TodoView>(detailKey)?.completed).toBe(false)
    );
  });

  it('delete drops the detail query once deleted (no refetch of a deleted todo)', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001')]);
    queryClient.setQueryData(detailKey, todo('ZEN00001'));
    on('DELETE', one('ZEN00001'), Promise.resolve(undefined));
    const {result} = renderHook(() => useDeleteTodoMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({key: 'ZEN00001'}));

    await waitFor(() =>
      expect(queryClient.getQueryCache().find({queryKey: detailKey})).toBeUndefined()
    );
  });

  it('a failed delete keeps the detail and puts the todo back', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001')]);
    queryClient.setQueryData(detailKey, todo('ZEN00001'));
    on('DELETE', one('ZEN00001'), () => Promise.reject(serverError()));
    const {result} = renderHook(() => useDeleteTodoMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({key: 'ZEN00001'}));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(queryClient.getQueryData(detailKey)).toEqual(todo('ZEN00001'));
    expect(cached(queryClient)?.map((t) => t.key)).toEqual(['ZEN00001']);
  });

  it('a 404 on delete means it is already gone: no rollback, no toast', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001'), todo('ZEN00002')]);
    on('DELETE', one('ZEN00001'), () =>
      Promise.reject(new ApiError({status: 404, type: ProblemType.notFound, title: ''}))
    );
    const {result} = renderHook(() => useDeleteTodoMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({key: 'ZEN00001'}));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(cached(queryClient)?.map((t) => t.key)).toEqual(['ZEN00002']);
    expect(toast.error).not.toHaveBeenCalled();
  });
});

describe('useUpdateTodoMutation', () => {
  const detailKey = getGetTodoQueryKey('ZEN00001');

  it('shows the new title in list and detail immediately', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001', {title: 'Old'})]);
    queryClient.setQueryData(detailKey, todo('ZEN00001', {title: 'Old'}));
    on('PUT', one('ZEN00001'), new Promise(() => {}));
    const {result} = renderHook(() => useUpdateTodoMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() =>
      result.current.mutate({key: 'ZEN00001', data: {title: ' New ', description: 'Text'}})
    );

    await waitFor(() => expect(cached(queryClient)?.[0].title).toBe('New'));
    expect(queryClient.getQueryData<TodoView>(detailKey)?.title).toBe('New');
    expect(queryClient.getQueryData<TodoView>(detailKey)?.description).toBe('Text');
    expect(sent('PUT', one('ZEN00001'))).toEqual([{title: ' New ', description: 'Text'}]);
  });

  it('restores both caches and shows a toast when the todo is gone (404)', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001', {title: 'Old'})]);
    queryClient.setQueryData(detailKey, todo('ZEN00001', {title: 'Old'}));
    on('PUT', one('ZEN00001'), () =>
      Promise.reject(new ApiError({status: 404, type: ProblemType.notFound, title: ''}))
    );
    const {result} = renderHook(() => useUpdateTodoMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({key: 'ZEN00001', data: {title: 'New', description: null}}));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Task not found. It may have been deleted.')
    );
    expect(cached(queryClient)?.[0].title).toBe('Old');
    expect(queryClient.getQueryData<TodoView>(detailKey)?.title).toBe('Old');
  });
});
