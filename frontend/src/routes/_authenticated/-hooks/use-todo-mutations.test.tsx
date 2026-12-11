import {QueryClientProvider, type QueryClient} from '@tanstack/react-query';
import {act, renderHook} from '@testing-library/react';
import type {ReactNode} from 'react';
import * as api from '@/api/generated/zentask';
import type {TodoListView} from '@/api/generated/zentask';
import {createTestQueryClient} from '@/test/render-with-router';
import {todo} from '@/test/todo-fixture';
import {listTodosQueryOptions} from '../-lib/list-todos-query';
import {useCreateTodoMutation} from './use-todo-mutations';

jest.mock('@/api/generated/zentask', () => ({
  ...jest.requireActual('@/api/generated/zentask'),
  createTodo: jest.fn(),
  listTodos: jest.fn(),
}));

function wrapper(queryClient: QueryClient) {
  return function Wrapper({children}: {children: ReactNode}) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

const listKey = listTodosQueryOptions().queryKey;

describe('useCreateTodoMutation', () => {
  beforeEach(() => {
    jest.mocked(api.listTodos).mockImplementation(() => new Promise(() => {}));
  });

  it('appends the created todo to a loaded list', async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData<TodoListView>(listKey, {items: [todo('ZEN00001')]});
    jest.mocked(api.createTodo).mockResolvedValue(todo('ZEN00002'));
    const {result} = renderHook(() => useCreateTodoMutation(), {wrapper: wrapper(queryClient)});

    await act(() => result.current.mutateAsync({title: 'Title ZEN00002', description: null}));

    expect(queryClient.getQueryData<TodoListView>(listKey)?.items.map((t) => t.key)).toEqual([
      'ZEN00001',
      'ZEN00002',
    ]);
  });

  it('leaves an unloaded list alone', async () => {
    const queryClient = createTestQueryClient();
    jest.mocked(api.createTodo).mockResolvedValue(todo('ZEN00001'));
    const {result} = renderHook(() => useCreateTodoMutation(), {wrapper: wrapper(queryClient)});

    await act(() => result.current.mutateAsync({title: 'x', description: null}));

    expect(queryClient.getQueryData(listKey)).toBeUndefined();
  });
});
