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
  // The app's pathless layout id, so components typed against it (getRouteApi) resolve.
  const layoutRoute = createRoute({getParentRoute: () => rootRoute, id: '_authenticated'});
  const routeTree = rootRoute.addChildren([
    layoutRoute.addChildren([
      createRoute({getParentRoute: () => layoutRoute, path: '/', component: () => <>{ui}</>}),
    ]),
    createRoute({getParentRoute: () => rootRoute, path: '$', component: CurrentLocation}),
  ]);
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({initialEntries: ['/']}),
    defaultPendingMs: 0,
  });

  const result = render(
    <QueryClientProvider client={queryClient}>
      {/* A test router, not the app's registered one. */}
      <RouterProvider router={router as any} />
    </QueryClientProvider>
  );
  return {...result, router, queryClient};
}
