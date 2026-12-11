import {useForm} from '@tanstack/react-form';
import type {FormEvent} from 'react';
import {useTranslation} from 'react-i18next';
import {z} from 'zod';
import {FormField} from '@/components/FormField';
import {PasswordInput} from '@/components/PasswordInput';
import {Alert} from '@/components/ui/alert';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {firstError, toSubmitErrors} from '@/lib/form-errors';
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
  const form = useForm({
    defaultValues: {firstName: '', lastName: '', username: '', password: ''} as RegisterValues,
    validators: {
      onSubmit: SCHEMAS[mode],
      onSubmitAsync: async ({value}) => {
        try {
          if (props.mode === 'register') {
            await props.onSubmit(value);
          } else {
            await props.onSubmit({username: value.username, password: value.password});
          }
          return null;
        } catch (error) {
          return toSubmitErrors(error);
        }
      },
    },
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    void form.handleSubmit();
  }

  return (
    <>
      <h1 className="text-h3 font-h1 [overflow-wrap:anywhere]">{t(`auth.${mode}.title`)}</h1>
      <p className="mt-2 mb-6 text-small text-text-secondary">{t(`auth.${mode}.intro`)}</p>
      <form noValidate onSubmit={handleSubmit}>
        <form.Subscribe selector={(state) => state.errorMap.onSubmit}>
          {(error) => (typeof error === 'string' ? <Alert className="mb-4">{error}</Alert> : null)}
        </form.Subscribe>
        {FIELDS[mode].map((name) => (
          <form.Field key={name} name={name}>
            {(field) => {
              const common = {
                name,
                value: field.state.value,
                onBlur: field.handleBlur,
                onChange: (e: {target: {value: string}}) => field.handleChange(e.target.value),
              };
              return (
                <FormField
                  label={t(`auth.${name}`)}
                  htmlFor={`${mode}-${name}`}
                  required
                  error={firstError(field.state.meta.errors)}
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
