import {useState, type FormEvent} from 'react';
import {useTranslation} from 'react-i18next';
import {FormField} from '@/components/FormField';
import {PasswordInput} from '@/components/PasswordInput';
import {Alert} from '@/components/ui/alert';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {getErrorMessage} from '@/lib/get-error-message';
import {toFieldErrors} from '@/lib/violations';

export type AuthValues = {
  firstName: string;
  lastName: string;
  username: string;
  password: string;
};

type Field = keyof AuthValues;

type AuthFormProps = {
  mode: 'login' | 'register';
  onSubmit: (values: AuthValues) => void;
  pending: boolean;
  error?: unknown;
};

const EMPTY: AuthValues = {firstName: '', lastName: '', username: '', password: ''};

/** Log in / register form (prototype `creds()`); register adds first and last name. */
export function AuthForm({mode, onSubmit, pending, error}: AuthFormProps) {
  const {t} = useTranslation();
  const [values, setValues] = useState(EMPTY);
  const [missing, setMissing] = useState<Partial<Record<Field, boolean>>>({});

  const fields: Field[] =
    mode === 'register'
      ? ['firstName', 'lastName', 'username', 'password']
      : ['username', 'password'];
  const serverErrors = toFieldErrors(error);
  const formError = error && Object.keys(serverErrors).length === 0 ? getErrorMessage(error) : null;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending) {
      return;
    }
    const nextMissing = Object.fromEntries(fields.map((f) => [f, values[f].trim() === '']));
    setMissing(nextMissing);
    if (fields.some((f) => nextMissing[f])) {
      return;
    }
    onSubmit(
      mode === 'register'
        ? values
        : {...EMPTY, username: values.username, password: values.password}
    );
  }

  function control(field: Field) {
    const common = {
      name: field,
      value: values[field],
      onChange: (e: {target: {value: string}}) =>
        setValues((v) => ({...v, [field]: e.target.value})),
    };
    if (field === 'password') {
      return (
        <PasswordInput
          {...common}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        />
      );
    }
    const autoComplete = {firstName: 'given-name', lastName: 'family-name', username: 'username'}[
      field
    ];
    return <Input {...common} autoComplete={autoComplete} />;
  }

  return (
    <>
      <h1 className="text-h3 font-h1 [overflow-wrap:anywhere]">{t(`auth.${mode}.title`)}</h1>
      <p className="mt-2 mb-6 text-small text-text-secondary">{t(`auth.${mode}.intro`)}</p>
      <form noValidate onSubmit={handleSubmit}>
        {formError && <Alert className="mb-4">{formError}</Alert>}
        {fields.map((field) => (
          <FormField
            key={field}
            label={t(`auth.${field}`)}
            htmlFor={`${mode}-${field}`}
            required
            error={missing[field] ? t('common.mandatory') : serverErrors[field]}
          >
            {control(field)}
          </FormField>
        ))}
        <Button type="submit" className="mt-2 w-full" disabled={pending}>
          {t(`auth.${mode}.submit`)} &rarr;
        </Button>
      </form>
    </>
  );
}
