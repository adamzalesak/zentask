import {ApiError, ProblemType} from '@/api/api-error';
import {onlineManager} from '@tanstack/react-query';
import {createQueryClient, shouldRetry} from './query-client';

function apiError(status: number) {
  return new ApiError({status, type: 'about:blank', title: ''});
}

describe('shouldRetry', () => {
  it('retries a server error once', () => {
    expect(shouldRetry(0, apiError(500))).toBe(true);
    expect(shouldRetry(1, apiError(500))).toBe(false);
  });

  it('retries a network failure once', () => {
    expect(shouldRetry(0, apiError(0))).toBe(true);
    expect(shouldRetry(1, apiError(0))).toBe(false);
  });

  it('never retries client errors or unknown errors', () => {
    expect(shouldRetry(0, apiError(404))).toBe(false);
    expect(shouldRetry(0, apiError(401))).toBe(false);
    expect(shouldRetry(0, new Error('x'))).toBe(false);
  });
});

describe('createQueryClient', () => {
  it('uses the app defaults', () => {
    const options = createQueryClient().getDefaultOptions().queries;

    expect(options?.staleTime).toBe(30_000);
    expect(options?.refetchOnWindowFocus).toBe(true);
    expect(options?.retry).toBe(shouldRetry);
  });
});

describe('offline mutations (ADR 0012)', () => {
  afterEach(() => onlineManager.setOnline(true));

  it('fail immediately instead of pausing while the browser is offline', async () => {
    onlineManager.setOnline(false);
    const queryClient = createQueryClient();
    const networkError = new ApiError({status: 0, type: 'network', title: ''});
    const mutationFn = jest.fn().mockRejectedValue(networkError);

    const result = queryClient
      .getMutationCache()
      .build(queryClient, {mutationFn})
      .execute(undefined);

    await expect(result).rejects.toBe(networkError);
    expect(mutationFn).toHaveBeenCalledTimes(1);
  });
});

describe('onUnauthorized', () => {
  const unauthenticated = () =>
    new ApiError({status: 401, type: ProblemType.unauthenticated, title: ''});

  async function failQuery(
    error: unknown,
    meta?: {skipUnauthorizedRedirect?: boolean}
  ): Promise<jest.Mock> {
    const onUnauthorized = jest.fn();
    const client = createQueryClient({onUnauthorized});
    await client
      .fetchQuery({queryKey: ['x'], queryFn: () => Promise.reject(error), meta})
      .catch(() => undefined);
    return onUnauthorized;
  }

  it('is called once when a query fails with 401 unauthenticated', async () => {
    expect(await failQuery(unauthenticated())).toHaveBeenCalledTimes(1);
  });

  it('is not called for queries that handle 401 themselves', async () => {
    expect(
      await failQuery(unauthenticated(), {skipUnauthorizedRedirect: true})
    ).not.toHaveBeenCalled();
  });

  it('is not called for other errors', async () => {
    expect(
      await failQuery(new ApiError({status: 404, type: ProblemType.notFound, title: ''}))
    ).not.toHaveBeenCalled();
    expect(
      await failQuery(new ApiError({status: 401, type: ProblemType.invalidCredentials, title: ''}))
    ).not.toHaveBeenCalled();
  });

  it('is called when a mutation fails with 401 unauthenticated', async () => {
    const onUnauthorized = jest.fn();
    const client = createQueryClient({onUnauthorized});

    await client
      .getMutationCache()
      .build(client, {mutationFn: () => Promise.reject(unauthenticated())})
      .execute(undefined)
      .catch(() => undefined);

    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});
