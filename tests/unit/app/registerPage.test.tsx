import { render, screen } from '@testing-library/react';
import RegisterPage from '@/app/registrar/page';
import { Season } from '@/league/seasons';
import { getCurrentUser } from '@/server/session';

const played: Season[] = [
  {
    id: '2026',
    current: true,
    months: [
      {
        month: 'Noviembre',
        monthData: [
          {
            division: '1',
            players: ['Ana', 'Bea', 'Carla'],
            matches: [
              { player1: 'Ana', player2: 'Bea', score: '9-1' },
              { player1: 'Carla', player2: 'Ana', score: '9-6' }
            ]
          }
        ]
      }
    ]
  }
];

jest.mock('../../../src/server/history', () => ({
  loadHistory: async () => played
}));
jest.mock('../../../src/server/session', () => ({
  getCurrentUser: jest.fn()
}));
jest.mock('../../../src/app/actions/results', () => ({}));
jest.mock('next/navigation', () => ({
  redirect: jest.fn(),
  useRouter: () => ({ push: jest.fn() })
}));

const signedInAs = (name: string) =>
  jest
    .mocked(getCurrentUser)
    .mockResolvedValue({ name, admin: false, phone: '+34600000009' });

const renderPage = async () =>
  render(await RegisterPage({ searchParams: Promise.resolve({}) }));

describe('register page', () => {
  it('tells a player who has every result of the month where to see them', async () => {
    signedInAs('Ana');
    await renderPage();

    expect(
      screen.getByText('Ya tienes todos tus resultados de este mes.')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver partidos' })).toHaveAttribute(
      'href',
      '/partidos'
    );
    expect(
      screen.queryByRole('button', { name: 'Guardar resultado' })
    ).not.toBeInTheDocument();
  });

  it('offers a player only the rivals still without a result', async () => {
    signedInAs('Bea');
    await renderPage();

    expect(screen.getByRole('combobox', { name: /Rival/ })).toHaveDisplayValue(
      'Carla'
    );
    expect(screen.getAllByRole('option')).toHaveLength(1);
  });

  it('says so to a player who does not play this month', async () => {
    signedInAs('Rafael Nadal');
    await renderPage();

    expect(
      screen.getByText(/No juegas en ninguna división de Noviembre/)
    ).toBeInTheDocument();
  });
});
