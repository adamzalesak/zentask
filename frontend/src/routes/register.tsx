import {Link, createFileRoute} from '@tanstack/react-router';
import {useTranslation} from 'react-i18next';
import {useRegister} from '@/api/generated/zentask';
import {RegisterForm} from './-components/RegisterForm';
import {AuthLayout} from './-components/AuthLayout';
import {redirectIfLoggedIn} from './-lib/session-guards';
import {useAuthSuccess} from './-lib/use-auth-success';
import i18n from '@/i18n/i18n';
import {pageTitle} from '@/lib/page-title';

export const Route = createFileRoute('/register')({
  beforeLoad: ({context}) => redirectIfLoggedIn(context.queryClient),
  head: () => ({meta: [{title: pageTitle(i18n.t('auth.register.pageTitle'))}]}),
  component: RegisterPage,
});

function RegisterPage() {
  const {t} = useTranslation();
  const onSuccess = useAuthSuccess();
  const mutation = useRegister({
    mutation: {onSuccess: (user) => onSuccess(user)},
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
      <RegisterForm
        onSubmit={async (values) => {
          await mutation.mutateAsync({data: values});
        }}
      />
    </AuthLayout>
  );
}
