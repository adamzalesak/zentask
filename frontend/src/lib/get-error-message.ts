import {NETWORK, ProblemType, isApiError} from '@/api/api-error';
import type {ProblemType as ApiProblemType} from '@/api/generated/zentask';
import type {ParseKeys} from 'i18next';
import i18n from '@/i18n/i18n';

/**
 * One message per problem type. Typed over the generated enum, so a type added on the
 * backend fails `typecheck` here until it gets a message.
 */
const MESSAGE_KEYS: Record<ApiProblemType | typeof NETWORK, ParseKeys> = {
  [ProblemType.network]: 'errors.network',
  [ProblemType.malformedRequest]: 'errors.badRequest',
  [ProblemType.methodNotAllowed]: 'errors.badRequest',
  [ProblemType.unsupportedMediaType]: 'errors.badRequest',
  // The form gives changed values a new key, so this is a client bug, not a user error.
  [ProblemType.idempotencyKeyReused]: 'errors.badRequest',
  [ProblemType.validationFailed]: 'errors.validationFailed',
  [ProblemType.unauthenticated]: 'errors.unauthenticated',
  [ProblemType.invalidCredentials]: 'errors.invalidCredentials',
  [ProblemType.csrfTokenInvalid]: 'errors.csrfTokenInvalid',
  [ProblemType.notFound]: 'errors.notFound',
  [ProblemType.usernameTaken]: 'errors.usernameTaken',
  [ProblemType.tooManyLoginAttempts]: 'errors.tooManyLoginAttempts',
  [ProblemType.forbidden]: 'errors.forbidden',
  [ProblemType.tooManyRequests]: 'errors.tooManyRequests',
  [ProblemType.httpError]: 'errors.unknown',
  [ProblemType.internalError]: 'errors.server',
};

/**
 * Maps any error to a user-facing message (ADR 0013). Only known problem types get a
 * specific message; anything else gets a generic one — internals never leak.
 */
export function getErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    const key =
      error.status === 0
        ? MESSAGE_KEYS.network
        : MESSAGE_KEYS[error.type as keyof typeof MESSAGE_KEYS];
    if (key) {
      return i18n.t(key);
    }
    if (error.status >= 500) {
      return i18n.t('errors.server');
    }
  }
  return i18n.t('errors.unknown');
}
