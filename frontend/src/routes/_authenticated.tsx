import {useSuspenseQuery} from '@tanstack/react-query';
import {Outlet, createFileRoute} from '@tanstack/react-router';
import {meQueryOptions} from '@/lib/me-query';
import {requireSession} from './-lib/session-guards';
import {Topbar} from './_authenticated/-components/Topbar';

/** Pathless layout of every logged-in screen: the auth guard and the top bar. */
export const Route = createFileRoute('/_authenticated')({
  beforeLoad: ({context, location}) => requireSession(context.queryClient, location.href),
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
