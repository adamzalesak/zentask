import {render, screen} from '@testing-library/react';
import {FormField} from './FormField';
import {Input} from './ui/input';

describe('FormField', () => {
  it('marks required fields with an asterisk', () => {
    render(
      <FormField label="Username" htmlFor="username" required>
        <Input />
      </FormField>
    );

    expect(screen.getByText('*')).toBeVisible();
    expect(screen.getByLabelText(/Username/)).toHaveAttribute('id', 'username');
  });

  it('shows the error and marks the control invalid', () => {
    render(
      <FormField label="Username" htmlFor="username" error="The field is mandatory">
        <Input />
      </FormField>
    );

    expect(screen.getByText('The field is mandatory')).toBeVisible();
    const input = screen.getByLabelText('Username');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('The field is mandatory');
  });

  it('leaves a valid control alone', () => {
    render(
      <FormField label="Username" htmlFor="username">
        <Input />
      </FormField>
    );

    expect(screen.getByLabelText('Username')).not.toHaveAttribute('aria-invalid');
  });
});
