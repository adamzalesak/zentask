/** @jest-environment node */
import {isRedirect} from '@tanstack/react-router';
import {ApiError, ProblemType} from '@/api/api-error';
import {customFetch} from '@/api/http';
import {createTestQueryClient} from '@/test/render-with-router';
import {redirectIfLoggedIn, requireSession} from './session-guards';

jest.mock('@/api/http', () => ({customFetch: jest.fn()}));

const user = {username: 'anette', firstName: 'Anette', lastName: 'Black'};
const unauthenticated = new ApiError({status: 401, type: ProblemType.unauthenticated, title: ''});
const serverError = new ApiError({status: 500, type: ProblemType.internalError, title: ''});

async function thrown(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  return undefined;
}

beforeEach(() => jest.clearAllMocks());

describe('redirectIfLoggedIn', () => {
  it('sends a logged-in user to the list', async () => {
    jest.mocked(customFetch).mockResolvedValue(user as never);

    const error = await thrown(redirectIfLoggedIn(createTestQueryClient()));

    expect(isRedirect(error)).toBe(true);
    expect(error).toMatchObject({options: {to: '/'}});
  });

  it('lets a guest stay', async () => {
    jest.mocked(customFetch).mockRejectedValue(unauthenticated);

    await expect(redirectIfLoggedIn(createTestQueryClient())).resolves.toBeUndefined();
  });

  it('rethrows other failures', async () => {
    jest.mocked(customFetch).mockRejectedValue(serverError);

    await expect(redirectIfLoggedIn(createTestQueryClient())).rejects.toBe(serverError);
  });
});

describe('requireSession', () => {
  it('lets a logged-in user in', async () => {
    jest.mocked(customFetch).mockResolvedValue(user as never);

    await expect(requireSession(createTestQueryClient(), '/todos/new')).resolves.toBeUndefined();
  });

  it('sends a guest to login and back afterwards', async () => {
    jest.mocked(customFetch).mockRejectedValue(unauthenticated);

    const error = await thrown(requireSession(createTestQueryClient(), '/todos/new'));

    expect(isRedirect(error)).toBe(true);
    expect(error).toMatchObject({options: {to: '/login', search: {redirect: '/todos/new'}}});
  });

  it('rethrows other failures', async () => {
    jest.mocked(customFetch).mockRejectedValue(serverError);

    await expect(requireSession(createTestQueryClient(), '/')).rejects.toBe(serverError);
  });
});
