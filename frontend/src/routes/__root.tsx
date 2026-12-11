import {Navigate, Outlet, createRootRouteWithContext} from '@tanstack/react-router';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import type {RouterContext} from '@/router';

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  // Unknown URLs go home (the guards then decide between the list and login).
  notFoundComponent: () => <Navigate to="/" replace />,
});

function RootLayout() {
  const {i18n, t} = useTranslation();

  return (
    <>
      <Helmet
        titleTemplate={`%s - ${t('app.title')}`}
        defaultTitle={t('app.title')}
        htmlAttributes={{lang: i18n.language}}
      >
        <meta name="description" content={t('app.description')} />
      </Helmet>
      <Outlet />
    </>
  );
}
