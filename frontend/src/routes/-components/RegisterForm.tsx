import {revalidateLogic, useForm} from '@tanstack/react-form';
import {useRef} from 'react';
import {useTranslation} from 'react-i18next';
import type {RegisterInput} from '@/api/generated/zentask';
import {FormField} from '@/components/FormField';
import {Alert} from '@/components/ui/alert';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {firstError, focusFirstInvalid, submitForm, useSubmitErrors} from '@/lib/form-errors';
import {registerFormSchema} from '@/lib/form-schemas';
import {PasswordInput} from './PasswordInput';

const FIELDS = ['firstName', 'lastName', 'username', 'password'] as const;

/** The plain text fields, in order, with their browser autocomplete hints. */
const TEXT_FIELDS = [
  ['firstName', 'given-name'],
  ['lastName', 'family-name'],
  ['username', 'username'],
] as const;

/**
 * Create an account (prototype `creds('register')` plus first and last name for the
 * greeting); validation from the API contract (ADR 0017).
 */
export function RegisterForm({onSubmit}: {onSubmit: (values: RegisterInput) => Promise<void>}) {
  const {t} = useTranslation();
  const submitErrors = useSubmitErrors(FIELDS);
  const formRef = useRef<HTMLFormElement>(null);
  const form = useForm({
    defaultValues: {
      firstName: '',
      lastName: '',
      username: '',
      password: '',
    } satisfies RegisterInput,
    // Validate on submit, then on every change, so a message disappears only when fixed.
    validationLogic: revalidateLogic(),
    onSubmitInvalid: () => focusFirstInvalid(formRef.current),
    validators: {onDynamic: registerFormSchema},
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
      <h1 className="text-h3 font-h1 [overflow-wrap:anywhere]">{t('auth.register.title')}</h1>
      <p className="mt-2 mb-6 text-small text-text-secondary">{t('auth.register.intro')}</p>
      <form ref={formRef} noValidate onSubmit={(e) => submitForm(e, form, submitErrors)}>
        {submitErrors.form && <Alert className="mb-4">{submitErrors.form}</Alert>}
        {TEXT_FIELDS.map(([name, autoComplete]) => (
          <form.Field key={name} name={name}>
            {(field) => (
              <FormField
                label={t(`auth.${name}`)}
                htmlFor={`register-${name}`}
                required
                error={firstError(field.state.meta.errors) ?? submitErrors.field(name)}
              >
                <Input
                  name={name}
                  autoComplete={autoComplete}
                  value={field.state.value}
                  onChange={(e) => {
                    field.handleChange(e.target.value);
                    submitErrors.clearField(name);
                  }}
                />
              </FormField>
            )}
          </form.Field>
        ))}
        <form.Field name="password">
          {(field) => (
            <FormField
              label={t('auth.password')}
              htmlFor="register-password"
              required
              error={firstError(field.state.meta.errors) ?? submitErrors.field(field.name)}
            >
              <PasswordInput
                name={field.name}
                autoComplete="new-password"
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
              {t('auth.register.submit')} <span aria-hidden="true">&rarr;</span>
            </Button>
          )}
        </form.Subscribe>
      </form>
    </>
  );
}
