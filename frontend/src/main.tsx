import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {HelmetProvider} from 'react-helmet-async';
import {QueryClientProvider} from '@tanstack/react-query';
import {RouterProvider} from '@tanstack/react-router';
import {Toaster} from '@/components/ui/sonner';
import {createQueryClient} from '@/lib/query-client';
import {resetSession} from '@/lib/session';
import {createAppRouter} from '@/router';
import './i18n/i18n';
import './styles/theme.css';

const queryClient = createQueryClient({
  // Session expired (any 401 unauthenticated): drop all cached data and go to login,
  // coming back to the current page afterwards.
  onUnauthorized: () => {
    const {pathname, href} = router.state.location;
    if (pathname === '/login') {
      return;
    }
    resetSession(queryClient);
    void router.navigate({to: '/login', search: {redirect: href}, replace: true});
  },
});
const router = createAppRouter(queryClient);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <Toaster />
      </QueryClientProvider>
    </HelmetProvider>
  </StrictMode>
);
