import {QueryClientProvider, type QueryClient} from '@tanstack/react-query';
import {act, renderHook, waitFor} from '@testing-library/react';
import type {ReactNode} from 'react';
import {toast} from 'sonner';
import {ApiError, ProblemType} from '@/api/api-error';
import * as api from '@/api/generated/zentask';
import {getGetTodoQueryKey, type TodoListView, type TodoView} from '@/api/generated/zentask';
import {createTestQueryClient} from '@/test/render-with-router';
import {todo} from '@/test/todo-fixture';
import {listTodosQueryOptions} from '../-lib/list-todos-query';
import {
  useCreateTodoMutation,
  useDeleteTodoMutation,
  useSetCompletionMutation,
  useUpdateTodoMutation,
} from './use-todo-mutations';

jest.mock('@/api/generated/zentask', () => ({
  ...jest.requireActual('@/api/generated/zentask'),
  createTodo: jest.fn(),
  listTodos: jest.fn(),
  setTodoCompletion: jest.fn(),
  deleteTodo: jest.fn(),
  updateTodo: jest.fn(),
}));
jest.mock('sonner', () => ({toast: {error: jest.fn()}}));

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

beforeEach(() => {
  jest.clearAllMocks();
  // Refetches after settling never resolve unless a test says otherwise.
  jest.mocked(api.listTodos).mockImplementation(() => new Promise(() => {}));
});

describe('useCreateTodoMutation', () => {
  it('appends the created todo to a loaded list', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001')]);
    jest.mocked(api.createTodo).mockResolvedValue(todo('ZEN00002'));
    const {result} = renderHook(() => useCreateTodoMutation(), {wrapper: wrapper(queryClient)});

    await act(() => result.current.mutateAsync({title: 'Title ZEN00002', description: null}));

    expect(cached(queryClient)?.map((t) => t.key)).toEqual(['ZEN00001', 'ZEN00002']);
  });

  it('leaves an unloaded list alone', async () => {
    const queryClient = createTestQueryClient();
    jest.mocked(api.createTodo).mockResolvedValue(todo('ZEN00001'));
    const {result} = renderHook(() => useCreateTodoMutation(), {wrapper: wrapper(queryClient)});

    await act(() => result.current.mutateAsync({title: 'x', description: null}));

    expect(queryClient.getQueryData(listKey)).toBeUndefined();
  });
});

describe('useSetCompletionMutation', () => {
  it('moves the todo to completed immediately', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001')]);
    const response = deferred<TodoView>();
    jest.mocked(api.setTodoCompletion).mockReturnValue(response.promise);
    const {result} = renderHook(() => useSetCompletionMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({completed: true}));

    await waitFor(() => expect(cached(queryClient)?.[0].completed).toBe(true));
    expect(api.setTodoCompletion).toHaveBeenCalledWith('ZEN00001', {completed: true});
  });

  it('rolls back and shows a toast when the server fails', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001')]);
    jest.mocked(api.setTodoCompletion).mockRejectedValue(serverError());
    const {result} = renderHook(() => useSetCompletionMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({completed: true}));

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
    jest
      .mocked(api.setTodoCompletion)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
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

    act(() => result.current.mutate({completed: true}));
    await waitFor(() => expect(cached(queryClient)?.[0].completed).toBe(true));
    act(() => result.current.mutate({completed: false}));
    await waitFor(() => expect(cached(queryClient)?.[0].completed).toBe(false));

    // Serialized: the second request waits for the first response.
    expect(api.setTodoCompletion).toHaveBeenCalledTimes(1);
    await act(async () => first.resolve(todo('ZEN00001', {completed: true})));
    await waitFor(() => expect(api.setTodoCompletion).toHaveBeenCalledTimes(2));
    expect(jest.mocked(api.setTodoCompletion).mock.calls.map((c) => c[1])).toEqual([
      {completed: true},
      {completed: false},
    ]);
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
    jest
      .mocked(api.setTodoCompletion)
      .mockImplementation((key) => (key === 'ZEN00001' ? first.promise : second.promise));
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    const one = renderHook(() => useSetCompletionMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });
    const two = renderHook(() => useSetCompletionMutation('ZEN00002'), {
      wrapper: wrapper(queryClient),
    });

    act(() => one.result.current.mutate({completed: true}));
    act(() => two.result.current.mutate({completed: true}));
    await act(async () => first.resolve(todo('ZEN00001', {completed: true})));
    expect(invalidate).not.toHaveBeenCalled();

    await act(async () => second.resolve(todo('ZEN00002', {completed: true})));
    await waitFor(() => expect(invalidate).toHaveBeenCalledTimes(1));
  });
});

