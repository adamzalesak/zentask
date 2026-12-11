/** @jest-environment node */
import {ApiError, ProblemType} from './api-error';
import {resetCsrfToken} from './csrf';
import {customFetch} from './http';

const fetchMock = jest.fn<Promise<Response>, [RequestInfo | URL, RequestInit?]>();

function json(body: unknown, status = 200, contentType = 'application/json') {
  return new Response(JSON.stringify(body), {status, headers: {'Content-Type': contentType}});
}

function problem(status: number, slug: string, extra: Record<string, unknown> = {}) {
  return json(
    {type: `/problems/${slug}`, title: slug, status, ...extra},
    status,
    'application/problem+json'
  );
}

function csrfTokenResponse(token: string) {
  return json({token});
}

function url(call: number) {
  return String(fetchMock.mock.calls[call][0]);
}

function header(call: number, name: string) {
  return new Headers(fetchMock.mock.calls[call][1]?.headers).get(name);
}

beforeEach(() => {
  resetCsrfToken();
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

test('adds X-CSRF-Token to POST/PUT/DELETE, not to GET', async () => {
  fetchMock.mockImplementation(async (input) =>
    String(input) === '/api/auth/csrf' ? csrfTokenResponse('tok') : json({ok: true})
  );

  await customFetch('/api/x', {method: 'GET'});
  await customFetch('/api/x', {method: 'POST', body: '{}'});
  await customFetch('/api/x', {method: 'PUT', body: '{}'});
  await customFetch('/api/x', {method: 'DELETE'});

  const calls = fetchMock.mock.calls.map((_, i) => [url(i), header(i, 'X-CSRF-Token')]);
  expect(calls).toEqual([
    ['/api/x', null],
    ['/api/auth/csrf', null],
    ['/api/x', 'tok'],
    ['/api/x', 'tok'],
    ['/api/x', 'tok'],
  ]);
});

test('fetches the token first when none is cached', async () => {
  fetchMock
    .mockResolvedValueOnce(csrfTokenResponse('first'))
    .mockResolvedValueOnce(json({ok: true}));

  await customFetch('/api/x', {method: 'POST'});

  expect(url(0)).toBe('/api/auth/csrf');
  expect(url(1)).toBe('/api/x');
  expect(header(1, 'X-CSRF-Token')).toBe('first');
});

test('two parallel first unsafe requests trigger exactly one /api/auth/csrf fetch', async () => {
  fetchMock.mockImplementation(async (input) =>
    String(input) === '/api/auth/csrf' ? csrfTokenResponse('tok') : json({ok: true})
  );

  await Promise.all([
    customFetch('/api/a', {method: 'POST'}),
    customFetch('/api/b', {method: 'POST'}),
  ]);

  const csrfCalls = fetchMock.mock.calls.filter(([input]) => String(input) === '/api/auth/csrf');
  expect(csrfCalls).toHaveLength(1);
});

test('on 403 /problems/csrf-token-invalid refreshes the token and retries exactly once', async () => {
  fetchMock
    .mockResolvedValueOnce(csrfTokenResponse('stale'))
    .mockResolvedValueOnce(problem(403, 'csrf-token-invalid'))
    .mockResolvedValueOnce(csrfTokenResponse('fresh'))
    .mockResolvedValueOnce(json({done: true}));

  await expect(customFetch('/api/x', {method: 'POST'})).resolves.toEqual({done: true});

  expect(fetchMock).toHaveBeenCalledTimes(4);
  expect(header(1, 'X-CSRF-Token')).toBe('stale');
  expect(url(2)).toBe('/api/auth/csrf');
  expect(header(3, 'X-CSRF-Token')).toBe('fresh');
});

test('second csrf failure is thrown as ApiError(403)', async () => {
  fetchMock
    .mockResolvedValueOnce(csrfTokenResponse('stale'))
    .mockResolvedValueOnce(problem(403, 'csrf-token-invalid'))
    .mockResolvedValueOnce(csrfTokenResponse('fresh'))
    .mockResolvedValueOnce(problem(403, 'csrf-token-invalid'));

  const error = await customFetch('/api/x', {method: 'POST'}).catch((e: unknown) => e);

  expect(error).toBeInstanceOf(ApiError);
  expect((error as ApiError).status).toBe(403);
  expect((error as ApiError).type).toBe(ProblemType.csrfTokenInvalid);
  expect(fetchMock).toHaveBeenCalledTimes(4);
});

test('problem JSON becomes ApiError with status, type, title, violations', async () => {
  fetchMock.mockResolvedValueOnce(
    problem(422, 'validation-failed', {
      title: 'Validation failed',
      detail: 'Check the fields',
      violations: [{field: 'title', message: 'Too long'}],
    })
  );

  const error = (await customFetch('/api/x').catch((e: unknown) => e)) as ApiError;

  expect(error).toBeInstanceOf(ApiError);
  expect(error.status).toBe(422);
  expect(error.type).toBe(ProblemType.validationFailed);
  expect(error.title).toBe('Validation failed');
  expect(error.detail).toBe('Check the fields');
  expect(error.violations).toEqual([{field: 'title', message: 'Too long'}]);
});

test('non-JSON error body becomes ApiError with that status and type "about:blank"', async () => {
  fetchMock.mockResolvedValueOnce(
    new Response('<html>Bad gateway</html>', {status: 502, headers: {'Content-Type': 'text/html'}})
  );

  const error = (await customFetch('/api/x').catch((e: unknown) => e)) as ApiError;

  expect(error).toBeInstanceOf(ApiError);
  expect(error.status).toBe(502);
  expect(error.type).toBe('about:blank');
  expect(error.violations).toEqual([]);
});

test('network failure becomes ApiError with status 0', async () => {
  fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

  const error = (await customFetch('/api/x').catch((e: unknown) => e)) as ApiError;

  expect(error).toBeInstanceOf(ApiError);
  expect(error.status).toBe(0);
  expect(error.type).toBe(ProblemType.network);
});

test('an aborted request rethrows the abort error untouched', async () => {
  const abort = new DOMException('Aborted', 'AbortError');
  fetchMock.mockRejectedValueOnce(abort);

  await expect(customFetch('/api/x')).rejects.toBe(abort);
});

test('204 resolves to undefined', async () => {
  fetchMock
    .mockResolvedValueOnce(csrfTokenResponse('tok'))
    .mockResolvedValueOnce(new Response(null, {status: 204}));

  await expect(customFetch('/api/x', {method: 'DELETE'})).resolves.toBeUndefined();
});
