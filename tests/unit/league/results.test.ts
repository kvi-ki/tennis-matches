import {
  applyResult,
  disputeResult,
  MatchKey,
  removeResult,
  resolveDispute,
  ResultInput
} from '@/league/results';
import { League, Match, User } from '@/league/types';

const disputed: Match = {
  player1: 'Ana',
  player2: 'Bea',
  score: '9-3',
  date: '2026-11-20',
  reportedBy: 'Ana',
  dispute: { by: 'Bea', date: '2026-11-21', comment: 'Fue 9-5' }
};

const league: League = [
  {
    month: 'Octubre',
    monthData: [
      {
        division: '1',
        players: ['Ana', 'Bea'],
        matches: [{ player1: 'Ana', player2: 'Bea', score: '9-3' }]
      }
    ]
  },
  {
    month: 'Noviembre',
    monthData: [
      {
        division: '1',
        players: ['Ana', 'Bea', 'Carla', 'Dani'],
        matches: [disputed, { player1: 'Carla', player2: 'Dani', score: '9-7' }]
      },
      {
        division: '2',
        players: ['Eva', 'Fran'],
        matches: [{ player1: 'Eva', player2: 'Zoe', score: '9-1' }]
      }
    ]
  }
];

const ana: User = { name: 'Ana', admin: false };
const bea: User = { name: 'Bea', admin: false };
const carla: User = { name: 'Carla', admin: false };
const admin: User = { name: 'Javier', admin: true };
const now = new Date('2026-11-24T18:30:00Z');

const result = (overrides: Partial<ResultInput> = {}): ResultInput => ({
  month: 'Noviembre',
  division: '1',
  player1: 'Carla',
  player2: 'Ana',
  score: { games: { player1: 9, player2: 6 } },
  ...overrides
});

const anaBea: MatchKey = {
  month: 'Noviembre',
  division: '1',
  player1: 'Bea',
  player2: 'Ana'
};

const carlaDani: MatchKey = {
  ...anaBea,
  player1: 'Dani',
  player2: 'Carla'
};

const matchesOf = (data: League, month: string, division: string) =>
  data
    .find((m) => m.month === month)!
    .monthData.find((d) => d.division === division)!.matches;

const novemberMatch = (data: League, index: number) =>
  matchesOf(data, 'Noviembre', '1')[index];

