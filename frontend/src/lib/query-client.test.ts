import {ApiError} from '@/api/api-error';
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
