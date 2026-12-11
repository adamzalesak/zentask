import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {PasswordInput} from './PasswordInput';

describe('PasswordInput', () => {
  it('toggles between hidden and visible', async () => {
    render(<PasswordInput aria-label="Password" />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');

    await userEvent.click(screen.getByRole('button', {name: 'Show password'}));
    expect(input).toHaveAttribute('type', 'text');

    await userEvent.click(screen.getByRole('button', {name: 'Hide password'}));
    expect(input).toHaveAttribute('type', 'password');
  });
});
