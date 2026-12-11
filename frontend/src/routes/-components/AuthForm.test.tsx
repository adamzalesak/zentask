import {render, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {ApiError, ProblemType} from '@/api/api-error';
import {AuthForm} from './AuthForm';

async function fillRegister(overrides: Partial<Record<string, string>> = {}) {
  const values = {
    first: 'Anette',
    last: 'Black',
    username: 'anette',
    password: 'password123',
    ...overrides,
  };
  await userEvent.type(screen.getByLabelText(/First name/), values.first);
  await userEvent.type(screen.getByLabelText(/Last name/), values.last);
  await userEvent.type(screen.getByLabelText(/Username/), values.username);
  await userEvent.type(screen.getByLabelText(/^\*?\s*Password/), values.password);
}

const rejecting = (error: unknown) => jest.fn().mockRejectedValue(error);

describe('AuthForm', () => {
  it('register: empty submit marks all four fields mandatory and sends nothing', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(<AuthForm mode="register" onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('button', {name: /Register/}));

    expect(screen.getAllByText('The field is mandatory')).toHaveLength(4);
    expect(onSubmit).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByLabelText(/First name/)).toHaveFocus());
  });

  it('register: whitespace-only names count as empty', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(<AuthForm mode="register" onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText(/First name/), '   ');
    await userEvent.type(screen.getByLabelText(/Last name/), 'Black');
    await userEvent.type(screen.getByLabelText(/Username/), 'anette');
    await userEvent.type(screen.getByLabelText(/^\*?\s*Password/), 'password123');
    await userEvent.click(screen.getByRole('button', {name: /Register/}));

    expect(screen.getAllByText('The field is mandatory')).toHaveLength(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('register: submits the values', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(<AuthForm mode="register" onSubmit={onSubmit} />);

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

  it('register: validates the username with the anchored pattern from the contract', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(<AuthForm mode="register" onSubmit={onSubmit} />);
    await fillRegister({username: 'bad name'});

    await userEvent.click(screen.getByRole('button', {name: /Register/}));

    expect(screen.getByLabelText(/Username/)).toHaveAccessibleDescription(
      'Use 3–32 characters: letters, digits, dots, underscores or hyphens.'
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('register: a taken username shows a form-level alert', async () => {
    const error = new ApiError({status: 409, type: ProblemType.usernameTaken, title: 'Taken'});
    render(<AuthForm mode="register" onSubmit={rejecting(error)} />);
    await fillRegister();

    await userEvent.click(screen.getByRole('button', {name: /Register/}));

    expect(await screen.findByRole('alert')).toHaveTextContent('This username is already taken.');
  });

  it('register: server violations appear under the matching field', async () => {
    const error = new ApiError({
      status: 422,
      type: ProblemType.validationFailed,
      title: '',
      violations: [{field: 'username', message: 'Use 3–32 characters'}],
    });
    render(<AuthForm mode="register" onSubmit={rejecting(error)} />);
    await fillRegister();

    await userEvent.click(screen.getByRole('button', {name: /Register/}));

    expect(await screen.findByText('Use 3–32 characters')).toBeVisible();
    expect(screen.getByLabelText(/Username/)).toHaveAccessibleDescription('Use 3–32 characters');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('login: has only username and password and shows invalid credentials', async () => {
    const error = new ApiError({status: 401, type: ProblemType.invalidCredentials, title: ''});
    render(<AuthForm mode="login" onSubmit={rejecting(error)} />);

    expect(screen.queryByLabelText(/First name/)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', {name: 'It’s good to have you back!'})).toBeVisible();
    await userEvent.type(screen.getByLabelText(/Username/), 'anette');
    await userEvent.type(screen.getByLabelText(/^\*?\s*Password/), 'x');
    await userEvent.click(screen.getByRole('button', {name: /Log in/}));
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong username or password.');
  });

  it('login: empty submit marks both fields mandatory', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(<AuthForm mode="login" onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('button', {name: /Log in/}));

    expect(screen.getAllByText('The field is mandatory')).toHaveLength(2);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('login: the invalid-credentials alert stays while the user corrects the password', async () => {
    const error = new ApiError({status: 401, type: ProblemType.invalidCredentials, title: ''});
    render(<AuthForm mode="login" onSubmit={rejecting(error)} />);
    await userEvent.type(screen.getByLabelText(/Username/), 'anette');
    await userEvent.type(screen.getByLabelText(/^\*?\s*Password/), 'x');
    await userEvent.click(screen.getByRole('button', {name: /Log in/}));
    expect(await screen.findByRole('alert')).toBeVisible();

    await userEvent.click(screen.getByLabelText(/Username/));
    await userEvent.type(screen.getByLabelText(/^\*?\s*Password/), 'y');

    expect(screen.getByRole('alert')).toHaveTextContent('Wrong username or password.');
  });

  it('login: a violation of a field the form does not show becomes the form-level alert', async () => {
    const error = new ApiError({
      status: 422,
      type: ProblemType.validationFailed,
      title: '',
      violations: [{field: 'firstName', message: 'Hidden'}],
    });
    const onSubmit = jest.fn().mockRejectedValue(error);
    render(<AuthForm mode="login" onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText(/Username/), 'anette');
    await userEvent.type(screen.getByLabelText(/^\*?\s*Password/), 'x');
    await userEvent.click(screen.getByRole('button', {name: /Log in/}));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Some fields are not valid. Please check them.'
    );
    await userEvent.click(screen.getByRole('button', {name: /Log in/}));
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it('login: submits only username and password', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(<AuthForm mode="login" onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText(/Username/), 'Anette');
    await userEvent.type(screen.getByLabelText(/^\*?\s*Password/), 'secret');

    await userEvent.click(screen.getByRole('button', {name: /Log in/}));

    expect(onSubmit).toHaveBeenCalledWith({username: 'Anette', password: 'secret'});
  });

  it('a pending submission disables the button; a double click submits once', async () => {
    let resolve: () => void = () => {};
    const onSubmit = jest.fn(() => new Promise<void>((r) => (resolve = r)));
    render(<AuthForm mode="login" onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText(/Username/), 'anette');
    await userEvent.type(screen.getByLabelText(/^\*?\s*Password/), 'x');

    await userEvent.dblClick(screen.getByRole('button', {name: /Log in/}));

    expect(screen.getByRole('button', {name: /Log in/})).toBeDisabled();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    resolve();
    await screen.findByRole('button', {name: /Log in/});
  });
});
