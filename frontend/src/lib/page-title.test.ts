import {pageTitle} from './page-title';

describe('pageTitle', () => {
  it('suffixes the app name', () => {
    expect(pageTitle('Tasks')).toBe('Tasks - Zentask');
    expect(pageTitle()).toBe('Zentask');
  });
});
