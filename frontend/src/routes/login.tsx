import {Link, createFileRoute} from '@tanstack/react-router';
import {useTranslation} from 'react-i18next';
import {useLogin} from '@/api/generated/zentask';
import {AuthForm} from './-components/AuthForm';
import {AuthLayout} from './-components/AuthLayout';
import {redirectIfLoggedIn} from './-lib/guest-guard';
import {loginSearchSchema} from './-lib/login-search';
import {useAuthSuccess} from './-lib/use-auth-success';
import i18n from '@/i18n/i18n';
import {pageTitle} from '@/lib/page-title';

export const Route = createFileRoute('/login')({
  head: () => ({meta: [{title: pageTitle(i18n.t('auth.login.pageTitle'))}]}),
  validateSearch: loginSearchSchema,
  beforeLoad: ({context}) => redirectIfLoggedIn(context.queryClient),
  component: LoginPage,
});

function LoginPage() {
  const {t} = useTranslation();
  const search = Route.useSearch();
  const onSuccess = useAuthSuccess();
  const mutation = useLogin({
    mutation: {onSuccess: (user) => onSuccess(user, search.redirect)},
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
      <AuthForm
        mode="login"
        onSubmit={async (values) => {
          await mutation.mutateAsync({data: values});
        }}
      />
    </AuthLayout>
  );
}
