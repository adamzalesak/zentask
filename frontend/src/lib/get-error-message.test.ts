import {ApiError, ProblemType} from '@/api/api-error';
import {getErrorMessage} from './get-error-message';

function apiError(status: number, type: string) {
  return new ApiError({status, type, title: 'server title'});
}

describe('getErrorMessage', () => {
  it('explains a network failure', () => {
    expect(getErrorMessage(new ApiError({status: 0, type: 'network', title: ''}))).toBe(
      'Cannot reach the server. Check your connection.'
    );
  });

  it.each([
    [400, ProblemType.malformedRequest, 'The request could not be processed. Please try again.'],
    [405, ProblemType.methodNotAllowed, 'The request could not be processed. Please try again.'],
    [
      415,
      ProblemType.unsupportedMediaType,
      'The request could not be processed. Please try again.',
    ],
    [422, ProblemType.validationFailed, 'Some fields are not valid. Please check them.'],
    [401, ProblemType.unauthenticated, 'Your session has expired. Please log in again.'],
    [401, ProblemType.invalidCredentials, 'Wrong username or password.'],
    [403, ProblemType.csrfTokenInvalid, 'Your session has changed. Please try again.'],
    [404, ProblemType.notFound, 'Task not found. It may have been deleted.'],
    [409, ProblemType.usernameTaken, 'This username is already taken.'],
    [
      429,
      ProblemType.tooManyLoginAttempts,
      'Too many attempts. Please wait a minute and try again.',
    ],
    [500, ProblemType.internalError, 'Something went wrong on our side. Please try again.'],
  ])('maps %i %s', (status, type, message) => {
    expect(getErrorMessage(apiError(status, type))).toBe(message);
  });

  it('explains a forbidden action and a generic rate limit', () => {
    expect(getErrorMessage(apiError(403, ProblemType.forbidden))).toBe(
      'You are not allowed to do that.'
    );
    expect(getErrorMessage(apiError(429, ProblemType.tooManyRequests))).toBe(
      'Too many requests. Please wait a moment and try again.'
    );
  });

  it('falls back by status for an unknown problem type', () => {
    expect(getErrorMessage(apiError(503, 'about:blank'))).toBe(
      'Something went wrong on our side. Please try again.'
    );
    expect(getErrorMessage(apiError(418, 'about:blank'))).toBe(
      'Something went wrong. Please try again.'
    );
  });

  it('never shows the message of a plain Error', () => {
    expect(getErrorMessage(new Error('TypeError: x is undefined'))).toBe(
      'Something went wrong. Please try again.'
    );
  });

  it('handles values that are not errors', () => {
    expect(getErrorMessage('boom')).toBe('Something went wrong. Please try again.');
    expect(getErrorMessage(undefined)).toBe('Something went wrong. Please try again.');
  });
});
