import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {getErrorMessage} from '@/lib/get-error-message';
import {QueryErrorState} from './QueryErrorState';

describe('QueryErrorState', () => {
  it('shows the user-facing message of the error', () => {
    const error = new Error('boom');
    render(<QueryErrorState error={error} onRetry={jest.fn()} />);

    expect(screen.getByRole('alert')).toHaveTextContent(getErrorMessage(error));
  });

  it('calls onRetry once when "Try again" is clicked', async () => {
    const onRetry = jest.fn();
    render(<QueryErrorState error={new Error('boom')} onRetry={onRetry} />);

    await userEvent.click(screen.getByRole('button', {name: 'Try again'}));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
