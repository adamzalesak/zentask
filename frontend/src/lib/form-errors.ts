import {useState} from 'react';
import {getErrorMessage} from '@/lib/get-error-message';
import {toFieldErrors} from '@/lib/violations';

/**
 * TanStack Form field errors are Standard Schema issues (`{message}`) from the generated
 * schemas (ADR 0017); show the first one.
 */
export function firstError(errors: readonly unknown[]): string | undefined {
  for (const error of errors) {
    if (typeof error === 'string' && error !== '') {
      return error;
    }
    if (error && typeof error === 'object' && 'message' in error) {
      const {message} = error as {message: unknown};
      if (typeof message === 'string' && message !== '') {
        return message;
      }
    }
  }
  return undefined;
}

export type SubmitErrors = {form?: string; fields: Record<string, string>};

/**
 * Maps a failed submission to what the form shows: `422` violations of fields the form
 * renders go under those fields; anything else (other problems, violations of fields the
 * user cannot see) becomes the form-level message.
 */
export function toSubmitErrors(error: unknown, fieldNames: readonly string[]): SubmitErrors {
  const all = toFieldErrors(error);
  const fields = Object.fromEntries(
    Object.entries(all).filter(([name]) => fieldNames.includes(name))
  );
  const hidden = Object.keys(all).length > Object.keys(fields).length;
  return Object.keys(fields).length === 0 || hidden
    ? {form: getErrorMessage(error), fields}
    : {fields};
}

/**
 * Server errors of a form, kept outside TanStack Form's error map so they behave as users
 * expect: the form-level message stays until the next submit, a field's message disappears
 * once that field is edited, and neither blocks submitting again.
 */
export function useSubmitErrors(fieldNames: readonly string[]) {
  const [errors, setErrors] = useState<SubmitErrors>({fields: {}});

  return {
    form: errors.form,
    field: (name: string): string | undefined => errors.fields[name],
    capture: (error: unknown) => setErrors(toSubmitErrors(error, fieldNames)),
    reset: () => setErrors({fields: {}}),
    clearField: (name: string) =>
      setErrors((current) => {
        if (!(name in current.fields)) {
          return current;
        }
        const fields = {...current.fields};
        delete fields[name];
        return {...current, fields};
      }),
  };
}

/**
 * After an invalid submit, move focus to the first field with an error, so keyboard and
 * screen-reader users land on what needs fixing. Waits a frame: the error attributes are
 * rendered after validation.
 */
export function focusFirstInvalid(form: HTMLFormElement | null): void {
  requestAnimationFrame(() => {
    form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  });
}

/**
 * The submit handler of every form: no double submit while one is pending, server errors
 * of the previous attempt cleared, then TanStack Form validates and submits.
 */
export function submitForm(
  event: {preventDefault(): void; stopPropagation(): void},
  form: {state: {isSubmitting: boolean}; handleSubmit(): Promise<unknown>},
  submitErrors: {reset(): void}
): void {
  event.preventDefault();
  event.stopPropagation();
  if (form.state.isSubmitting) {
    return;
  }
  submitErrors.reset();
  void form.handleSubmit();
}
