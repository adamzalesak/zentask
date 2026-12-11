import {revalidateLogic, useForm} from '@tanstack/react-form';
import {useRef, type FormEvent} from 'react';
import {useTranslation} from 'react-i18next';
import {z} from 'zod';
import {FormField} from '@/components/FormField';
import {PasswordInput} from '@/components/PasswordInput';
import {Alert} from '@/components/ui/alert';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {firstError, focusFirstInvalid, useSubmitErrors} from '@/lib/form-errors';
import {loginFormSchema, registerFormSchema} from '@/lib/form-schemas';

export type LoginValues = {username: string; password: string};
export type RegisterValues = LoginValues & {firstName: string; lastName: string};

type AuthFormProps =
  | {mode: 'login'; onSubmit: (values: LoginValues) => Promise<void>}
  | {mode: 'register'; onSubmit: (values: RegisterValues) => Promise<void>};

type Field = keyof RegisterValues;

const FIELDS: Record<AuthFormProps['mode'], Field[]> = {
  login: ['username', 'password'],
  register: ['firstName', 'lastName', 'username', 'password'],
};

const EMPTY: RegisterValues = {firstName: '', lastName: '', username: '', password: ''};

/** The form always holds all four values; log in ignores the names it does not show. */
const SCHEMAS = {
  login: loginFormSchema.extend({firstName: z.string(), lastName: z.string()}),
  register: registerFormSchema,
};

const AUTOCOMPLETE: Record<Exclude<Field, 'password'>, string> = {
  firstName: 'given-name',
  lastName: 'family-name',
  username: 'username',
};

/**
 * Log in / register form (prototype `creds()`); register adds first and last name.
 * Validation comes from the schemas generated from the API contract (ADR 0017).
 */
export function AuthForm(props: AuthFormProps) {
  const {mode} = props;
  const {t} = useTranslation();
  const submitErrors = useSubmitErrors(FIELDS[mode]);
  const formRef = useRef<HTMLFormElement>(null);
  const form = useForm({
    defaultValues: EMPTY,
    // Validate on submit, then on every change, so a message disappears only when fixed.
    validationLogic: revalidateLogic(),
    onSubmitInvalid: () => focusFirstInvalid(formRef.current),
    validators: {onDynamic: SCHEMAS[mode]},
    onSubmit: async ({value}) => {
      try {
        if (props.mode === 'register') {
          await props.onSubmit(value);
        } else {
          await props.onSubmit({username: value.username, password: value.password});
        }
      } catch (error) {
        submitErrors.capture(error);
      }
    },
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (form.state.isSubmitting) {
      return;
    }
    submitErrors.reset();
    void form.handleSubmit();
  }

  return (
    <>
      <h1 className="text-h3 font-h1 [overflow-wrap:anywhere]">{t(`auth.${mode}.title`)}</h1>
      <p className="mt-2 mb-6 text-small text-text-secondary">{t(`auth.${mode}.intro`)}</p>
      <form ref={formRef} noValidate onSubmit={handleSubmit}>
        {submitErrors.form && <Alert className="mb-4">{submitErrors.form}</Alert>}
        {FIELDS[mode].map((name) => (
          <form.Field key={name} name={name}>
            {(field) => {
              const common = {
                name,
                value: field.state.value,
                onChange: (e: {target: {value: string}}) => {
                  field.handleChange(e.target.value);
                  submitErrors.clearField(name);
                },
              };
              return (
                <FormField
                  label={t(`auth.${name}`)}
                  htmlFor={`${mode}-${name}`}
                  required
                  error={firstError(field.state.meta.errors) ?? submitErrors.field(name)}
                >
                  {name === 'password' ? (
                    <PasswordInput
                      {...common}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    />
                  ) : (
                    <Input {...common} autoComplete={AUTOCOMPLETE[name]} />
                  )}
                </FormField>
              );
            }}
          </form.Field>
        ))}
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" className="mt-2 w-full" disabled={isSubmitting}>
              {t(`auth.${mode}.submit`)} &rarr;
            </Button>
          )}
        </form.Subscribe>
      </form>
    </>
  );
}
