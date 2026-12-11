import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  useLocation,
} from '@tanstack/react-router';
import {render} from '@testing-library/react';
import type {ReactNode} from 'react';

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {queries: {retry: false, staleTime: Infinity}, mutations: {retry: false}},
  });
}

/** Shows where the app navigated to, for assertions: "route:/login". */
function CurrentLocation() {
  const location = useLocation();
  return <div>route:{location.href}</div>;
}

/**
 * Renders `ui` at `/` inside a real TanStack router (memory history) and a
 * QueryClientProvider. Any other URL renders "route:<href>".
 */
export async function renderWithRouter(
  ui: ReactNode,
  {queryClient = createTestQueryClient()}: {queryClient?: QueryClient} = {}
) {
  const rootRoute = createRootRoute({component: Outlet});
  const routeTree = rootRoute.addChildren([
    createRoute({getParentRoute: () => rootRoute, path: '/', component: () => <>{ui}</>}),
    createRoute({getParentRoute: () => rootRoute, path: '$', component: CurrentLocation}),
  ]);
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({initialEntries: ['/']}),
    defaultPendingMs: 0,
  });

  const result = render(
    <QueryClientProvider client={queryClient}>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- test router, not the app's */}
      <RouterProvider router={router as any} />
    </QueryClientProvider>
  );
  return {...result, router, queryClient};
}
