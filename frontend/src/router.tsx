import {useQueryErrorResetBoundary, type QueryClient} from '@tanstack/react-query';
import {createRouter, useRouter, type ErrorComponentProps} from '@tanstack/react-router';
import {PendingState} from '@/components/PendingState';
import {QueryErrorState} from '@/components/QueryErrorState';
import {routeTree} from './routeTree.gen';

export type RouterContext = {
  queryClient: QueryClient;
};

/** Default route error state: message + "Try again" that re-runs the loaders (ADR 0012). */
function RouteErrorComponent({error}: ErrorComponentProps) {
  const router = useRouter();
  const queryErrorResetBoundary = useQueryErrorResetBoundary();

  return (
    <QueryErrorState
      error={error}
      onRetry={() => {
        queryErrorResetBoundary.reset();
        void router.invalidate();
      }}
    />
  );
}

export function createAppRouter(queryClient: QueryClient) {
  return createRouter({
    routeTree,
    context: {queryClient},
    // Hover/focus on a link preloads its data; Query owns freshness (ADR 0012).
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    // A fast response never shows a spinner, a slow one does not flicker.
    defaultPendingMs: 300,
    defaultPendingMinMs: 300,
    defaultPendingComponent: PendingState,
    defaultErrorComponent: RouteErrorComponent,
    scrollRestoration: true,
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}

export type AppRouter = ReturnType<typeof createAppRouter>;
