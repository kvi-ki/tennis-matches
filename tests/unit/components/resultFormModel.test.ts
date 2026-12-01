import {
  adminPair,
  draftFrom,
  GAME_COUNTS,
  hasTiebreak,
  outOfRangeScore,
  pairMatch,
  pairResult,
  previewOf,
  resultActions
} from '@/components/resultFormModel';
import { Season } from '@/league/seasons';
import { Month } from '@/league/types';

const TODAY = '2026-11-28';

const october: Month = {
  month: 'Octubre',
  monthData: [
    {
      division: '1',
      players: ['Ana', 'Bea', 'Javier'],
      matches: [{ player1: 'Bea', player2: 'Ana', score: '9-6' }]
    }
  ]
};

const november: Month = {
  month: 'Noviembre',
  monthData: [
    {
      division: '1',
      players: ['Ana', 'Bea', 'Carla'],
      matches: [
        {
          player1: 'Bea',
          player2: 'Ana',
          score: '9-8 - (10-8)',
          date: '2026-11-20'
        }
      ]
    },
    { division: '2', players: ['Dani', 'Javier', 'Eva'], matches: [] }
  ]
};

const months = [october, november];

const draft = (games1?: number, games2?: number, extra = {}) => ({
  ...draftFrom(undefined, TODAY),
  games1,
  games2,
  ...extra
});

describe('draftFrom', () => {
  it('starts empty with today as the date', () => {
    expect(draftFrom(undefined, TODAY)).toEqual({
      games1: undefined,
      games2: undefined,
      tiebreak1: '',
      tiebreak2: '',
      walkover: false,
      date: TODAY
    });
  });

  it('loads an existing result', () => {
    expect(
      draftFrom(
        {
          games1: 8,
          games2: 9,
          tiebreak1: 8,
          tiebreak2: 10,
          walkover: false,
          date: '2026-11-20'
        },
        TODAY
      )
    ).toEqual({
      games1: 8,
      games2: 9,
      tiebreak1: '8',
      tiebreak2: '10',
      walkover: false,
      date: '2026-11-20'
    });
  });
});

