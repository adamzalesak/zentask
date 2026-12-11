import {loginSearchSchema} from './login-search';

describe('loginSearchSchema', () => {
  it('keeps an in-app redirect', () => {
    expect(loginSearchSchema.parse({redirect: '/todos/new'})).toEqual({redirect: '/todos/new'});
  });

  it('neutralises off-site redirects', () => {
    expect(loginSearchSchema.parse({redirect: '//evil.com'})).toEqual({redirect: '/'});
    expect(loginSearchSchema.parse({redirect: 'https://evil.com'})).toEqual({redirect: '/'});
  });

  it('drops junk instead of failing the route', () => {
    expect(loginSearchSchema.parse({redirect: ['x']})).toEqual({redirect: undefined});
    expect(loginSearchSchema.parse({redirect: 42})).toEqual({redirect: undefined});
  });

  it('allows no redirect at all', () => {
    expect(loginSearchSchema.parse({})).toStrictEqual({});
  });
});
