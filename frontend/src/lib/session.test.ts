import {QueryClient} from '@tanstack/react-query';
import * as csrf from '@/api/csrf';
import {resetSession, sessionEpoch} from './session';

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
