import { movement } from '@/league/movement';
import { standings } from '@/league/standings';
import { Division, Month } from '@/league/types';
import league from '../../../public/leagueData.json';

const division = (number: string, players: string[]): Division => ({
  division: number,
  players,
  matches: []
});

const month: Month = {
  month: 'Diciembre',
  monthData: [
    division('1', ['Ana', 'Bea', 'Carla']),
    division('2', ['Dani', 'Eva', 'Fran']),
    division('3', ['Gala', 'Hugo', 'Iris'])
  ]
};

const marks = (month: Month, number: string) => {
  const division = month.monthData.find((d) => d.division === number)!;
  return standings(division).map((row, index) => [
    row.name,
    movement(month, division, index + 1)
  ]);
};

describe('movement', () => {
  it('moves the first up and the last down in a middle division', () => {
    expect(marks(month, '2')).toEqual([
      ['Dani', 'up'],
      ['Eva', undefined],
      ['Fran', 'down']
    ]);
  });

  it('moves nobody up from División 1', () => {
    expect(marks(month, '1')).toEqual([
      ['Ana', undefined],
      ['Bea', undefined],
      ['Carla', 'down']
    ]);
  });

  it('moves nobody down from the last division of the month', () => {
    expect(marks(month, '3')).toEqual([
      ['Gala', 'up'],
      ['Hugo', undefined],
      ['Iris', undefined]
    ]);
  });

  it('marks nothing in a division of a single player', () => {
    const lonely: Month = {
      ...month,
      monthData: [...month.monthData, division('4', ['Juan'])]
    };

    expect(marks(lonely, '4')).toEqual([['Juan', undefined]]);
  });

  it('compares division numbers, not text', () => {
    const eleven: Month = {
      month: 'Noviembre',
      monthData: [
        division('2', ['Ana', 'Bea']),
        division('11', ['Dani', 'Eva'])
      ]
    };

    expect(marks(eleven, '2')).toEqual([
      ['Ana', undefined],
      ['Bea', 'down']
    ]);
    expect(marks(eleven, '11')).toEqual([
      ['Dani', 'up'],
      ['Eva', undefined]
    ]);
  });

  describe('in November 2026', () => {
    const november = league.find((m) => m.month === 'Noviembre')!;

    it('sends only Joan Real down from División 1', () => {
      expect(marks(november, '1')).toEqual([
        ['Javier Salinas', undefined],
        ['Alejandro Rodriguez', undefined],
        ['Alfonso Pazos', undefined],
        ['Mateu Rodriguez', undefined],
        ['Joan Real', 'down']
      ]);
    });

    it('sends the first of División 6 up and the last down, ties as ranked', () => {
      expect(marks(november, '6')).toEqual([
        ['Derek Joseph', 'up'],
        ['Marc Ramon', undefined],
        ['Daniel Chismol', undefined],
        ['Gonzalo Roca', 'down']
      ]);
    });

    it('sends the first of the last division up and nobody down', () => {
      expect(marks(november, '11')).toEqual([
        ['Nico Gallegos', 'up'],
        ['Elias Hadad', undefined],
        ['David Amorós', undefined],
        ['Alberto Cuadros', undefined]
      ]);
    });
  });
});
