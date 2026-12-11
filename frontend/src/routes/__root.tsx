import {HeadContent, Navigate, Outlet, createRootRouteWithContext} from '@tanstack/react-router';
import {pageTitle} from '@/lib/page-title';
import type {RouterContext} from '@/router';

export const Route = createRootRouteWithContext<RouterContext>()({
  // Document head per route (TanStack Router `head`); child routes override the title.
  head: () => ({
    // The description is static in index.html; React would hoist a second copy.
    meta: [{title: pageTitle()}],
  }),
  component: RootLayout,
  // Unknown URLs go home (the guards then decide between the list and login).
  notFoundComponent: () => <Navigate to="/" replace />,
});

function RootLayout() {
  return (
    <>
      <HeadContent />
      <Outlet />
    </>
  );
}
