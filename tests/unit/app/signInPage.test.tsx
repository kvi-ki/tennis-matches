import { render, screen } from '@testing-library/react';
import SignInPage from '@/app/entrar/page';
import { PlayersSource } from '@/server/config';
import { playersSource } from '@/server/session';

jest.mock('../../../src/server/session', () => ({
  getCurrentUser: jest.fn(async () => undefined),
  playersSource: jest.fn()
}));
jest.mock('../../../src/components/SignInForm', () => ({
  __esModule: true,
  default: () => null
}));

describe('sign-in page outside production', () => {
  it.each<[PlayersSource | undefined, string]>([
    [
      'dev',
      'Modo local: 600000001 (Javier, admin), 600000002 (Alejandro), 600000003 (Marc, div 6)'
    ],
    ['file', 'Modo local: jugadores de .data/players.json'],
    ['env', 'Modo local: jugadores de PLAYERS'],
    [
      undefined,
      'Modo local: el acceso está desactivado (mira la consola del servidor)'
    ]
  ])('says where the %s players come from', async (source, note) => {
    jest.mocked(playersSource).mockReturnValue(source);

    render(await SignInPage());

    expect(screen.getByText(note)).toBeInTheDocument();
  });
});
