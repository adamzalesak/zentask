import {ProblemType, isApiError} from '@/api/api-error';

/** Server validation errors (422) as `{field: firstMessage}` for the form fields. */
export function toFieldErrors(error: unknown): Record<string, string> {
  if (!isApiError(error) || error.type !== ProblemType.validationFailed) {
    return {};
  }
  const errors: Record<string, string> = {};
  for (const {field, message} of error.violations) {
    errors[field] ??= message;
  }
  return errors;
}
