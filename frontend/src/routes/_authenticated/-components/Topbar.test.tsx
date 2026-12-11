/** @jest-environment jsdom */
import {screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as csrf from '@/api/csrf';
import {customFetch} from '@/api/http';
import {renderWithRouter} from '@/test/render-with-router';
import {Topbar} from './Topbar';

// The generated logout hook calls the API through the mutator.
jest.mock('@/api/http', () => ({customFetch: jest.fn()}));

const user = {username: 'anette', firstName: 'Anette', lastName: 'Black'};

describe('Topbar', () => {
  it('shows the full name and initials', async () => {
    await renderWithRouter(<Topbar user={user} />);

    expect(await screen.findByText('Anette Black')).toBeVisible();
    expect(screen.getByText('AB')).toBeVisible();
    expect(screen.getByRole('img', {name: 'Zentask'})).toBeVisible();
  });

  it('logs out: calls the API, clears the cache and the token, goes to /login', async () => {
    const calls: string[] = [];
    jest.mocked(customFetch).mockImplementation(async (url, init) => {
      if (url === '/api/auth/logout' && init?.method === 'POST') {
        calls.push('logout');
      }
      return undefined as never;
    });
    const reset = jest.spyOn(csrf, 'resetCsrfToken').mockImplementation(() => {
      calls.push('resetCsrfToken');
    });
    const {queryClient} = await renderWithRouter(<Topbar user={user} />);
    queryClient.setQueryData(['something'], 1);
    const clear = jest.spyOn(queryClient, 'clear');
    clear.mockImplementation(() => {
      calls.push('clear');
    });

    await userEvent.click(await screen.findByRole('button', {name: 'Log out'}));

    expect(await screen.findByText('route:/login')).toBeInTheDocument();
    await waitFor(() => expect(calls).toEqual(['logout', 'clear', 'resetCsrfToken']));
    reset.mockRestore();
  });
});
