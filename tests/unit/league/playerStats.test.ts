import { playerStats } from '@/league/playerStats';
import { Season } from '@/league/seasons';
import { Division } from '@/league/types';
import season2025 from '../../../public/leagueData-2025.json';
import season2026 from '../../../public/leagueData.json';

const history: Season[] = [
  { id: '2025', months: season2025, current: false },
  { id: '2026', months: season2026, current: true }
];

const season = (
  id: string,
  current: boolean,
  months: Record<string, Division>
): Season => ({
  id,
  current,
  months: Object.entries(months).map(([month, division]) => ({
    month,
    monthData: [division]
  }))
});

const division = (
  number: string,
  matches: Division['matches'] = []
): Division => ({
  division: number,
  players: ['Ana', 'Bea', 'Carla', 'Dani'],
  matches
});

describe('playerStats', () => {
  it('is not found for a name that never played in a division', () => {
    expect(playerStats(history, 'Rafael Nadal', 'all')).toBeUndefined();
  });

  it('sums the current season only', () => {
    expect(playerStats(history, 'Javier Salinas', 'season')?.summary).toEqual({
      pj: 9,
      pg: 8,
      pp: 1,
      winRate: 8 / 9,
      jf: 80,
      jc: 48,
      dif: 32
    });
  });

  it('sums every season in the history', () => {
    expect(playerStats(history, 'Javier Salinas', 'all')?.summary).toEqual({
      pj: 26,
      pg: 20,
      pp: 6,
      winRate: 20 / 26,
      jf: 205,
      jc: 137,
      dif: 68
    });
  });

  it('has an empty current season for a player who only played before', () => {
    const stats = playerStats(history, 'Javier Tejedo', 'season');

    expect(stats).toEqual({
      latest: { seasonId: '2025', month: 'Mayo', division: '4' },
      summary: { pj: 0, pg: 0, pp: 0, winRate: 0, jf: 0, jc: 0, dif: 0 },
      trajectory: [],
      headToHead: [],
      matches: [],
      form: { last: [], current: undefined, bestWinStreak: 0 },
      monthly: [],
      divisionSummary: undefined
    });
  });

  it('places the player in each month of the season, newest first', () => {
    const trajectory = playerStats(
      history,
      'Javier Salinas',
      'season'
    )!.trajectory;

    expect(trajectory.map(({ month }) => month)).toEqual([
      'Noviembre',
      'Octubre',
      'Mayo',
      'Marzo',
      'Febrero'
    ]);
    expect(trajectory[0]).toEqual({
      seasonId: '2026',
      month: 'Noviembre',
      division: '1',
      position: 1,
      pg: 2,
      pp: 0,
      change: null
    });
  });

  it('marks moving down a division against the previous month played', () => {
    const trajectory = playerStats(
      history,
      'Estefania Garcia',
      'all'
    )!.trajectory;

    expect(
      trajectory.map(({ month, division, position, pg, pp, change }) => ({
        month,
        division,
        position,
        pg,
        pp,
        change
      }))
    ).toEqual([
      {
        month: 'Octubre',
        division: '4',
        position: 4,
        pg: 0,
        pp: 1,
        change: null
      },
      {
        month: 'Septiembre',
        division: '4',
        position: 3,
        pg: 0,
        pp: 2,
        change: null
      },
      {
        month: 'Mayo',
        division: '4',
        position: 2,
        pg: 2,
        pp: 0,
        change: 'down'
      },
      {
        month: 'Marzo',
        division: '3',
        position: 3,
        pg: 1,
        pp: 2,
        change: 'down'
      },
      {
        month: 'Febrero',
        division: '2',
        position: 4,
        pg: 0,
        pp: 3,
        change: null
      }
    ]);
  });

  it('marks moving up a division, also from the previous season', () => {
    const seasons = [
      season('2025', false, { Noviembre: division('10') }),
      season('2026', true, { Febrero: division('9'), Marzo: division('9') })
    ];

    const trajectory = playerStats(seasons, 'Ana', 'season')!.trajectory;

    expect(trajectory.map(({ month, change }) => ({ month, change }))).toEqual([
      { month: 'Marzo', change: null },
      { month: 'Febrero', change: 'up' }
    ]);
  });

  it('balances every opponent, most played first', () => {
    const headToHead = playerStats(
      history,
      'Javier Salinas',
      'all'
    )!.headToHead;

    expect(headToHead).toEqual([
      { opponent: 'Alfonso Pazos', pj: 8, pg: 7, pp: 1 },
      { opponent: 'Alex Martin', pj: 4, pg: 3, pp: 1 },
      { opponent: 'Lluis Carrasco', pj: 3, pg: 0, pp: 3 },
      { opponent: 'Alejandro Rodriguez', pj: 2, pg: 1, pp: 1 },
      { opponent: 'Eloi Torrent', pj: 2, pg: 2, pp: 0 },
      { opponent: 'Juanmi Vives', pj: 2, pg: 2, pp: 0 },
      { opponent: 'Albert Bartoli', pj: 1, pg: 1, pp: 0 },
      { opponent: 'Mateu Rodriguez', pj: 1, pg: 1, pp: 0 },
      { opponent: 'Narcis Chaparro', pj: 1, pg: 1, pp: 0 },
      { opponent: 'Pedro Moreno', pj: 1, pg: 1, pp: 0 },
      { opponent: 'Tomas Carvalho', pj: 1, pg: 1, pp: 0 }
    ]);
  });

  it('balances an opponent within the current season only', () => {
    const headToHead = playerStats(
      history,
      'Javier Salinas',
      'season'
    )!.headToHead;

    expect(headToHead[0]).toEqual({
      opponent: 'Alfonso Pazos',
      pj: 5,
      pg: 4,
      pp: 1
    });
  });

  it('lists the matches newest first', () => {
    const stats = playerStats(history, 'Javier Tejedo', 'all')!;

    expect(
      stats.matches.map(({ month, opponent, match, won, jf, jc }) => ({
        month,
        opponent,
        score: match.score,
        won,
        jf,
        jc
      }))
    ).toEqual([
      {
        month: 'Mayo',
        opponent: 'Daniel Meroño',
        score: '5-9',
        won: true,
        jf: 9,
        jc: 5
      },
      {
        month: 'Mayo',
        opponent: 'Sergi Escalera',
        score: '6-9',
        won: true,
        jf: 9,
        jc: 6
      },
      {
        month: 'Mayo',
        opponent: 'Estefania Garcia',
        score: '6-5 - WO',
        won: false,
        jf: 5,
        jc: 6
      },
      {
        month: 'Marzo',
        opponent: 'Daniel Meroño',
        score: '7-9',
        won: false,
        jf: 7,
        jc: 9
      },
      {
        month: 'Marzo',
        opponent: 'Alberto Forcada',
        score: '9-4',
        won: true,
        jf: 9,
        jc: 4
      }
    ]);
    expect(stats.summary).toEqual({
      pj: 5,
      pg: 3,
      pp: 2,
      winRate: 3 / 5,
      jf: 39,
      jc: 30,
      dif: 9
    });
  });

  it('leaves out a match with an unreadable score', () => {
    const seasons = [
      season('2026', true, {
        Febrero: division('1', [
          { player1: 'Ana', player2: 'Bea', score: '9-1' },
          { player1: 'Ana', player2: 'Carla', score: '6-5 - (abandono)' }
        ])
      })
    ];

    const matches = playerStats(seasons, 'Ana', 'all')!.matches;

    expect(matches.map(({ opponent }) => opponent)).toEqual(['Bea']);
  });

  it('orders the matches of a month by date, the undated ones being older', () => {
    const seasons = [
      season('2026', true, {
        Febrero: division('1', [
          { player1: 'Ana', player2: 'Bea', score: '9-1', date: '2026-02-20' },
          {
            player1: 'Carla',
            player2: 'Ana',
            score: '9-2',
            date: '2026-02-10'
          },
          { player1: 'Ana', player2: 'Dani', score: '9-3' }
        ])
      })
    ];

    const matches = playerStats(seasons, 'Ana', 'all')!.matches;

    expect(matches.map(({ opponent }) => opponent)).toEqual([
      'Bea',
      'Carla',
      'Dani'
    ]);
  });

  it('shows the form of the last ten matches, the newest last', () => {
    expect(playerStats(history, 'Javier Salinas', 'all')!.form).toEqual({
      last: ['W', 'W', 'W', 'W', 'W', 'L', 'W', 'W', 'W', 'W'],
      current: { result: 'W', count: 4 },
      bestWinStreak: 7
    });
  });

  it('counts the streaks within the current season only', () => {
    expect(playerStats(history, 'Javier Salinas', 'season')!.form).toEqual({
      last: ['W', 'W', 'W', 'W', 'L', 'W', 'W', 'W', 'W'],
      current: { result: 'W', count: 4 },
      bestWinStreak: 4
    });
  });

  it('is on a losing streak after the last match lost', () => {
    expect(playerStats(history, 'Marc Ramon', 'all')!.form).toEqual({
      last: ['L', 'L', 'W', 'W', 'W', 'W', 'L', 'W', 'W', 'L'],
      current: { result: 'L', count: 1 },
      bestWinStreak: 4
    });
  });

  it('follows the month by month divisions, oldest first', () => {
    const monthly = playerStats(history, 'Marc Ramon', 'all')!.monthly;

    expect(
      monthly.map(({ label, division, pg, pp, dif }) => ({
        label,
        division,
        pg,
        pp,
        dif
      }))
    ).toEqual([
      { label: 'Sep 25', division: 11, pg: 2, pp: 1, dif: 5 },
      { label: 'Oct 25', division: 10, pg: 3, pp: 1, dif: 11 },
      { label: 'Nov 25', division: 9, pg: 1, pp: 2, dif: -5 },
      { label: 'Feb 26', division: 9, pg: 3, pp: 0, dif: 20 },
      { label: 'Mar 26', division: 7, pg: 0, pp: 3, dif: -16 },
      { label: 'May 26', division: 8, pg: 3, pp: 0, dif: 17 },
      { label: 'Oct 26', division: 7, pg: 3, pp: 1, dif: 6 },
      { label: 'Nov 26', division: 6, pg: 0, pp: 1, dif: -4 }
    ]);
    expect(monthly[0]).toEqual({
      seasonId: '2025',
      month: 'Septiembre',
      label: 'Sep 25',
      division: 11,
      position: 2,
      pg: 2,
      pp: 1,
      dif: 5
    });
  });

  it('sums up the moves between divisions', () => {
    expect(playerStats(history, 'Marc Ramon', 'all')!.divisionSummary).toEqual({
      first: 11,
      last: 6,
      ups: 5,
      downs: 1,
      changed: true
    });
  });

  it('moves between divisions within the current season only', () => {
    expect(
      playerStats(history, 'Marc Ramon', 'season')!.divisionSummary
    ).toEqual({ first: 9, last: 6, ups: 3, downs: 1, changed: true });
  });

  it('has not changed division when always in the first', () => {
    expect(
      playerStats(history, 'Javier Salinas', 'all')!.divisionSummary
    ).toEqual({ first: 1, last: 1, ups: 0, downs: 0, changed: false });
  });

  it('follows the months in a division without matches played', () => {
    const stats = playerStats(history, 'Marc Tarrés', 'season')!;

    expect(stats.form).toEqual({
      last: [],
      current: undefined,
      bestWinStreak: 0
    });
    expect(stats.monthly).toEqual([
      {
        seasonId: '2026',
        month: 'Febrero',
        label: 'Feb 26',
        division: 11,
        position: 5,
        pg: 0,
        pp: 0,
        dif: 0
      },
      {
        seasonId: '2026',
        month: 'Marzo',
        label: 'Mar 26',
        division: 10,
        position: 5,
        pg: 0,
        pp: 0,
        dif: 0
      }
    ]);
    expect(stats.divisionSummary).toEqual({
      first: 11,
      last: 10,
      ups: 1,
      downs: 0,
      changed: true
    });
  });

  it('counts the matches of both divisions of a month played in two', () => {
    const stats = playerStats(history, 'Jean-Marc Pinson', 'all')!;

    expect(
      stats.matches
        .filter(({ month }) => month === 'Mayo')
        .map(({ division, opponent, won }) => ({ division, opponent, won }))
    ).toEqual([
      { division: '7', opponent: 'Joan Sagales', won: true },
      { division: '7', opponent: 'Daniel Chismol', won: true },
      { division: '7', opponent: 'Domènec Sobrevias', won: true },
      { division: '5', opponent: 'Santi Martin', won: true },
      { division: '5', opponent: 'Eduard Elias', won: true },
      { division: '5', opponent: 'Juli Carrere', won: true },
      { division: '5', opponent: 'Javi Campos', won: true }
    ]);
    expect(
      stats.monthly.filter(({ label }) => label === 'May 25')
    ).toEqual([
      {
        seasonId: '2025',
        month: 'Mayo',
        label: 'May 25',
        division: 5,
        position: 1,
        pg: 7,
        pp: 0,
        dif: 43
      }
    ]);
  });

  it('places a player in two divisions in the highest, even when listed second', () => {
    const seasons: Season[] = [
      {
        id: '2026',
        current: true,
        months: [
          { month: 'Febrero', monthData: [division('4')] },
          {
            month: 'Marzo',
            monthData: [
              division('6', [{ player1: 'Ana', player2: 'Bea', score: '9-1' }]),
              division('3', [{ player1: 'Dani', player2: 'Ana', score: '9-2' }])
            ]
          }
        ]
      }
    ];

    const stats = playerStats(seasons, 'Ana', 'all')!;

    expect(stats.monthly[1]).toEqual({
      seasonId: '2026',
      month: 'Marzo',
      label: 'Mar 26',
      division: 3,
      position: 2,
      pg: 1,
      pp: 1,
      dif: 1
    });
    expect(stats.trajectory[0]).toMatchObject({
      division: '3',
      position: 2,
      pg: 1,
      pp: 1,
      change: 'up'
    });
    expect(stats.divisionSummary).toMatchObject({ ups: 1, downs: 0 });
  });

  it('places the player in the division each month', () => {
    const seasons = [
      season('2026', true, {
        Febrero: division('3', [
          { player1: 'Ana', player2: 'Bea', score: '2-9' },
          { player1: 'Carla', player2: 'Dani', score: '9-1' }
        ])
      })
    ];

    expect(playerStats(seasons, 'Ana', 'all')!.monthly).toEqual([
      {
        seasonId: '2026',
        month: 'Febrero',
        label: 'Feb 26',
        division: 3,
        position: 3,
        pg: 0,
        pp: 1,
        dif: -7
      }
    ]);
  });
});
