import {getGetTodoQueryKey} from '@/api/generated/zentask';
import {createTestQueryClient} from '@/test/render-with-router';
import {todo} from '@/test/todo-fixture';
import {listTodosQueryOptions} from '../../../-lib/list-todos-query';
import {ApiError, ProblemType} from '@/api/api-error';
import {customFetch} from '@/api/http';
import {loadTodo, todoOptions} from './todo-options';

jest.mock('@/api/http', () => ({customFetch: jest.fn()}));

describe('todoOptions', () => {
  it('loads by key', () => {
    const options = todoOptions(createTestQueryClient(), 'ZEN00003');

    expect(options.queryKey).toEqual(getGetTodoQueryKey('ZEN00003'));
  });

  it('seeds from the list cache when the todo is there', () => {
    const queryClient = createTestQueryClient();
    const second = todo('ZEN00002');
    queryClient.setQueryData(listTodosQueryOptions().queryKey, {items: [todo('ZEN00001'), second]});
    const listUpdatedAt = queryClient.getQueryState(
      listTodosQueryOptions().queryKey
    )?.dataUpdatedAt;

    const options = todoOptions(queryClient, 'ZEN00002');

    expect(typeof options.initialData === 'function' ? options.initialData() : undefined).toBe(
      second
    );
    expect(
      typeof options.initialDataUpdatedAt === 'function'
        ? options.initialDataUpdatedAt()
        : undefined
    ).toBe(listUpdatedAt);
  });

  it('has no initial data with an empty cache (deep link / refresh)', () => {
    const options = todoOptions(createTestQueryClient(), 'ZEN00003');

    expect(typeof options.initialData === 'function' ? options.initialData() : undefined).toBe(
      undefined
    );
  });
});

describe('loadTodo', () => {
  beforeEach(() => jest.clearAllMocks());

  it('loads the list first, so a deep-linked todo comes from it and edits can patch it', async () => {
    const queryClient = createTestQueryClient();
    jest
      .mocked(customFetch)
      .mockImplementation(async (url) =>
        url === '/api/todos' ? ({items: [todo('ZEN00001')]} as never) : (undefined as never)
      );

    await expect(loadTodo(queryClient, 'ZEN00001')).resolves.toEqual(todo('ZEN00001'));

    expect(jest.mocked(customFetch).mock.calls.map(([url]) => url)).toEqual(['/api/todos']);
    expect(queryClient.getQueryData(listTodosQueryOptions().queryKey)).toBeDefined();
  });

  it('turns an API 404 into the router not-found', async () => {
    const queryClient = createTestQueryClient();
    jest.mocked(customFetch).mockImplementation(async (url) => {
      if (url === '/api/todos') {
        return {items: []} as never;
      }
      throw new ApiError({status: 404, type: ProblemType.notFound, title: ''});
    });

    await expect(loadTodo(queryClient, 'ZEN00009')).rejects.toMatchObject({isNotFound: true});
  });

  it('rethrows other failures for the error component', async () => {
    const queryClient = createTestQueryClient();
    const failure = new ApiError({status: 500, type: ProblemType.internalError, title: ''});
    jest.mocked(customFetch).mockRejectedValue(failure);

    await expect(loadTodo(queryClient, 'ZEN00001')).rejects.toBe(failure);
  });
});