describe('applyResult', () => {
  it('adds a new result with the canonical score, today as date and who reported it', () => {
    const applied = applyResult(league, result(), carla, now);

    expect(applied.ok && novemberMatch(applied.value, 2)).toEqual({
      player1: 'Carla',
      player2: 'Ana',
      score: '9-6',
      date: '2026-11-24',
      reportedBy: 'Carla'
    });
  });

  it('dates the result with the day in Madrid, not in UTC', () => {
    const afterMidnightInMadrid = new Date('2026-11-30T23:30:00Z');

    const applied = applyResult(league, result(), carla, afterMidnightInMadrid);

    expect(applied.ok && novemberMatch(applied.value, 2).date).toBe(
      '2026-12-01'
    );
  });

  it('keeps the date chosen by the player', () => {
    const applied = applyResult(
      league,
      result({ date: '2026-11-20' }),
      carla,
      now
    );

    expect(applied.ok && novemberMatch(applied.value, 2).date).toBe(
      '2026-11-20'
    );
  });

  it('leaves the original league untouched', () => {
    const before = JSON.parse(JSON.stringify(league));

    applyResult(league, result(), carla, now);

    expect(league).toEqual(before);
  });

  it.each([
    ['the player who reported it', ana],
    ['the rival', bea]
  ])('does not let %s replace a result, in either order', (_, player) => {
    const applied = applyResult(
      league,
      result({ player1: player.name, player2: player === ana ? 'Bea' : 'Ana' }),
      player,
      now
    );

    expect(!applied.ok && applied.error).toEqual({
      code: 'already_reported',
      message:
        'Este partido ya tiene resultado. Si no estás de acuerdo, márcalo para revisión.'
    });
  });

  it('lets the admin correct a result in either order, keeping who reported it and resolving the dispute', () => {
    const applied = applyResult(
      league,
      result({
        player1: 'Bea',
        player2: 'Ana',
        score: {
          games: { player1: 9, player2: 8 },
          tiebreak: { player1: 10, player2: 7 }
        }
      }),
      admin,
      now
    );

    expect(applied.ok && novemberMatch(applied.value, 0)).toEqual({
      player1: 'Bea',
      player2: 'Ana',
      score: '9-8 - (10-7)',
      date: '2026-11-24',
      reportedBy: 'Ana'
    });
  });

  it('does not invent who reported an old result the admin corrects', () => {
    const applied = applyResult(
      league,
      result({ player1: 'Carla', player2: 'Dani' }),
      admin,
      now
    );

    expect(applied.ok && novemberMatch(applied.value, 1)).toEqual({
      player1: 'Carla',
      player2: 'Dani',
      score: '9-6',
      date: '2026-11-24'
    });
  });

  it('forbids a player who is not in the match', () => {
    const applied = applyResult(
      league,
      result(),
      { name: 'Dani', admin: false },
      now
    );

    expect(!applied.ok && applied.error.code).toBe('forbidden');
  });

  it('records the admin as who reported a result he adds', () => {
    const applied = applyResult(
      league,
      result({ player1: 'Bea', player2: 'Carla' }),
      admin,
      now
    );

    expect(applied.ok && novemberMatch(applied.value, 2).reportedBy).toBe(
      'Javier'
    );
  });

  it('lets the admin correct any match, also in a past month', () => {
    const applied = applyResult(
      league,
      result({ month: 'Octubre', player1: 'Bea', player2: 'Ana' }),
      admin,
      now
    );

    expect(applied.ok && matchesOf(applied.value, 'Octubre', '1')).toEqual([
      { player1: 'Bea', player2: 'Ana', score: '9-6', date: '2026-11-24' }
    ]);
  });

  it('rejects a player changing a past month', () => {
    const applied = applyResult(
      league,
      result({ month: 'Octubre', player1: 'Bea' }),
      ana,
      now
    );

    expect(!applied.ok && applied.error.code).toBe('month_closed');
  });

  it.each<[string, Partial<ResultInput>]>([
    ['an unknown month', { month: 'Diciembre' }],
    ['an unknown division', { division: '9' }],
    ['a player from another division', { player1: 'Eva' }],
    ['the same player twice', { player1: 'Ana' }]
  ])('does not find %s', (_, overrides) => {
    const applied = applyResult(league, result(overrides), admin, now);

    expect(!applied.ok && applied.error.code).toBe('not_found');
  });

  it('rejects an invalid score with the reason', () => {
    const applied = applyResult(
      league,
      result({ score: { games: { player1: 9, player2: 9 } } }),
      carla,
      now
    );

    expect(!applied.ok && applied.error).toEqual({
      code: 'invalid_score',
      message: 'El partido no puede acabar en empate'
    });
  });
});

describe('removeResult', () => {
  it('lets the admin remove the result of a pair, in either order', () => {
    const removed = removeResult(league, anaBea, admin);

    expect(removed.ok && matchesOf(removed.value, 'Noviembre', '1')).toEqual([
      { player1: 'Carla', player2: 'Dani', score: '9-7' }
    ]);
    expect(matchesOf(league, 'Noviembre', '1')).toHaveLength(2);
  });

  it('lets the admin remove from a past month', () => {
    const removed = removeResult(
      league,
      { ...anaBea, month: 'Octubre' },
      admin
    );

    expect(removed.ok && matchesOf(removed.value, 'Octubre', '1')).toEqual([]);
  });

  it.each([
    ['the player who reported it', ana],
    ['the rival', bea]
  ])('does not let %s remove a result', (_, player) => {
    const removed = removeResult(league, anaBea, player);

    expect(!removed.ok && removed.error).toEqual({
      code: 'forbidden',
      message: 'Solo el admin puede borrar resultados'
    });
  });

  it('does not find a pair without result', () => {
    const removed = removeResult(
      league,
      { ...anaBea, player1: 'Carla' },
      admin
    );

    expect(!removed.ok && removed.error.code).toBe('not_found');
  });

  it('does not find a match of a player who is no longer in the division', () => {
    const removed = removeResult(
      league,
      { ...anaBea, division: '2', player1: 'Eva', player2: 'Zoe' },
      admin
    );

    expect(!removed.ok && removed.error.code).toBe('not_found');
  });
});

