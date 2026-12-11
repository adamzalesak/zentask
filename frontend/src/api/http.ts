import {
  ProblemType,
  isAbortError,
  networkError,
  responseToApiError,
  type ApiError,
} from './api-error';
import {ensureCsrfToken, refreshCsrfToken} from './csrf';

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

async function send(url: string, init: RequestInit, unsafe: boolean): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (unsafe) {
    headers.set('X-CSRF-Token', await ensureCsrfToken());
  }

  try {
    return await fetch(url, {...init, headers, credentials: 'same-origin'});
  } catch (error) {
    throw isAbortError(error) ? error : networkError(error);
  }
}

async function readBody<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }
  const text = await response.text();
  return (text === '' ? undefined : JSON.parse(text)) as T;
}

/**
 * The orval mutator (ADR 0006): every generated API call goes through here.
 * Same-origin fetch, CSRF header on unsafe methods (one refresh + retry on a stale
 * token), JSON in/out, any failure → ApiError (ADR 0013).
 */
export async function customFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase();
  const unsafe = UNSAFE_METHODS.has(method);

  let response = await send(url, {...init, method}, unsafe);
  if (!response.ok) {
    let error = await responseToApiError(response);
    if (unsafe && error.status === 403 && error.type === ProblemType.csrfTokenInvalid) {
      await refreshCsrfToken();
      response = await send(url, {...init, method}, unsafe);
      if (!response.ok) {
        error = await responseToApiError(response);
        throw error;
      }
    } else {
      throw error;
    }
  }

  return readBody<T>(response);
}

/**
 * Tells orval what the mutator throws: every generated hook and query option is typed with
 * `ApiError` instead of the raw `Problem` document (ADR 0006, 0013).
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export type ErrorType<_Problem> = ApiError;
