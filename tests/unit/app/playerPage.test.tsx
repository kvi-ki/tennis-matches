import { render, screen, within } from '@testing-library/react';
import PlayerNotFound from '@/app/jugador/[nombre]/not-found';
import PlayerPage, { generateMetadata } from '@/app/jugador/[nombre]/page';
import { getCurrentUser } from '@/server/session';
import { Season } from '@/league/seasons';
import season2025 from '../../../public/leagueData-2025.json';
import season2026 from '../../../public/leagueData.json';

const history: Season[] = [
  { id: '2025', months: season2025, current: false },
  { id: '2026', months: season2026, current: true }
];

jest.mock('../../../src/server/history', () => ({
  loadHistory: async () => history
}));
jest.mock('../../../src/server/session', () => ({
  getCurrentUser: jest.fn(async () => undefined)
}));
jest.mock('../../../src/app/actions/results', () => ({}));
jest.mock('next/navigation', () => ({
  ...jest.requireActual('next/navigation'),
  useRouter: () => ({ refresh: jest.fn() })
}));

const renderPlayer = async (nombre: string, query = {}) =>
  render(
    await PlayerPage({
      params: Promise.resolve({ nombre }),
      searchParams: Promise.resolve(query)
    })
  );

const summary = () => {
  const tiles = within(screen.getByRole('region', { name: 'Resumen' }));
  return Object.fromEntries(
    tiles
      .getAllByRole('term')
      .map((term) => [term.textContent, term.nextElementSibling?.textContent])
  );
};

const section = (name: RegExp) =>
  screen.getByRole('heading', { level: 2, name }).closest('section')!;

const scopeLink = (name: string) =>
  within(screen.getByRole('navigation', { name: 'Periodo' })).getByRole(
    'link',
    { name }
  );

const tableRows = (container: HTMLElement) =>
  within(container)
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      Array.from((row as HTMLTableRowElement).cells, (cell) => cell.textContent)
    );

const last = <T,>(items: T[]) => items[items.length - 1];

