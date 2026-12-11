import {Link, createFileRoute} from '@tanstack/react-router';
import {useTranslation} from 'react-i18next';
import {useRegister} from '@/api/generated/zentask';
import {AuthForm} from './-components/AuthForm';
import {AuthLayout} from './-components/AuthLayout';
import {redirectIfLoggedIn} from './-lib/guest-guard';
import {useAuthSuccess} from './-lib/use-auth-success';
import i18n from '@/i18n/i18n';
import {pageTitle} from '@/lib/page-title';

export const Route = createFileRoute('/register')({
  head: () => ({meta: [{title: pageTitle(i18n.t('auth.register.pageTitle'))}]}),
  beforeLoad: ({context}) => redirectIfLoggedIn(context.queryClient),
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
      <AuthForm
        mode="register"
        onSubmit={async (values) => {
          await mutation.mutateAsync({data: values});
        }}
      />
    </AuthLayout>
  );
}
