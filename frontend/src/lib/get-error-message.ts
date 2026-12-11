import {ProblemType, isApiError} from '@/api/api-error';
import i18n from '@/i18n/i18n';

const MESSAGE_KEYS: Record<string, string> = {
  [ProblemType.network]: 'errors.network',
  [ProblemType.malformedRequest]: 'errors.badRequest',
  [ProblemType.methodNotAllowed]: 'errors.badRequest',
  [ProblemType.unsupportedMediaType]: 'errors.badRequest',
  [ProblemType.validationFailed]: 'errors.validationFailed',
  [ProblemType.unauthenticated]: 'errors.unauthenticated',
  [ProblemType.invalidCredentials]: 'errors.invalidCredentials',
  [ProblemType.csrfTokenInvalid]: 'errors.csrfTokenInvalid',
  [ProblemType.notFound]: 'errors.notFound',
  [ProblemType.usernameTaken]: 'errors.usernameTaken',
  [ProblemType.tooManyLoginAttempts]: 'errors.tooManyLoginAttempts',
  [ProblemType.internalError]: 'errors.server',
};

/**
 * Maps any error to a user-facing message (ADR 0013). Only known problem types get a
 * specific message; anything else gets a generic one — internals never leak.
 */
export function getErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    const key = error.status === 0 ? 'errors.network' : MESSAGE_KEYS[error.type];
    if (key) {
      return i18n.t(key);
    }
    if (error.status >= 500) {
      return i18n.t('errors.server');
    }
  }
  return i18n.t('errors.unknown');
}
