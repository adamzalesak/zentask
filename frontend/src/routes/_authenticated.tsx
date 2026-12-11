import {useSuspenseQuery} from '@tanstack/react-query';
import {Outlet, createFileRoute, redirect} from '@tanstack/react-router';
import {ProblemType, isApiError} from '@/api/api-error';
import {meQueryOptions} from '@/lib/me-query';
import {Topbar} from './_authenticated/-components/Topbar';

/** Pathless layout of every logged-in screen: the auth guard and the top bar. */
export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({context, location}) => {
    try {
      await context.queryClient.query({...meQueryOptions(), staleTime: 'static'});
    } catch (error) {
      if (isApiError(error) && error.type === ProblemType.unauthenticated) {
        throw redirect({to: '/login', search: {redirect: location.href}});
      }
      throw error;
    }
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const {data: user} = useSuspenseQuery(meQueryOptions());

  return (
    <div className="page-container">
      <Topbar user={user} />
      <main>
        <Outlet />
      </main>
    </div>
  );
}
