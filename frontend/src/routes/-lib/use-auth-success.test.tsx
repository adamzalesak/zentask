import {screen, waitFor} from '@testing-library/react';
import {useEffect} from 'react';
import * as csrf from '@/api/csrf';
import {getGetMeQueryKey, type UserView} from '@/api/generated/zentask';
import {createTestQueryClient, renderWithRouter} from '@/test/render-with-router';
import {useAuthSuccess} from './use-auth-success';

const user: UserView = {username: 'anette', firstName: 'Anette', lastName: 'Black'};

function AfterLogin({redirect}: {redirect: unknown}) {
  const onSuccess = useAuthSuccess();
  useEffect(() => {
    void onSuccess(user, redirect);
  }, [onSuccess, redirect]);
  return null;
}

describe('useAuthSuccess', () => {
  it('drops the previous session, refreshes the token, seeds me and opens the redirect', async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(['/api/todos'], {items: [{key: 'ZEN00001'}]});
    const refresh = jest.spyOn(csrf, 'refreshCsrfToken').mockResolvedValue('token');

    await renderWithRouter(<AfterLogin redirect="/todos/new" />, {queryClient});

    expect(await screen.findByText('route:/todos/new')).toBeVisible();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryData(['/api/todos'])).toBeUndefined();
    expect(queryClient.getQueryData(getGetMeQueryKey())).toEqual(user);
    refresh.mockRestore();
  });

  it('never leaves the app for an off-site redirect', async () => {
    const refresh = jest.spyOn(csrf, 'refreshCsrfToken').mockResolvedValue('token');

    const {router} = await renderWithRouter(<AfterLogin redirect="//evil.com" />);

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    await waitFor(() => expect(router.state.location.href).toBe('/'));
    refresh.mockRestore();
  });
});