describe('player page', () => {
  it('shows the name and the latest division and month', async () => {
    await renderPlayer('Javier%20Salinas');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Javier Salinas' })
    ).toBeInTheDocument();
    expect(screen.getByText('División 1 · Noviembre 2026')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Volver/ })).toHaveAttribute(
      'href',
      '/'
    );
  });

  it('sums this season by default', async () => {
    await renderPlayer('Javier%20Salinas');

    expect(summary()).toEqual({
      PJ: '9',
      'G-P': '8-1',
      '% victorias': '89%',
      Dif: '+32'
    });
    expect(scopeLink('Esta temporada')).toHaveAttribute('aria-current', 'page');
    expect(scopeLink('Histórico')).not.toHaveAttribute('aria-current');
    expect(scopeLink('Histórico')).toHaveAttribute(
      'href',
      '/jugador/Javier%20Salinas?ver=todo'
    );
  });

  it('sums every season in the history', async () => {
    await renderPlayer('Javier%20Salinas', { ver: 'todo' });

    expect(summary()).toEqual({
      PJ: '26',
      'G-P': '20-6',
      '% victorias': '77%',
      Dif: '+68'
    });
    expect(scopeLink('Histórico')).toHaveAttribute('aria-current', 'page');
    expect(
      last(within(section(/Trayectoria/)).getAllByRole('row'))
    ).toHaveTextContent(/2025/);
  });

  it('lists the months played, newest first, with division, position and record', async () => {
    await renderPlayer('Javier%20Salinas');

    expect(tableRows(section(/Trayectoria/))).toEqual([
      ['Noviembre 2026', '1', '1º', '2-0'],
      ['Octubre 2026', '1', '1º', '2-0'],
      ['Mayo 2026', '1', '3º', '0-1'],
      ['Marzo 2026', '1', '1º', '3-0'],
      ['Febrero 2026', '1', '1º', '1-0']
    ]);
  });

  it('charts the form and the months before the trajectory', async () => {
    await renderPlayer('Marc%20Ramon', { ver: 'todo' });

    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)
        .slice(0, 4)
    ).toEqual([
      '🔥 Forma',
      '📈 Evolución de división',
      '⚖️ Ganados y perdidos por mes',
      '📈 Trayectoria'
    ]);
    expect(
      screen.getByText('De la 11 a la 6 en 8 meses · 5 ascensos, 1 descenso')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Ganó 15 y perdió 9 en 8 meses')
    ).toBeInTheDocument();
  });

  it('charts this season only by default', async () => {
    await renderPlayer('Marc%20Ramon');

    expect(
      screen.getByText(/^De la 9 a la 6 en \d+ meses · 3 ascensos, 1 descenso$/)
    ).toBeInTheDocument();
  });

  it('charts the position of a player who never changed division', async () => {
    await renderPlayer('Javier%20Salinas', { ver: 'todo' });

    expect(section(/Evolución de posición/)).toHaveTextContent(
      'Siempre en la División 1 · mejor puesto 1º'
    );
  });

  it('marks moving up or down a division', async () => {
    await renderPlayer('Juanmi%20Vives');

    expect(tableRows(section(/Trayectoria/))).toEqual([
      ['Mayo 2026', '1↑sube', '4º', '0-1'],
      ['Marzo 2026', '2', '1º', '3-0'],
      ['Febrero 2026', '2↓baja', '2º', '1-2']
    ]);
  });

  it('shows the record against each opponent, linking to their page', async () => {
    await renderPlayer('Javier%20Salinas', { ver: 'todo' });

    const pazos = within(section(/Cara a cara/))
      .getByRole('link', { name: 'Alfonso Pazos' })
      .closest('li')!;
    expect(pazos).toHaveTextContent('7-1');
    expect(within(pazos).getByRole('link')).toHaveAttribute(
      'href',
      '/jugador/Alfonso%20Pazos'
    );
  });

  it('lists the matches, newest first, with the result and the score from the player side', async () => {
    await renderPlayer('Javier%20Salinas');

    const matches = within(section(/Partidos/)).getAllByRole('listitem');
    expect(matches).toHaveLength(9);
    expect(matches[0]).toHaveTextContent(
      'VVictoriavsAlfonso PazosNoviembre 2026 · División 19-2'
    );
    expect(
      within(matches[0]).getByRole('link', { name: 'Alfonso Pazos' })
    ).toHaveAttribute('href', '/jugador/Alfonso%20Pazos');
    const losses = matches.filter((match) =>
      within(match).queryByText('Derrota')
    );
    expect(losses).toHaveLength(1);
    expect(losses[0]).toHaveTextContent(
      'DDerrotavsAlfonso PazosMayo 2026 · División 18-9'
    );
    expect(last(matches)).toHaveTextContent('Febrero 2026 · División 1');
  });

  it('decodes accents in the name', async () => {
    await renderPlayer('Daniel%20Mero%C3%B1o');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Daniel Meroño' })
    ).toBeInTheDocument();
  });

  it('says so when the player did not play this season', async () => {
    await renderPlayer('Javier%20Tejedo');

    expect(
      screen.getByText('Sin partidos esta temporada.')
    ).toBeInTheDocument();
    expect(screen.getByText('División 4 · Mayo 2025')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Resumen' })).toBeNull();
  });

  it('is not found for an unknown name', async () => {
    await expect(renderPlayer('Rafael%20Nadal')).rejects.toThrow();
  });

  it('titles the page with the player name', async () => {
    await expect(
      generateMetadata({
        params: Promise.resolve({ nombre: 'Daniel%20Mero%C3%B1o' }),
        searchParams: Promise.resolve({})
      })
    ).resolves.toEqual({ title: 'Daniel Meroño' });
  });
});

describe('player page with a session', () => {
  const matchesSection = () =>
    within(
      screen
        .getByRole('heading', { level: 2, name: /Partidos/ })
        .closest('section')!
    );

  const signedInAs = (name: string) =>
    jest
      .mocked(getCurrentUser)
      .mockResolvedValue({ name, admin: false, phone: '+34600000009' });

  it('does not let a player edit nor delete their match of the current month', async () => {
    signedInAs('Mateu Rodriguez');
    await renderPlayer('Javier%20Salinas');

    expect(
      matchesSection().queryAllByRole('link', { name: /Editar resultado/ })
    ).toEqual([]);
    expect(
      matchesSection().queryAllByRole('button', { name: /Borrar resultado/ })
    ).toEqual([]);
  });

  it('lets a player disagree with their match of the current month only', async () => {
    signedInAs('Mateu Rodriguez');
    await renderPlayer('Javier%20Salinas');

    expect(
      matchesSection().getAllByRole('button', { name: /No estoy de acuerdo/ })
    ).toEqual([
      matchesSection().getByRole('button', {
        name: 'No estoy de acuerdo con el resultado contra Javier Salinas'
      })
    ]);
  });

  it('shows no actions on matches of other players', async () => {
    signedInAs('Joan Real');
    await renderPlayer('Javier%20Salinas');

    expect(
      matchesSection().queryAllByRole('link', { name: /Editar resultado/ })
    ).toEqual([]);
    expect(
      matchesSection().queryAllByRole('button', { name: /No estoy de acuerdo/ })
    ).toEqual([]);
  });
});

describe('player not found', () => {
  it('says so and links back home', () => {
    render(<PlayerNotFound />);

    expect(
      screen.getByRole('heading', { name: 'No encontramos a ese jugador' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute(
      'href',
      '/'
    );
  });
});