describe('GAME_COUNTS', () => {
  it('goes from 0 to the 9 games a match is played to', () => {
    expect(GAME_COUNTS).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});

describe('an old result above 9 games', () => {
  const old = { games1: 10, games2: 8, walkover: false, date: '2026-11-20' };

  it('is loaded without games, to be chosen again', () => {
    expect(draftFrom(old, TODAY)).toEqual({
      games1: undefined,
      games2: undefined,
      tiebreak1: '',
      tiebreak2: '',
      walkover: false,
      date: '2026-11-20'
    });
  });

  it('is shown as out of range', () => {
    expect(outOfRangeScore(old)).toBe('10-8');
    expect(outOfRangeScore({ ...old, games1: 8, games2: 11 })).toBe('8-11');
  });

  it('is not confused with a result within range', () => {
    expect(outOfRangeScore({ ...old, games1: 9, games2: 8 })).toBeUndefined();
    expect(outOfRangeScore(undefined)).toBeUndefined();
  });
});

describe('hasTiebreak', () => {
  it.each([
    [9, 8, true],
    [8, 9, true],
    [9, 7, false],
    [10, 8, false],
    [9, undefined, false]
  ])('%s-%s → %s', (games1, games2, expected) => {
    expect(hasTiebreak(draft(games1, games2))).toBe(expected);
  });

  it('is never needed in a walkover', () => {
    expect(hasTiebreak(draft(9, 8, { walkover: true }))).toBe(false);
  });
});

describe('previewOf', () => {
  const pair = { player1: 'Javier Salinas', player2: 'Alejandro Rodriguez' };

  it('shows nothing until both scores are chosen', () => {
    expect(previewOf(draft(9), pair)).toBeUndefined();
  });

  it('shows nothing for a draw', () => {
    expect(previewOf(draft(9, 9), pair)).toBeUndefined();
  });

  it('puts the winner first', () => {
    expect(previewOf(draft(6, 9), pair)).toEqual({
      players: ['Alejandro Rodriguez', 'Javier Salinas'],
      winner: 'Alejandro Rodriguez',
      score: '9-6'
    });
  });

  it('adds a valid tie-break', () => {
    expect(
      previewOf(draft(9, 8, { tiebreak1: '10', tiebreak2: '8' }), pair)
    ).toMatchObject({ score: '9-8', tiebreak: '(10-8)' });
  });

  it('leaves out an incomplete or impossible tie-break', () => {
    expect(
      previewOf(draft(9, 8, { tiebreak1: '10' }), pair)?.tiebreak
    ).toBeUndefined();
    expect(
      previewOf(draft(9, 8, { tiebreak1: '7', tiebreak2: '10' }), pair)
    ).toMatchObject({ score: '9-8' });
  });

  it('shows a walkover', () => {
    expect(previewOf(draft(9, 0, { walkover: true }), pair)).toMatchObject({
      players: ['Javier Salinas', 'Alejandro Rodriguez'],
      score: 'W.O.'
    });
  });
});

describe('adminPair', () => {
  it('defaults to the latest month, the admin division and the admin', () => {
    expect(adminPair(months, {}, 'Javier')).toEqual({
      month: 'Noviembre',
      division: '2',
      player1: 'Javier',
      player2: 'Dani'
    });
  });

  it('keeps a valid choice', () => {
    expect(
      adminPair(
        months,
        { month: 'Noviembre', division: '1', player1: 'Bea', player2: 'Ana' },
        'Javier'
      )
    ).toEqual({
      month: 'Noviembre',
      division: '1',
      player1: 'Bea',
      player2: 'Ana'
    });
  });

  it('replaces players who are not in the chosen division', () => {
    expect(
      adminPair(
        months,
        { month: 'Noviembre', division: '1', player1: 'Dani', player2: 'Eva' },
        'Javier'
      )
    ).toEqual({
      month: 'Noviembre',
      division: '1',
      player1: 'Ana',
      player2: 'Bea'
    });
  });

  it('never pairs a player with themselves', () => {
    expect(
      adminPair(
        months,
        { division: '1', player1: 'Bea', player2: 'Bea' },
        'Javier'
      )
    ).toMatchObject({ player1: 'Bea', player2: 'Ana' });
  });

  it('has nothing to offer without months', () => {
    expect(adminPair([], {}, 'Javier')).toBeUndefined();
  });
});

describe('pairResult', () => {
  it('loads the result of the pair from the first player view', () => {
    expect(
      pairResult(months, {
        month: 'Noviembre',
        division: '1',
        player1: 'Ana',
        player2: 'Bea'
      })
    ).toEqual({
      games1: 8,
      games2: 9,
      tiebreak1: 8,
      tiebreak2: 10,
      walkover: false,
      date: '2026-11-20'
    });
  });

  it('has none for a pending match', () => {
    expect(
      pairResult(months, {
        month: 'Noviembre',
        division: '1',
        player1: 'Ana',
        player2: 'Carla'
      })
    ).toBeUndefined();
  });
});

describe('resultActions', () => {
  const season: Season = { id: '2026', months, current: true };
  const match = november.monthData[0].matches[0];
  const location = { season, month: 'Noviembre', division: '1', match };
  const result = {
    season: '2026',
    month: 'Noviembre',
    division: '1',
    player1: 'Bea',
    player2: 'Ana'
  };

  it('lets either player disagree with their match of the current month, but not edit it', () => {
    expect(resultActions({ name: 'Ana', admin: false }, location)).toEqual({
      result,
      label: 'contra Bea',
      dispute: true
    });
    expect(resultActions({ name: 'Bea', admin: false }, location)).toEqual({
      result,
      label: 'contra Ana',
      dispute: true
    });
  });

  it('gives nothing to someone who cannot edit nor disagree', () => {
    expect(resultActions(undefined, location)).toBeUndefined();
    expect(
      resultActions({ name: 'Carla', admin: false }, location)
    ).toBeUndefined();
    expect(
      resultActions(
        { name: 'Bea', admin: false },
        {
          ...location,
          month: 'Octubre',
          match: october.monthData[0].matches[0]
        }
      )
    ).toBeUndefined();
  });

  it('lets the admin edit any match with the pair preselected', () => {
    expect(resultActions({ name: 'Javier', admin: true }, location)).toEqual({
      result,
      editHref: '/registrar?mes=Noviembre&div=1&jugador=Bea&rival=Ana',
      label: 'de Bea contra Ana',
      dispute: false
    });
  });

  it('lets the admin correct his own match instead of disagreeing', () => {
    expect(
      resultActions(
        { name: 'Javier', admin: true },
        {
          ...location,
          match: { player1: 'Eva', player2: 'Javier', score: '9-2' }
        }
      )
    ).toMatchObject({
      editHref: '/registrar?mes=Noviembre&div=1&jugador=Javier&rival=Eva',
      label: 'contra Eva',
      dispute: false
    });
  });
});

describe('pairMatch', () => {
  it('finds the match of the pair in either order', () => {
    expect(
      pairMatch(months, {
        month: 'Noviembre',
        division: '1',
        player1: 'Ana',
        player2: 'Bea'
      })
    ).toBe(november.monthData[0].matches[0]);
  });

  it('has none for a pending match', () => {
    expect(
      pairMatch(months, {
        month: 'Noviembre',
        division: '1',
        player1: 'Ana',
        player2: 'Carla'
      })
    ).toBeUndefined();
  });
});
