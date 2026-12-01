import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { signIn } from '@/app/actions/session';
import SignInForm from '@/components/SignInForm';
import { pendingAction } from './pendingAction';

jest.mock('../../../src/app/actions/session', () => ({ signIn: jest.fn() }));

const phone = () => screen.getByRole('textbox', { name: 'Número de teléfono' });

describe('SignInForm', () => {
  it('asks for the phone number with the right keyboard', () => {
    render(<SignInForm title="Tenis" />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Tenis' })
    ).toBeInTheDocument();
    expect(phone()).toHaveAttribute('type', 'tel');
    expect(phone()).toHaveAttribute('autocomplete', 'tel');
    expect(phone()).toHaveAttribute('inputmode', 'tel');
  });

  it('sends the phone as typed and keeps it when it is refused', async () => {
    jest
      .mocked(signIn)
      .mockResolvedValue({ ok: false, error: 'No estás en el club' });
    render(<SignInForm title="Tenis" />);

    await userEvent.type(phone(), '600 123 456');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No estás en el club'
    );
    expect(phone()).toHaveValue('600 123 456');
    expect(phone()).toHaveAccessibleDescription('No estás en el club');
    expect(jest.mocked(signIn).mock.calls[0][1].get('phone')).toBe(
      '600 123 456'
    );
  });

  it('says it is signing in while waiting', async () => {
    const signingIn = pendingAction();
    jest.mocked(signIn).mockReturnValueOnce(signingIn.promise);
    render(<SignInForm title="Tenis" />);

    await userEvent.type(phone(), '600000001');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(
      await screen.findByRole('button', { name: 'Entrando…' })
    ).toBeDisabled();
    await signingIn.settle();
  });
});
