import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import HomeView from '@/components/HomeView';
import { Season } from '@/league/seasons';
import { User } from '@/league/types';
import season2025 from '../../../public/leagueData-2025.json';
import season2026 from '../../../public/leagueData.json';

const push = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
jest.mock('../../../src/app/actions/session', () => ({ signOut: jest.fn() }));

const history: Season[] = [
  { id: '2025', months: season2025, current: false },
  { id: '2026', months: season2026, current: true }
];

const alejandro = { name: 'Alejandro Rodriguez', admin: false };

const renderHome = (
  params = {},
  session: { user?: User; saved?: boolean } = {}
) =>
  render(
    <HomeView title="Tenis" seasons={history} params={params} {...session} />
  );

const rankingRows = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      Array.from((row as HTMLTableRowElement).cells, (cell) => cell.textContent)
    );

const divisions = () =>
  within(screen.getByRole('navigation', { name: 'División' }));

describe('HomeView', () => {
  it('shows the title and the selected division and month', () => {
    renderHome();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Tenis' })
    ).toBeInTheDocument();
    expect(screen.getByText('División 1 · Noviembre 2026')).toBeInTheDocument();
  });

  it('ranks November 2026 division 1 by default', () => {
    renderHome();

    expect(rankingRows().slice(0, 2)).toEqual([
      ['1', 'Javier Salinas', '6', '2', '2-0', '+10'],
      ['2', 'Alejandro Rodriguez', '6', '2', '2-0', '+7']
    ]);
    expect(rankingRows()[2]).toEqual([
      '3',
      'Alfonso Pazos',
      '2',
      '2',
      '0-2',
      '-11'
    ]);
  });

  describe('promotion and relegation', () => {
    const row = (name: string) =>
      within(screen.getByRole('table'))
        .getByRole('rowheader', { name: new RegExp(name) })
        .closest('tr')!;

    const legend = () =>
      screen.queryByText(
        (_, element) =>
          element?.tagName === 'P' && element.textContent === '↑ sube · ↓ baja'
      );

    it('marks in green who goes up and in red who goes down', () => {
      renderHome({ t: '2026', mes: 'Noviembre', div: '6' });

      expect(row('Derek Joseph')).toHaveClass('bg-green-50');
      expect(row('Derek Joseph').cells[0]).toHaveTextContent(/^1↑sube$/);
      expect(row('Gonzalo Roca')).toHaveClass('bg-red-50');
      expect(row('Gonzalo Roca').cells[0]).toHaveTextContent(/^4↓baja$/);
      expect(row('Marc Ramon')).not.toHaveClass('bg-green-50', 'bg-red-50');
      expect(row('Marc Ramon').cells[0]).toHaveTextContent(/^2$/);
      expect(legend()).toBeInTheDocument();
    });

    it('marks nobody going up in division 1', () => {
      renderHome({ t: '2026', mes: 'Noviembre', div: '1' });

      expect(within(screen.getByRole('table')).queryByText('sube')).toBeNull();
      expect(row('Joan Real').cells[0]).toHaveTextContent('baja');
    });

    it('marks nobody going down in the last division', () => {
      renderHome({ t: '2026', mes: 'Noviembre', div: '11' });

      expect(within(screen.getByRole('table')).queryByText('baja')).toBeNull();
      expect(row('Nico Gallegos').cells[0]).toHaveTextContent('sube');
    });

    it('marks past months as they ended', () => {
      renderHome({ t: '2025', mes: 'Octubre', div: '2' });

      expect(within(screen.getByRole('table')).getByText('sube')).toBeVisible();
      expect(within(screen.getByRole('table')).getByText('baja')).toBeVisible();
    });

    it('has no legend when nobody moves', () => {
      const alone: Season[] = [
        {
          id: '2026',
          current: true,
          months: [
            {
              month: 'Noviembre',
              monthData: [
                { division: '1', players: ['Ana', 'Bea'], matches: [] }
              ]
            }
          ]
        }
      ];
      render(<HomeView title="Tenis" seasons={alone} params={{}} />);

      expect(legend()).not.toBeInTheDocument();
      expect(screen.queryByText('sube')).not.toBeInTheDocument();
      expect(screen.queryByText('baja')).not.toBeInTheDocument();
    });

    it('keeps the colour of the row of the signed-in player and marks it with a bar', () => {
      renderHome({}, { user: { name: 'Derek Joseph', admin: false } });

      expect(row('Derek Joseph')).toHaveClass('bg-green-50');
      expect(row('Derek Joseph')).not.toHaveClass('bg-blue-50');
      expect(row('Derek Joseph').cells[0]).toHaveClass(
        'shadow-[inset_4px_0_0_var(--color-blue-600)]'
      );
      expect(row('Derek Joseph').cells[1]).toHaveClass('font-bold');
      expect(row('Derek Joseph')).toHaveTextContent('(tú)');
    });
  });

  it('links each player in the ranking to their page', () => {
    renderHome();

    expect(
      within(screen.getByRole('table')).getByRole('link', {
        name: 'Javier Salinas'
      })
    ).toHaveAttribute('href', '/jugador/Javier%20Salinas');
  });

  it('shows every division of the month as a number in a grid', () => {
    renderHome({ t: '2025', mes: 'Octubre', div: '11' });

    const links = divisions().getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(
      Array.from({ length: 12 }, (_, index) => `División ${index + 1}`)
    );
    expect(divisions().getByRole('list')).toHaveClass(
      'grid-cols-6',
      'sm:grid-cols-12'
    );
    expect(
      divisions().getByRole('link', { name: 'División 3' })
    ).toHaveAttribute('href', '/?t=2025&mes=Octubre&div=3');
  });

  it('marks the selected division as current', () => {
    renderHome({ t: '2025', mes: 'Octubre', div: '11' });

    expect(
      divisions().getByRole('link', { name: 'División 11' })
    ).toHaveAttribute('aria-current', 'page');
    expect(
      divisions().getByRole('link', { name: 'División 1' })
    ).not.toHaveAttribute('aria-current');
    expect(screen.getByText('División 11 · Octubre 2025')).toBeInTheDocument();
  });

  it('offers every month of every season, grouped by season, newest first', () => {
    renderHome();

    const month = screen.getByRole('combobox', { name: 'Mes' });
    const groups = within(month).getAllByRole('group');
    expect(groups.map((group) => group.getAttribute('label'))).toEqual([
      '2026',
      '2025'
    ]);
    expect(
      within(groups[0])
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual([
      'Noviembre 2026',
      'Octubre 2026',
      'Mayo 2026',
      'Marzo 2026',
      'Febrero 2026'
    ]);
    expect(within(groups[1]).getAllByRole('option')).toHaveLength(6);
    expect(month).toHaveDisplayValue('Noviembre 2026');
  });

  it('navigates to the chosen month keeping the division', async () => {
    renderHome({ div: '2' });

    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Mes' }),
      'Septiembre 2025'
    );

    expect(push).toHaveBeenCalledWith('/?t=2025&mes=Septiembre&div=2', {
      scroll: false
    });
  });

  it('keeps the focus on the month select once the chosen month loads', async () => {
    const { rerender } = renderHome();

    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Mes' }),
      'Octubre 2026'
    );
    rerender(
      <HomeView
        title="Tenis"
        seasons={history}
        params={{ t: '2026', mes: 'Octubre', div: '1' }}
      />
    );

    const month = screen.getByRole('combobox', { name: 'Mes' });
    expect(month).toHaveFocus();
    expect(month).toHaveDisplayValue('Octubre 2026');
  });

  it('links to the matches of the selected season, month and division', () => {
    renderHome({ t: '2025', mes: 'Octubre', div: '2' });

    expect(screen.getByRole('link', { name: /Ver partidos/ })).toHaveAttribute(
      'href',
      '/partidos?t=2025&mes=Octubre&div=2'
    );
  });

  it('says so when there is no league data yet', () => {
    render(
      <HomeView
        title="Tenis"
        seasons={[{ id: '2026', months: [], current: true }]}
        params={{}}
      />
    );

    expect(
      screen.getByText('Todavía no hay ninguna liga.')
    ).toBeInTheDocument();
  });

  describe('header', () => {
    it('offers to sign in without a session', () => {
      renderHome();

      expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute(
        'href',
        '/entrar'
      );
      expect(
        screen.queryByRole('button', { name: 'Salir' })
      ).not.toBeInTheDocument();
    });

    it('shows who is signed in and lets them sign out', () => {
      renderHome({}, { user: alejandro });

      const header = within(screen.getByRole('banner'));
      expect(header.getByText('Alejandro Rodriguez')).toBeInTheDocument();
      expect(header.getByRole('button', { name: 'Salir' })).toBeInTheDocument();
      expect(
        screen.queryByRole('link', { name: 'Entrar' })
      ).not.toBeInTheDocument();
    });
  });

  describe('results under review', () => {
    const disputed = (count: number): Season[] => [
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
                  { player1: 'Ana', player2: 'Carla', score: '9-2' }
                ].map((match, index) =>
                  index < count
                    ? { ...match, dispute: { by: 'Ana', date: '2026-11-28' } }
                    : match
                )
              }
            ]
          }
        ]
      }
    ];
    const renderWith = (seasons: Season[], user?: User) =>
      render(
        <HomeView title="Tenis" seasons={seasons} params={{}} user={user} />
      );
    const admin = { name: 'Javier Salinas', admin: true };

    it('shows the admin how many there are, linking to the list', () => {
      renderWith(disputed(2), admin);

      const link = within(screen.getByRole('banner')).getByRole('link', {
        name: '2 resultados en revisión'
      });
      expect(link).toHaveAttribute('href', '/revision');
      expect(link).toHaveTextContent('⚠️ 2');
    });

    it('says one result in the singular', () => {
      renderWith(disputed(1), admin);

      expect(
        screen.getByRole('link', { name: '1 resultado en revisión' })
      ).toBeInTheDocument();
    });

    it('shows nothing when there are none or to players', () => {
      renderWith(disputed(0), admin);
      expect(
        screen.queryByRole('link', { name: /en revisión/ })
      ).not.toBeInTheDocument();

      renderWith(disputed(2), { name: 'Ana', admin: false });
      expect(
        screen.queryByRole('link', { name: /en revisión/ })
      ).not.toBeInTheDocument();
    });
  });

  describe('with a session', () => {
    it('opens the division of the player and marks it and their row', () => {
      renderHome({}, { user: { name: 'Marc Ramon', admin: false } });

      expect(
        screen.getByText('División 6 · Noviembre 2026')
      ).toBeInTheDocument();
      const yours = divisions().getByRole('link', {
        name: 'División 6 (la tuya)'
      });
      expect(yours).toHaveClass('ring-2');
      expect(yours).toHaveAttribute('aria-current', 'page');
      const row = within(screen.getByRole('table'))
        .getByRole('rowheader', { name: /Marc Ramon/ })
        .closest('tr');
      expect(row?.cells[0]).toHaveClass(
        'shadow-[inset_4px_0_0_var(--color-blue-600)]'
      );
      expect(row).toHaveTextContent('(tú)');
    });

    it('lists the pending rivals of the current month with a link to add each result', () => {
      renderHome({}, { user: alejandro });

      const pending = within(
        screen.getByRole('region', { name: 'Partidos pendientes' })
      );
      expect(pending.getByText('Pendientes: 2 / 4')).toBeInTheDocument();
      expect(
        pending
          .getAllByRole('link')
          .map((link) => [link.textContent, link.getAttribute('href')])
      ).toEqual([
        [
          '+ Resultado contra Javier Salinas',
          '/registrar?rival=Javier+Salinas'
        ],
        [
          '+ Resultado contra Mateu Rodriguez',
          '/registrar?rival=Mateu+Rodriguez'
        ]
      ]);
    });

    it('celebrates when every match is played', () => {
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
                  players: ['Ana', 'Bea'],
                  matches: [{ player1: 'Ana', player2: 'Bea', score: '9-1' }]
                }
              ]
            }
          ]
        }
      ];
      render(
        <HomeView
          title="Tenis"
          seasons={played}
          params={{}}
          user={{ name: 'Ana', admin: false }}
        />
      );

      expect(screen.getByText('Pendientes: 0 / 1')).toBeInTheDocument();
      expect(screen.getByText(/¡Has jugado contra todos!/)).toBeInTheDocument();
      expect(
        screen.queryByRole('link', { name: '+ Registrar partido' })
      ).not.toBeInTheDocument();
    });

    it('shows the pending matches only for the current month', () => {
      renderHome({ t: '2026', mes: 'Octubre' }, { user: alejandro });

      expect(
        screen.queryByRole('region', { name: 'Partidos pendientes' })
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: '+ Registrar partido' })
      ).toHaveAttribute('href', '/registrar');
    });

    it('offers to register a match only to who can', () => {
      renderHome();
      expect(
        screen.queryByRole('link', { name: '+ Registrar partido' })
      ).not.toBeInTheDocument();

      renderHome({}, { user: { name: 'Rafael Nadal', admin: false } });
      expect(
        screen.queryByRole('link', { name: '+ Registrar partido' })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('region', { name: 'Partidos pendientes' })
      ).not.toBeInTheDocument();
    });

    it('confirms a saved result', () => {
      renderHome(
        { t: '2026', mes: 'Noviembre', div: '1' },
        { user: alejandro, saved: true }
      );

      expect(screen.getByRole('status')).toHaveTextContent(
        'Resultado guardado'
      );
      expect(
        screen.getByRole('link', { name: 'Cerrar aviso' })
      ).toHaveAttribute('href', '/?t=2026&mes=Noviembre&div=1');
    });
  });
});
