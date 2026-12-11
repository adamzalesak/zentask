import {QueryClient} from '@tanstack/react-query';
import * as csrf from '@/api/csrf';
import type {AppRouter} from '@/router';
import {handleSessionExpired, resetSession, sessionEpoch} from './session';

describe('resetSession', () => {
  it('drops every cached response and the CSRF token and starts a new epoch', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(['/api/todos'], {items: []});
    const reset = jest.spyOn(csrf, 'resetCsrfToken').mockImplementation(() => {});
    const before = sessionEpoch();

    resetSession(queryClient);

    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
    expect(reset).toHaveBeenCalledTimes(1);
    expect(sessionEpoch()).toBe(before + 1);
    reset.mockRestore();
  });
});

describe('handleSessionExpired', () => {
  function router(pathname: string, href: string) {
    return {
      state: {location: {pathname, href}},
      navigate: jest.fn().mockResolvedValue(undefined),
    } as unknown as AppRouter & {navigate: jest.Mock};
  }

  it('resets the session and goes to login, coming back to the page afterwards', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(['/api/todos'], {items: []});
    const app = router('/todos/new', '/todos/new?x=1');

    handleSessionExpired(queryClient, app);

    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
    expect(app.navigate).toHaveBeenCalledWith({
      to: '/login',
      search: {redirect: '/todos/new?x=1'},
      replace: true,
    });
  });

  it('does nothing on the login page, where a 401 is expected', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(['/api/auth/me'], null);
    const app = router('/login', '/login');

    handleSessionExpired(queryClient, app);

    expect(app.navigate).not.toHaveBeenCalled();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(1);
  });
});
