/** @jest-environment node */
import {ApiError} from './api-error';
import {ensureCsrfToken, refreshCsrfToken, resetCsrfToken} from './csrf';

const fetchMock = jest.fn<Promise<Response>, [RequestInfo | URL, RequestInit?]>();

function token(value: string) {
  return new Response(JSON.stringify({token: value}), {
    status: 200,
    headers: {'Content-Type': 'application/json'},
  });
}

beforeEach(() => {
  resetCsrfToken();
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

test('fetches once and memoises the token', async () => {
  fetchMock.mockResolvedValue(token('a'));

  await expect(ensureCsrfToken()).resolves.toBe('a');
  await expect(ensureCsrfToken()).resolves.toBe('a');

  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/auth/csrf',
    expect.objectContaining({credentials: 'same-origin'})
  );
});

test('concurrent callers share the in-flight request', async () => {
  fetchMock.mockResolvedValue(token('a'));

  const results = await Promise.all([ensureCsrfToken(), ensureCsrfToken(), ensureCsrfToken()]);

  expect(results).toEqual(['a', 'a', 'a']);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('refresh fetches a new token', async () => {
  fetchMock.mockResolvedValueOnce(token('a')).mockResolvedValueOnce(token('b'));

  await ensureCsrfToken();
  await expect(refreshCsrfToken()).resolves.toBe('b');
  await expect(ensureCsrfToken()).resolves.toBe('b');
});

test('reset forgets the token', async () => {
  fetchMock.mockResolvedValueOnce(token('a')).mockResolvedValueOnce(token('b'));

  await ensureCsrfToken();
  resetCsrfToken();

  await expect(ensureCsrfToken()).resolves.toBe('b');
});

test('a failed fetch rejects with ApiError and is not cached', async () => {
  fetchMock.mockRejectedValueOnce(new TypeError('offline')).mockResolvedValueOnce(token('a'));

  await expect(ensureCsrfToken()).rejects.toBeInstanceOf(ApiError);
  await expect(ensureCsrfToken()).resolves.toBe('a');
});
