import type {QueryClient} from '@tanstack/react-query';
import type {AppRouter} from '@/router';
import {toast} from 'sonner';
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
  // Toasts are about the previous user's todos (an Undo among them).
  toast.dismiss();
}

/**
 * Any request found the session gone (401 unauthenticated): end it on the client and go to
 * login, coming back to the current page afterwards. On /login itself a 401 is expected.
 */
export function handleSessionExpired(queryClient: QueryClient, router: AppRouter): void {
  const {pathname, href} = router.state.location;
  if (pathname === '/login') {
    return;
  }
  resetSession(queryClient);
  void router.navigate({to: '/login', search: {redirect: href}, replace: true});
}
