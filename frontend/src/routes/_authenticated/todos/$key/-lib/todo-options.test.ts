import {getGetTodoQueryKey} from '@/api/generated/zentask';
import {createTestQueryClient} from '@/test/render-with-router';
import {todo} from '@/test/todo-fixture';
import {listTodosQueryOptions} from '../../../-lib/list-todos-query';
import {todoOptions} from './todo-options';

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
