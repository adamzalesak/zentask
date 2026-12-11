import {HeadContent, Navigate, Outlet, createRootRouteWithContext} from '@tanstack/react-router';
import i18n from '@/i18n/i18n';
import {pageTitle} from '@/lib/page-title';
import type {RouterContext} from '@/router';

export const Route = createRootRouteWithContext<RouterContext>()({
  // Document head per route (TanStack Router `head`); child routes override the title.
  head: () => ({
    meta: [{title: pageTitle()}, {name: 'description', content: i18n.t('app.description')}],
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
