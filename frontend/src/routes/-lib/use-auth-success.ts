import {useQueryClient} from '@tanstack/react-query';
import {useRouter} from '@tanstack/react-router';
import {refreshCsrfToken} from '@/api/csrf';
import {resetSession} from '@/lib/session';
import {getGetMeQueryKey, type UserView} from '@/api/generated/zentask';
import {safeRedirect} from './safe-redirect';

/**
 * After login/register: a new session began. Nothing cached for a previous user may
 * survive, so reset first; then fetch the new CSRF token (ADR 0004), seed `me` and go to
 * the requested in-app page.
 */
export function useAuthSuccess() {
  const queryClient = useQueryClient();
  // The generic router on purpose: the target is the ?redirect= URL (any in-app href),
  // which a route's typed navigate cannot express.
  const router = useRouter();

  return async (user: UserView, redirectTo?: unknown) => {
    resetSession(queryClient);
    await refreshCsrfToken();
    queryClient.setQueryData(getGetMeQueryKey(), user);
    await router.navigate({href: safeRedirect(redirectTo), replace: true});
  };
}
