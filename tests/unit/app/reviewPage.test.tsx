import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { deleteResult, resolveDispute } from '@/app/actions/results';
import ReviewPage from '@/app/revision/page';
import { Season } from '@/league/seasons';
import { getCurrentUser } from '@/server/session';

let seasons: Season[] = [];

const withMatches = (
  matches: Season['months'][number]['monthData'][number]['matches']
): Season[] => [
  {
    id: '2026',
    current: true,
    months: [
      {
        month: 'Noviembre',
        monthData: [
          { division: '6', players: ['Ana', 'Bea', 'Carla'], matches }
        ]
      }
    ]
  }
];

jest.mock('../../../src/server/history', () => ({
  loadHistory: async () => seasons
}));
jest.mock('../../../src/server/session', () => ({
  getCurrentUser: jest.fn()
}));
jest.mock('../../../src/app/actions/results', () => ({
  deleteResult: jest.fn(),
  resolveDispute: jest.fn()
}));
const refresh = jest.fn();
jest.mock('next/navigation', () => ({
  redirect: jest.fn((url: string) => {
    throw new Error(`redirect to ${url}`);
  }),
  useRouter: () => ({ refresh })
}));

const signedInAs = (admin: boolean) =>
  jest
    .mocked(getCurrentUser)
    .mockResolvedValue({ name: 'Javier', admin, phone: '+34600000001' });

const renderPage = async () => render(await ReviewPage());

const items = () => screen.getAllByRole('listitem');

describe('review page', () => {
  beforeEach(() => {
    signedInAs(true);
    seasons = withMatches([
      {
        player1: 'Ana',
        player2: 'Bea',
        score: '6-9',
        reportedBy: 'Ana',
        dispute: { by: 'Bea', date: '2026-11-29', comment: 'Fue 9-7' }
      },
      { player1: 'Ana', player2: 'Carla', score: '9-1' },
      {
        player1: 'Bea',
        player2: 'Carla',
        score: '9-3',
        dispute: { by: 'Carla', date: '2026-11-27' }
      }
    ]);
  });

  it('lists the results under review, oldest first, with who disagrees and why', async () => {
    await renderPage();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Resultados en revisión' })
    ).toBeInTheDocument();
    const [older, newer] = items();
    expect(items()).toHaveLength(2);
    expect(older).toHaveTextContent('Noviembre 2026 · División 6');
    expect(within(older).getByRole('heading', { level: 2 })).toHaveTextContent(
      'Bea vs Carla 9-3'
    );
    expect(older).toHaveTextContent(
      'En revisión Carla no está de acuerdo · 27/11/2026'
    );
    expect(older).not.toHaveTextContent('Registrado por');
    expect(within(newer).getByRole('heading', { level: 2 })).toHaveTextContent(
      'Bea vs Ana 9-6'
    );
    expect(newer).toHaveTextContent('Registrado por Ana');
    expect(newer).toHaveTextContent(
      'En revisión Bea no está de acuerdo · 29/11/2026'
    );
    expect(newer).toHaveTextContent('«Fue 9-7»');
  });

  it('corrects a result in the register form with the match loaded', async () => {
    await renderPage();

    expect(
      within(items()[1]).getByRole('link', {
        name: 'Corregir el resultado de Ana contra Bea'
      })
    ).toHaveAttribute(
      'href',
      '/registrar?mes=Noviembre&div=6&jugador=Ana&rival=Bea'
    );
  });

  it('accepts a result as it is and refreshes the list', async () => {
    jest.mocked(resolveDispute).mockResolvedValue({ ok: true });
    await renderPage();

    await userEvent.click(
      within(items()[1]).getByRole('button', {
        name: 'Dar por bueno el resultado de Ana contra Bea'
      })
    );

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(
      Object.fromEntries(jest.mocked(resolveDispute).mock.calls[0][1])
    ).toEqual({
      season: '2026',
      month: 'Noviembre',
      division: '6',
      player1: 'Ana',
      player2: 'Bea'
    });
  });

  it('deletes a result once confirmed', async () => {
    jest.mocked(deleteResult).mockResolvedValue({ ok: true });
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(true);
    await renderPage();

    await userEvent.click(
      within(items()[1]).getByRole('button', {
        name: 'Borrar el resultado de Ana contra Bea'
      })
    );

    expect(confirm).toHaveBeenCalledWith(
      '¿Borrar el resultado de Ana contra Bea?'
    );
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it('says why an action failed', async () => {
    jest.mocked(resolveDispute).mockResolvedValue({
      ok: false,
      error: 'Ese partido no está en revisión'
    });
    await renderPage();

    await userEvent.click(
      within(items()[0]).getByRole('button', { name: /Dar por bueno/ })
    );

    expect(await within(items()[0]).findByRole('alert')).toHaveTextContent(
      'Ese partido no está en revisión'
    );
    expect(refresh).not.toHaveBeenCalled();
  });

  it('celebrates when there is nothing to review', async () => {
    seasons = withMatches([{ player1: 'Ana', player2: 'Bea', score: '9-1' }]);
    await renderPage();

    expect(screen.getByText(/No hay resultados en revisión/)).toHaveTextContent(
      'No hay resultados en revisión 🎉'
    );
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('is only for the admin', async () => {
    signedInAs(false);
    await expect(ReviewPage()).rejects.toThrow('redirect to /');

    jest.mocked(getCurrentUser).mockResolvedValue(undefined);
    await expect(ReviewPage()).rejects.toThrow('redirect to /entrar');
  });
});
