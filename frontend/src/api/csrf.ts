import type {CsrfTokenView} from './generated/zentask';
import {isAbortError, networkError, responseToApiError} from './api-error';

/*
 * The CSRF token lives in module memory only (never in storage, ADR 0004). Fetched
 * lazily before the first unsafe request; concurrent callers share one request.
 * Uses raw fetch on purpose: the generated client imports the mutator (http.ts), which
 * imports this module — calling the generated client here would be an import cycle.
 */

let token: string | null = null;
let inFlight: Promise<string> | null = null;
let generation = 0;

async function fetchToken(forGeneration: number): Promise<string> {
  let response: Response;
  try {
    response = await fetch('/api/auth/csrf', {
      credentials: 'same-origin',
      headers: {Accept: 'application/json'},
    });
  } catch (error) {
    throw isAbortError(error) ? error : networkError(error);
  }
  if (!response.ok) {
    throw await responseToApiError(response);
  }
  const body = (await response.json()) as CsrfTokenView;
  if (forGeneration === generation) {
    token = body.token;
  }
  return body.token;
}

export function ensureCsrfToken(): Promise<string> {
  if (token !== null) {
    return Promise.resolve(token);
  }
  if (inFlight === null) {
    const current = generation;
    inFlight = fetchToken(current).finally(() => {
      if (current === generation) {
        inFlight = null;
      }
    });
  }
  return inFlight;
}

/** Forgets the token (e.g. after logout). The next unsafe request fetches a new one. */
export function resetCsrfToken(): void {
  generation += 1;
  token = null;
  inFlight = null;
}

/** Fetches a new token — after login/register/logout or a `csrf-token-invalid` 403. */
export function refreshCsrfToken(): Promise<string> {
  resetCsrfToken();
  return ensureCsrfToken();
}
