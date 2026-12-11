import {revalidateLogic, useForm} from '@tanstack/react-form';
import {useRef} from 'react';
import {useTranslation} from 'react-i18next';
import type {LoginInput} from '@/api/generated/zentask';
import {FormField} from '@/components/FormField';
import {Alert} from '@/components/ui/alert';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {firstError, focusFirstInvalid, submitForm, useSubmitErrors} from '@/lib/form-errors';
import {loginFormSchema} from '@/lib/form-schemas';
import {PasswordInput} from './PasswordInput';

const FIELDS = ['username', 'password'] as const;

/** Log in (prototype `creds('login')`); validation from the API contract (ADR 0017). */
export function LoginForm({onSubmit}: {onSubmit: (values: LoginInput) => Promise<void>}) {
  const {t} = useTranslation();
  const submitErrors = useSubmitErrors(FIELDS);
  const formRef = useRef<HTMLFormElement>(null);
  const form = useForm({
    defaultValues: {username: '', password: ''} satisfies LoginInput,
    // Validate on submit, then on every change, so a message disappears only when fixed.
    validationLogic: revalidateLogic(),
    onSubmitInvalid: () => focusFirstInvalid(formRef.current),
    validators: {onDynamic: loginFormSchema},
    onSubmit: async ({value}) => {
      try {
        await onSubmit(value);
      } catch (error) {
        submitErrors.capture(error);
        // Server errors too: move focus to the first field that has one (or stay).
        focusFirstInvalid(formRef.current);
      }
    },
  });

  return (
    <>
      <h1 className="text-h3 font-h1 [overflow-wrap:anywhere]">{t('auth.login.title')}</h1>
      <p className="mt-2 mb-6 text-small text-text-secondary">{t('auth.login.intro')}</p>
      <form ref={formRef} noValidate onSubmit={(e) => submitForm(e, form, submitErrors)}>
        {submitErrors.form && <Alert className="mb-4">{submitErrors.form}</Alert>}
        <form.Field name="username">
          {(field) => (
            <FormField
              label={t('auth.username')}
              htmlFor="login-username"
              required
              error={firstError(field.state.meta.errors) ?? submitErrors.field(field.name)}
            >
              <Input
                name={field.name}
                autoComplete="username"
                value={field.state.value}
                onChange={(e) => {
                  field.handleChange(e.target.value);
                  submitErrors.clearField(field.name);
                }}
              />
            </FormField>
          )}
        </form.Field>
        <form.Field name="password">
          {(field) => (
            <FormField
              label={t('auth.password')}
              htmlFor="login-password"
              required
              error={firstError(field.state.meta.errors) ?? submitErrors.field(field.name)}
            >
              <PasswordInput
                name={field.name}
                autoComplete="current-password"
                value={field.state.value}
                onChange={(e) => {
                  field.handleChange(e.target.value);
                  submitErrors.clearField(field.name);
                }}
              />
            </FormField>
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" className="mt-2 w-full" disabled={isSubmitting}>
              {t('auth.login.submit')} <span aria-hidden="true">&rarr;</span>
            </Button>
          )}
        </form.Subscribe>
      </form>
    </>
  );
}
