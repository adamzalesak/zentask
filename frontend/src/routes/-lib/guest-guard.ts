import type {QueryClient} from '@tanstack/react-query';
import {redirect} from '@tanstack/react-router';
import {ProblemType, isApiError} from '@/api/api-error';
import {meQueryOptions} from '@/lib/me-query';

/** Guest-only routes: a logged-in user goes to the list; 401 means "stay here". */
export async function redirectIfLoggedIn(queryClient: QueryClient): Promise<void> {
  try {
    await queryClient.query({...meQueryOptions(), staleTime: 'static'});
  } catch (error) {
    if (isApiError(error) && error.type === ProblemType.unauthenticated) {
      return;
    }
    throw error;
  }
  throw redirect({to: '/'});
}
