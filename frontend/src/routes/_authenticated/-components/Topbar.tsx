import {useQueryClient} from '@tanstack/react-query';
import {getRouteApi} from '@tanstack/react-router';
import {useTranslation} from 'react-i18next';
import {toast} from 'sonner';
import {useLogout, type UserView} from '@/api/generated/zentask';
import {Logo} from '@/components/Logo';
import {Button} from '@/components/ui/button';
import {getErrorMessage} from '@/lib/get-error-message';
import {resetSession} from '@/lib/session';
import {initials} from '../-lib/initials';

/** Prototype `.top`: logo, avatar with initials, full name — plus "Log out". */
// Typed against the layout route it renders in (`from` is preset), like Route.useNavigate().
const layoutRoute = getRouteApi('/_authenticated');

export function Topbar({user}: {user: UserView}) {
  const {t} = useTranslation();
  const queryClient = useQueryClient();
  const navigate = layoutRoute.useNavigate();
  const logoutMutation = useLogout({
    mutation: {
      onSuccess: async () => {
        // The session is gone server-side: drop every cached response and the token.
        resetSession(queryClient);
        await navigate({to: '/login', replace: true});
      },
      onError: (error) => toast.error(getErrorMessage(error)),
    },
  });

  return (
    <header className="flex items-center justify-between gap-4 py-6">
      <Logo />
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex min-w-0 items-center gap-2 text-small font-alt">
          <span
            aria-hidden="true"
            className="grid size-6 shrink-0 place-items-center rounded-full bg-linear-to-br from-avatar-from to-avatar-to text-[11px] text-text-white"
          >
            {initials(user.firstName, user.lastName)}
          </span>
          <span className="truncate">
            {t('topbar.fullName', {firstName: user.firstName, lastName: user.lastName})}
          </span>
        </div>
        <Button
          variant="ghost"
          className="px-3 py-1.5"
          disabled={logoutMutation.isPending}
          onClick={() => logoutMutation.mutate()}
        >
          {t('topbar.logout')}
        </Button>
      </div>
    </header>
  );
}
