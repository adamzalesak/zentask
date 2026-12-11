import {getGetTodoUrl, getSetTodoCompletionUrl} from './generated/zentask';

describe('generated client', () => {
  it('encodes path parameters, so a crafted key cannot reach another endpoint', () => {
    expect(getGetTodoUrl('../auth/me')).toBe('/api/todos/..%2Fauth%2Fme');
    expect(getSetTodoCompletionUrl('ZEN00001')).toBe('/api/todos/ZEN00001/completion');
  });
});
