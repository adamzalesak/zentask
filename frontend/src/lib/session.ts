import type {QueryClient} from '@tanstack/react-query';
import {resetCsrfToken} from '@/api/csrf';

let epoch = 0;

/** Increases on every session reset; a late callback from an older epoch must not write. */
export function sessionEpoch(): number {
  return epoch;
}

/**
 * The one way to end a session on the client (logout, an expired session, before a new
 * login): no cached response of the previous user may survive, and requests still in
 * flight must not write their snapshots back afterwards (they check the epoch).
 */
export function resetSession(queryClient: QueryClient): void {
  epoch += 1;
  queryClient.clear();
  resetCsrfToken();
}
