import {todo} from '@/test/todo-fixture';
import {splitTodos} from './split-todos';

describe('splitTodos', () => {
  it('splits open and completed, keeping the input order', () => {
    const open1 = todo('ZEN00001');
    const done1 = todo('ZEN00002', {completed: true});
    const open2 = todo('ZEN00003');

    expect(splitTodos([open1, done1, open2])).toEqual({open: [open1, open2], completed: [done1]});
  });

  it('handles an empty list', () => {
    expect(splitTodos([])).toEqual({open: [], completed: []});
  });
});
