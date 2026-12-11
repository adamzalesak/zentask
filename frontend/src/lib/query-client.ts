import {QueryClient} from '@tanstack/react-query';
import {isApiError} from '@/api/api-error';

/** One retry, and only for failures that may be transient: network or 5xx (ADR 0012). */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  return failureCount < 1 && isApiError(error) && (error.status === 0 || error.status >= 500);
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: true,
        retry: shouldRetry,
      },
    },
  });
}

declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: {skipUnauthorizedRedirect?: boolean};
    mutationMeta: {skipUnauthorizedRedirect?: boolean};
  }
}