describe('useDeleteTodoMutation', () => {
  it('removes the todo immediately', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001'), todo('ZEN00002')]);
    jest.mocked(api.deleteTodo).mockReturnValue(new Promise(() => {}));
    const {result} = renderHook(() => useDeleteTodoMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate());

    await waitFor(() => expect(cached(queryClient)?.map((t) => t.key)).toEqual(['ZEN00002']));
  });

  it('puts the todo back and shows a toast when the server fails', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001'), todo('ZEN00002')]);
    jest.mocked(api.deleteTodo).mockRejectedValue(serverError());
    const {result} = renderHook(() => useDeleteTodoMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate());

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
    jest.mocked(api.setTodoCompletion).mockReturnValue(response.promise);
    const {result} = renderHook(() => useSetCompletionMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({completed: true}));
    await waitFor(() =>
      expect(queryClient.getQueryData<TodoView>(detailKey)?.completed).toBe(true)
    );

    await act(async () => response.reject(serverError()));
    await waitFor(() =>
      expect(queryClient.getQueryData<TodoView>(detailKey)?.completed).toBe(false)
    );
  });

  it('delete drops the detail query (no refetch of a deleted todo) and restores it on failure', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001')]);
    queryClient.setQueryData(detailKey, todo('ZEN00001'));
    const response = deferred<void>();
    jest.mocked(api.deleteTodo).mockReturnValue(response.promise);
    const {result} = renderHook(() => useDeleteTodoMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate());
    await waitFor(() =>
      expect(queryClient.getQueryCache().find({queryKey: detailKey})).toBeUndefined()
    );

    await act(async () => response.reject(serverError()));
    await waitFor(() => expect(queryClient.getQueryData(detailKey)).toEqual(todo('ZEN00001')));
    expect(cached(queryClient)?.map((t) => t.key)).toEqual(['ZEN00001']);
  });
});

describe('useUpdateTodoMutation', () => {
  const detailKey = getGetTodoQueryKey('ZEN00001');

  it('shows the new title in list and detail immediately', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001', {title: 'Old'})]);
    queryClient.setQueryData(detailKey, todo('ZEN00001', {title: 'Old'}));
    jest.mocked(api.updateTodo).mockReturnValue(new Promise(() => {}));
    const {result} = renderHook(() => useUpdateTodoMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({title: ' New ', description: 'Text'}));

    await waitFor(() => expect(cached(queryClient)?.[0].title).toBe('New'));
    expect(queryClient.getQueryData<TodoView>(detailKey)?.title).toBe('New');
    expect(queryClient.getQueryData<TodoView>(detailKey)?.description).toBe('Text');
    expect(api.updateTodo).toHaveBeenCalledWith('ZEN00001', {title: ' New ', description: 'Text'});
  });

  it('restores both caches and shows a toast when the todo is gone (404)', async () => {
    const queryClient = createTestQueryClient();
    seed(queryClient, [todo('ZEN00001', {title: 'Old'})]);
    queryClient.setQueryData(detailKey, todo('ZEN00001', {title: 'Old'}));
    jest
      .mocked(api.updateTodo)
      .mockRejectedValue(new ApiError({status: 404, type: ProblemType.notFound, title: ''}));
    const {result} = renderHook(() => useUpdateTodoMutation('ZEN00001'), {
      wrapper: wrapper(queryClient),
    });

    act(() => result.current.mutate({title: 'New', description: null}));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Task not found. It may have been deleted.')
    );
    expect(cached(queryClient)?.[0].title).toBe('Old');
    expect(queryClient.getQueryData<TodoView>(detailKey)?.title).toBe('Old');
  });
});
