import { standings } from '@/league/standings';
import { Division } from '@/league/types';
import league from '../../../public/leagueData.json';

const division = (players: string[], matches: Division['matches']) => ({
  division: '1',
  players,
  matches
});

describe('standings', () => {
  it('ranks November division 1 with 3 points per win and 1 per loss', () => {
    const november = league.find((month) => month.month === 'Noviembre')!;
    const divisionOne = november.monthData.find((d) => d.division === '1')!;

    expect(standings(divisionOne)).toEqual([
      {
        name: 'Javier Salinas',
        pts: 6,
        pj: 2,
        pg: 2,
        pp: 0,
        jf: 18,
        jc: 8,
        dif: 10
      },
      {
        name: 'Alejandro Rodriguez',
        pts: 6,
        pj: 2,
        pg: 2,
        pp: 0,
        jf: 18,
        jc: 11,
        dif: 7
      },
      {
        name: 'Alfonso Pazos',
        pts: 2,
        pj: 2,
        pg: 0,
        pp: 2,
        jf: 7,
        jc: 18,
        dif: -11
      },
      {
        name: 'Mateu Rodriguez',
        pts: 1,
        pj: 1,
        pg: 0,
        pp: 1,
        jf: 6,
        jc: 9,
        dif: -3
      },
      { name: 'Joan Real', pts: 1, pj: 1, pg: 0, pp: 1, jf: 6, jc: 9, dif: -3 }
    ]);
  });

  it('lists a player without matches with zeros', () => {
    const rows = standings(
      division(
        ['Ana', 'Bea', 'Carla'],
        [{ player1: 'Ana', player2: 'Bea', score: '9-3' }]
      )
    );

    expect(rows[2]).toEqual({
      name: 'Carla',
      pts: 0,
      pj: 0,
      pg: 0,
      pp: 0,
      jf: 0,
      jc: 0,
      dif: 0
    });
  });

  it('breaks a tie on points by games difference', () => {
    const rows = standings(
      division(
        ['Ana', 'Bea', 'Carla', 'Dani'],
        [
          { player1: 'Ana', player2: 'Bea', score: '9-7' },
          { player1: 'Carla', player2: 'Dani', score: '9-1' }
        ]
      )
    );

    expect(rows.map((row) => row.name)).toEqual([
      'Carla',
      'Ana',
      'Bea',
      'Dani'
    ]);
  });

  it('counts a walkover for its winner with its games', () => {
    const rows = standings(
      division(
        ['Ana', 'Bea'],
        [{ player1: 'Ana', player2: 'Bea', score: '0-3 - WO' }]
      )
    );

    expect(
      rows.map(({ name, pg, pp, dif }) => ({ name, pg, pp, dif }))
    ).toEqual([
      { name: 'Bea', pg: 1, pp: 0, dif: 3 },
      { name: 'Ana', pg: 0, pp: 1, dif: -3 }
    ]);
  });

  it.each(['', '6-5 - (abandono)', '0-3 - (WO)'])(
    'ignores a match with the score "%s"',
    (score) => {
      const rows = standings(
        division(['Ana', 'Bea'], [{ player1: 'Ana', player2: 'Bea', score }])
      );

      expect(rows.every((row) => row.pj === 0)).toBe(true);
    }
  );
});
