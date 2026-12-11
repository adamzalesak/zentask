import {fireEvent, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {ApiError, ProblemType} from '@/api/api-error';
import {renderWithRouter} from '@/test/render-with-router';
import {TodoForm} from './TodoForm';

function setup(
  props: Partial<Parameters<typeof TodoForm>[0]> = {},
  onSubmit = jest.fn().mockResolvedValue(undefined)
) {
  const view = renderWithRouter(
    <TodoForm submitLabel="Create task" cancelLabel="Cancel" onSubmit={onSubmit} {...props} />
  );
  return {onSubmit, view};
}

async function typeTitle(value: string) {
  await userEvent.type(await screen.findByLabelText(/Task name/), value);
}

const nameField = () => screen.getByLabelText(/Task name/);
const descriptionField = () => screen.getByLabelText('Description (Optional)');
const submit = () => screen.getByRole('button', {name: /Create task/});

describe('TodoForm', () => {
  it('treats a whitespace-only name as empty and sends nothing', async () => {
    const {onSubmit} = setup();
    await userEvent.type(await screen.findByLabelText(/Task name/), '   ');

    await userEvent.click(submit());

    expect(screen.getByText('The field is mandatory')).toBeVisible();
    expect(nameField()).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('mirrors the server limits: title over 200, description over 5000', async () => {
    const {onSubmit} = setup();
    await screen.findByLabelText(/Task name/);
    await userEvent.click(nameField());
    await userEvent.paste('a'.repeat(201));
    await userEvent.click(descriptionField());
    await userEvent.paste('b'.repeat(5001));

    await userEvent.click(submit());

    expect(screen.getByText('Use at most 200 characters.')).toBeVisible();
    expect(screen.getByText('Use at most 5000 characters.')).toBeVisible();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('accepts 200 emoji: lengths are counted in code points, like the server', async () => {
    const {onSubmit} = setup();
    await screen.findByLabelText(/Task name/);
    await userEvent.click(nameField());
    await userEvent.paste('😀'.repeat(200));

    await userEvent.click(submit());

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('sends the title untrimmed and an empty description as null', async () => {
    const {onSubmit} = setup();
    await userEvent.type(await screen.findByLabelText(/Task name/), '  Buy milk ');

    await userEvent.click(submit());

    expect(onSubmit).toHaveBeenCalledWith({title: '  Buy milk ', description: null});
  });

  it('sends the description when filled', async () => {
    const {onSubmit} = setup();
    await userEvent.type(await screen.findByLabelText(/Task name/), 'Title');
    await userEvent.type(descriptionField(), 'Line one{enter}Line two');

    await userEvent.click(submit());

    expect(onSubmit).toHaveBeenCalledWith({title: 'Title', description: 'Line one\nLine two'});
  });

  it('shows server violations under the field', async () => {
    const error = new ApiError({
      status: 422,
      type: ProblemType.validationFailed,
      title: '',
      violations: [{field: 'title', message: 'Too long'}],
    });
    setup({}, jest.fn().mockRejectedValue(error));
    await typeTitle('Title');

    await userEvent.click(submit());

    expect(await screen.findByText('Too long')).toBeVisible();
    expect(nameField()).toHaveAccessibleDescription('Too long');
  });

  it('shows other failures as a form-level alert', async () => {
    setup(
      {},
      jest.fn().mockRejectedValue(new ApiError({status: 0, type: ProblemType.network, title: ''}))
    );
    await typeTitle('Title');

    await userEvent.click(submit());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Cannot reach the server. Check your connection.'
    );
  });

  it('disables submit while the submission is pending; a double click submits once', async () => {
    let resolve: () => void = () => {};
    const onSubmit = jest.fn(() => new Promise<void>((r) => (resolve = r)));
    setup({}, onSubmit);
    await typeTitle('Title');

    await userEvent.dblClick(submit());

    expect(submit()).toBeDisabled();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    resolve();
    await screen.findByRole('button', {name: /Create task/});
  });

  it('keeps "mandatory" while the field is still blank: blur or typing spaces does not clear it', async () => {
    setup();
    await screen.findByLabelText(/Task name/);
    await userEvent.click(submit());
    expect(screen.getByText('The field is mandatory')).toBeVisible();

    await userEvent.click(nameField());
    await userEvent.click(descriptionField());
    await userEvent.type(nameField(), '   ');
    expect(screen.getByText('The field is mandatory')).toBeVisible();

    await userEvent.type(nameField(), 'x');
    expect(screen.queryByText('The field is mandatory')).not.toBeInTheDocument();
  });

  it('a server field error disappears once that field is edited, and resubmitting works', async () => {
    const error = new ApiError({
      status: 422,
      type: ProblemType.validationFailed,
      title: '',
      violations: [{field: 'title', message: 'Too long'}],
    });
    const onSubmit = jest.fn().mockRejectedValueOnce(error).mockResolvedValue(undefined);
    setup({}, onSubmit);
    await typeTitle('Title');
    await userEvent.click(submit());
    expect(await screen.findByText('Too long')).toBeVisible();

    await userEvent.click(descriptionField());
    expect(screen.getByText('Too long')).toBeVisible();

    await userEvent.type(nameField(), '!');
    expect(screen.queryByText('Too long')).not.toBeInTheDocument();
    await userEvent.click(submit());
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it('a form-level error stays while the user edits, until the next submit', async () => {
    const onSubmit = jest
      .fn()
      .mockRejectedValueOnce(new ApiError({status: 0, type: ProblemType.network, title: ''}))
      .mockResolvedValue(undefined);
    setup({}, onSubmit);
    await typeTitle('Title');
    await userEvent.click(submit());
    expect(await screen.findByRole('alert')).toBeVisible();

    await userEvent.type(descriptionField(), 'more');
    expect(screen.getByRole('alert')).toBeVisible();

    await userEvent.click(submit());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('ignores a programmatic second submit while the first is pending', async () => {
    const onSubmit = jest.fn(() => new Promise<void>(() => {}));
    setup({}, onSubmit);
    await typeTitle('Title');

    // A submit event from a field bubbles to the form, like pressing Enter twice.
    fireEvent.submit(nameField());
    fireEvent.submit(nameField());
    await screen.findByRole('button', {name: /Create task/});

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('marks the name as required and focuses it when the submit is invalid', async () => {
    setup();
    await screen.findByLabelText(/Task name/);
    expect(nameField()).toHaveAttribute('aria-required', 'true');

    await userEvent.click(submit());

    await waitFor(() => expect(nameField()).toHaveFocus());
  });

  it('is prefilled from initial values', async () => {
    setup({initial: {title: 'Existing', description: 'Details'}});

    expect(await screen.findByLabelText(/Task name/)).toHaveValue('Existing');
    expect(descriptionField()).toHaveValue('Details');
  });

  it('edit mode: clearing the description submits null', async () => {
    const {onSubmit} = setup({initial: {title: 'Existing', description: 'Details'}});
    await userEvent.clear(await screen.findByLabelText('Description (Optional)'));

    await userEvent.click(submit());

    expect(onSubmit).toHaveBeenCalledWith({title: 'Existing', description: null});
  });

  it('cancel links back to the list', async () => {
    setup();

    expect(await screen.findByRole('link', {name: 'Cancel'})).toHaveAttribute('href', '/');
  });
});