describe('disputeResult', () => {
  it.each([
    ['the rival', 'Carla'],
    ['the player who reported it', 'Dani']
  ])('lets %s put a result under review', (_, name) => {
    const changed = disputeResult(
      league,
      carlaDani,
      { name, admin: false },
      '  Fue 9-5  ',
      now
    );

    expect(changed.ok && novemberMatch(changed.value, 1)).toEqual({
      player1: 'Carla',
      player2: 'Dani',
      score: '9-7',
      dispute: { by: name, date: '2026-11-24', comment: 'Fue 9-5' }
    });
  });

  it('does not need a comment', () => {
    const changed = disputeResult(league, carlaDani, carla, '   ', now);

    expect(changed.ok && novemberMatch(changed.value, 1).dispute).toEqual({
      by: 'Carla',
      date: '2026-11-24'
    });
  });

  it('cuts the comment at 200 characters', () => {
    const changed = disputeResult(
      league,
      carlaDani,
      carla,
      `${'a'.repeat(199)}éxtra`,
      now
    );

    expect(changed.ok && novemberMatch(changed.value, 1).dispute?.comment).toBe(
      `${'a'.repeat(199)}é`
    );
  });

  it('updates a result already under review', () => {
    const changed = disputeResult(league, anaBea, ana, 'Me equivoqué', now);

    expect(changed.ok && novemberMatch(changed.value, 0)).toEqual({
      ...disputed,
      dispute: { by: 'Ana', date: '2026-11-24', comment: 'Me equivoqué' }
    });
  });

  it('lets the admin put under review a match he plays', () => {
    const playing: League = [
      {
        month: 'Noviembre',
        monthData: [
          {
            division: '1',
            players: ['Javier', 'Ana'],
            matches: [{ player1: 'Ana', player2: 'Javier', score: '9-1' }]
          }
        ]
      }
    ];

    const changed = disputeResult(
      playing,
      { month: 'Noviembre', division: '1', player1: 'Javier', player2: 'Ana' },
      admin,
      '',
      now
    );

    expect(
      changed.ok && changed.value[0].monthData[0].matches[0].dispute
    ).toEqual({ by: 'Javier', date: '2026-11-24' });
  });

  it.each([
    ['another player', ana],
    ['the admin', admin]
  ])('forbids %s outside the match', (_, user) => {
    const changed = disputeResult(league, carlaDani, user, '', now);

    expect(!changed.ok && changed.error).toEqual({
      code: 'forbidden',
      message: 'Solo los jugadores del partido pueden marcarlo para revisión'
    });
  });

  it('rejects a past month', () => {
    const changed = disputeResult(
      league,
      { ...anaBea, month: 'Octubre' },
      ana,
      '',
      now
    );

    expect(!changed.ok && changed.error).toEqual({
      code: 'month_closed',
      message: 'Solo se pueden revisar resultados del mes en curso'
    });
  });

  it('does not find a pair without result', () => {
    const changed = disputeResult(
      league,
      { ...anaBea, player1: 'Carla' },
      ana,
      '',
      now
    );

    expect(!changed.ok && changed.error.code).toBe('not_found');
  });
});

describe('resolveDispute', () => {
  it('lets the admin accept the result and drop the dispute', () => {
    const resolved = resolveDispute(league, anaBea, admin);

    expect(resolved.ok && novemberMatch(resolved.value, 0)).toEqual({
      player1: 'Ana',
      player2: 'Bea',
      score: '9-3',
      date: '2026-11-20',
      reportedBy: 'Ana'
    });
  });

  it('forbids the players', () => {
    const resolved = resolveDispute(league, anaBea, ana);

    expect(!resolved.ok && resolved.error).toEqual({
      code: 'forbidden',
      message: 'Solo el admin puede dar por bueno un resultado'
    });
  });

  it('says when the result is not under review', () => {
    const resolved = resolveDispute(league, carlaDani, admin);

    expect(!resolved.ok && resolved.error).toEqual({
      code: 'not_disputed',
      message: 'Ese partido no está en revisión'
    });
  });

  it('does not find a pair without result', () => {
    const resolved = resolveDispute(
      league,
      { ...anaBea, player1: 'Carla' },
      admin
    );

    expect(!resolved.ok && resolved.error.code).toBe('not_found');
  });
});
