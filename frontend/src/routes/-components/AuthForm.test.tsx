import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {ApiError, ProblemType} from '@/api/api-error';
import {AuthForm} from './AuthForm';

describe('AuthForm', () => {
  it('register: empty submit marks all four fields mandatory and sends nothing', async () => {
    const onSubmit = jest.fn();
    render(<AuthForm mode="register" onSubmit={onSubmit} pending={false} />);

    await userEvent.click(screen.getByRole('button', {name: /Register/}));

    expect(screen.getAllByText('The field is mandatory')).toHaveLength(4);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('register: whitespace-only names count as empty', async () => {
    const onSubmit = jest.fn();
    render(<AuthForm mode="register" onSubmit={onSubmit} pending={false} />);

    await userEvent.type(screen.getByLabelText(/First name/), '   ');
    await userEvent.type(screen.getByLabelText(/Last name/), 'Black');
    await userEvent.type(screen.getByLabelText(/Username/), 'anette');
    await userEvent.type(screen.getByLabelText(/^\*?\s*Password/), 'password123');
    await userEvent.click(screen.getByRole('button', {name: /Register/}));

    expect(screen.getAllByText('The field is mandatory')).toHaveLength(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('register: submits the values', async () => {
    const onSubmit = jest.fn();
    render(<AuthForm mode="register" onSubmit={onSubmit} pending={false} />);

    await userEvent.type(screen.getByLabelText(/First name/), 'Anette');
    await userEvent.type(screen.getByLabelText(/Last name/), 'Black');
    await userEvent.type(screen.getByLabelText(/Username/), 'anette');
    await userEvent.type(screen.getByLabelText(/^\*?\s*Password/), 'password123');
    await userEvent.click(screen.getByRole('button', {name: /Register/}));

    expect(onSubmit).toHaveBeenCalledWith({
      firstName: 'Anette',
      lastName: 'Black',
      username: 'anette',
      password: 'password123',
    });
  });

  it('register: a taken username shows a form-level alert', () => {
    const error = new ApiError({status: 409, type: ProblemType.usernameTaken, title: 'Taken'});
    render(<AuthForm mode="register" onSubmit={jest.fn()} pending={false} error={error} />);

    expect(screen.getByRole('alert')).toHaveTextContent('This username is already taken.');
  });

  it('register: server violations appear under the matching field', () => {
    const error = new ApiError({
      status: 422,
      type: ProblemType.validationFailed,
      title: '',
      violations: [{field: 'username', message: 'Use 3–32 characters'}],
    });
    render(<AuthForm mode="register" onSubmit={jest.fn()} pending={false} error={error} />);

    expect(screen.getByLabelText(/Username/)).toHaveAccessibleDescription('Use 3–32 characters');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('login: has only username and password and shows invalid credentials', () => {
    const error = new ApiError({status: 401, type: ProblemType.invalidCredentials, title: ''});
    render(<AuthForm mode="login" onSubmit={jest.fn()} pending={false} error={error} />);

    expect(screen.queryByLabelText(/First name/)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', {name: 'It’s good to have you back!'})).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Wrong username or password.');
  });

  it('login: empty submit marks both fields mandatory', async () => {
    const onSubmit = jest.fn();
    render(<AuthForm mode="login" onSubmit={onSubmit} pending={false} />);

    await userEvent.click(screen.getByRole('button', {name: /Log in/}));

    expect(screen.getAllByText('The field is mandatory')).toHaveLength(2);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('pending disables the submit button', () => {
    render(<AuthForm mode="login" onSubmit={jest.fn()} pending />);

    expect(screen.getByRole('button', {name: /Log in/})).toBeDisabled();
  });
});
