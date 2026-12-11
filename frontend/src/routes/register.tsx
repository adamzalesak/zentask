import {useMutation} from '@tanstack/react-query';
import {Link, createFileRoute} from '@tanstack/react-router';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {register} from '@/api/generated/zentask';
import {AuthForm, type AuthValues} from './-components/AuthForm';
import {AuthLayout} from './-components/AuthLayout';
import {redirectIfLoggedIn} from './-lib/guest-guard';
import {useAuthSuccess} from './-lib/use-auth-success';

export const Route = createFileRoute('/register')({
  beforeLoad: ({context}) => redirectIfLoggedIn(context.queryClient),
  component: RegisterPage,
});

function RegisterPage() {
  const {t} = useTranslation();
  const onSuccess = useAuthSuccess();
  const mutation = useMutation({
    mutationFn: (values: AuthValues) => register(values),
    onSuccess: (user) => onSuccess(user),
  });

  return (
    <AuthLayout
      footer={
        <>
          {t('auth.register.switch')}{' '}
          <Link to="/login" className="font-alt text-fill-brand hover:underline">
            {t('auth.register.switchLink')}
          </Link>
        </>
      }
    >
      <Helmet>
        <title>{t('auth.register.pageTitle')}</title>
      </Helmet>
      <AuthForm
        mode="register"
        onSubmit={(values) => mutation.mutate(values)}
        pending={mutation.isPending || mutation.isSuccess}
        error={mutation.error}
      />
    </AuthLayout>
  );
}
