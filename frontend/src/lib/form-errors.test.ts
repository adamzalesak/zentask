import {ApiError, ProblemType} from '@/api/api-error';
import {firstError, toSubmitErrors} from './form-errors';

describe('firstError', () => {
  it('reads Standard Schema issues and plain strings', () => {
    expect(firstError([{message: 'From schema'}])).toBe('From schema');
    expect(firstError(['From server'])).toBe('From server');
    expect(firstError([undefined, '', {message: 'Second'}])).toBe('Second');
    expect(firstError([])).toBeUndefined();
  });
});

describe('toSubmitErrors', () => {
  it('puts 422 violations under their fields', () => {
    const error = new ApiError({
      status: 422,
      type: ProblemType.validationFailed,
      title: '',
      violations: [{field: 'title', message: 'Too long'}],
    });

    expect(toSubmitErrors(error, ['title'])).toEqual({fields: {title: 'Too long'}});
  });

  it('turns violations of fields the form does not render into the form-level message', () => {
    const error = new ApiError({
      status: 422,
      type: ProblemType.validationFailed,
      title: '',
      violations: [
        {field: 'title', message: 'Too long'},
        {field: 'firstName', message: 'Hidden'},
      ],
    });

    expect(toSubmitErrors(error, ['title'])).toEqual({
      form: 'Some fields are not valid. Please check them.',
      fields: {title: 'Too long'},
    });
  });

  it('turns any other failure into a form-level message', () => {
    const error = new ApiError({status: 0, type: ProblemType.network, title: ''});

    expect(toSubmitErrors(error, ['title'])).toEqual({
      form: 'Cannot reach the server. Check your connection.',
      fields: {},
    });
  });
});
