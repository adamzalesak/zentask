import {ApiError, ProblemType, type Violation} from '@/api/api-error';
import {toFieldErrors} from './violations';

function apiError(status: number, violations: Violation[]) {
  return new ApiError({status, type: ProblemType.validationFailed, title: '', violations});
}

describe('toFieldErrors', () => {
  it('maps violations to fields', () => {
    expect(toFieldErrors(apiError(422, [{field: 'username', message: 'Too short'}]))).toEqual({
      username: 'Too short',
    });
  });

  it('keeps the first message per field', () => {
    expect(
      toFieldErrors(
        apiError(422, [
          {field: 'title', message: 'First'},
          {field: 'title', message: 'Second'},
        ])
      )
    ).toEqual({title: 'First'});
  });

  it('ignores anything that is not a validation failure', () => {
    expect(toFieldErrors(new Error('x'))).toEqual({});
    expect(toFieldErrors(undefined)).toEqual({});
    expect(
      toFieldErrors(
        new ApiError({
          status: 409,
          type: ProblemType.usernameTaken,
          title: '',
          violations: [{field: 'username', message: 'Taken'}],
        })
      )
    ).toEqual({});
  });
});
