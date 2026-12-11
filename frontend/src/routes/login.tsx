import {useMutation} from '@tanstack/react-query';
import {Link, createFileRoute} from '@tanstack/react-router';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {login} from '@/api/generated/zentask';
import {AuthForm, type AuthValues} from './-components/AuthForm';
import {AuthLayout} from './-components/AuthLayout';
import {redirectIfLoggedIn} from './-lib/guest-guard';
import {useAuthSuccess} from './-lib/use-auth-success';

type LoginSearch = {redirect?: string};

export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): LoginSearch =>
    typeof search.redirect === 'string' ? {redirect: search.redirect} : {},
  beforeLoad: ({context}) => redirectIfLoggedIn(context.queryClient),
  component: LoginPage,
});

function LoginPage() {
  const {t} = useTranslation();
  const search = Route.useSearch();
  const onSuccess = useAuthSuccess();
  const mutation = useMutation({
    mutationFn: ({username, password}: AuthValues) => login({username, password}),
    onSuccess: (user) => onSuccess(user, search.redirect),
  });

  return (
    <AuthLayout
      footer={
        <>
          {t('auth.login.switch')}{' '}
          <Link to="/register" className="font-alt text-fill-brand hover:underline">
            {t('auth.login.switchLink')}
          </Link>
        </>
      }
    >
      <Helmet>
        <title>{t('auth.login.pageTitle')}</title>
      </Helmet>
      <AuthForm
        mode="login"
        onSubmit={(values) => mutation.mutate(values)}
        pending={mutation.isPending || mutation.isSuccess}
        error={mutation.error}
      />
    </AuthLayout>
  );
}
