import {MutationCache, QueryCache, QueryClient} from '@tanstack/react-query';
import {ProblemType, isApiError, type ApiError} from '@/api/api-error';

/** One retry, and only for failures that may be transient: network or 5xx (ADR 0012). */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  return failureCount < 1 && isApiError(error) && (error.status === 0 || error.status >= 500);
}

function isSessionExpired(error: unknown): boolean {
  return isApiError(error) && error.status === 401 && error.type === ProblemType.unauthenticated;
}

type QueryClientOptions = {
  /** Called when any request finds the session gone (401 unauthenticated). */
  onUnauthorized?: () => void;
};

export function createQueryClient({onUnauthorized}: QueryClientOptions = {}): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (isSessionExpired(error) && !query.meta?.skipUnauthorizedRedirect) {
          onUnauthorized?.();
        }
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (isSessionExpired(error) && !mutation.meta?.skipUnauthorizedRedirect) {
          onUnauthorized?.();
        }
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: true,
        retry: shouldRetry,
      },
      // Offline, a paused mutation would keep its optimistic change on screen with nothing
      // saved. Send it anyway: it fails at once, rolls back and shows a toast (ADR 0012).
      mutations: {
        networkMode: 'always',
      },
    },
  });
}

declare module '@tanstack/react-query' {
  interface Register {
    // Every request goes through the mutator, which only ever throws ApiError.
    defaultError: ApiError;
    queryMeta: {skipUnauthorizedRedirect?: boolean};
    mutationMeta: {skipUnauthorizedRedirect?: boolean};
  }
}
