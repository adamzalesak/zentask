import {getErrorMessage} from '@/lib/get-error-message';
import {toFieldErrors} from '@/lib/violations';

/**
 * TanStack Form field errors are Standard Schema issues (`{message}`) from the generated
 * schemas or plain strings from the server (ADR 0017); show the first one.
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

/**
 * Maps a failed submission to TanStack Form's `onSubmitAsync` result: `422` violations go
 * under their fields, anything else becomes the form-level message.
 */
export function toSubmitErrors(error: unknown): {form?: string; fields: Record<string, string>} {
  const fields = toFieldErrors(error);
  return Object.keys(fields).length > 0 ? {fields} : {form: getErrorMessage(error), fields};
}
