import {
  canDispute,
  canEdit,
  disputes,
  formContext,
  resultPrefill
} from '@/league/resultForm';
import { Season } from '@/league/seasons';
import { League, Match, User } from '@/league/types';

const october: League[number] = {
  month: 'Octubre',
  monthData: [
    {
      division: '1',
      players: ['Ana', 'Bea'],
      matches: [{ player1: 'Ana', player2: 'Bea', score: '9-3' }]
    }
  ]
};

const november: League[number] = {
  month: 'Noviembre',
  monthData: [
    {
      division: '1',
      players: ['Ana', 'Bea', 'Carla', 'Dani'],
      matches: [
        {
          player1: 'Bea',
          player2: 'Ana',
          score: '9-8 - (10-8)',
          date: '2026-11-20'
        },
        { player1: 'Ana', player2: 'Dani', score: '¿?' }
      ]
    },
    { division: '2', players: ['Eva', 'Fran'], matches: [] }
  ]
};

const archived: Season = { id: '2025', months: [november], current: false };
const current: Season = {
  id: '2026',
  months: [october, november],
  current: true
};
const seasons = [archived, current];

const ana: User = { name: 'Ana', admin: false };
const admin: User = { name: 'Javier', admin: true };

describe('formContext', () => {
  it('offers a player only the rivals they have no result with yet', () => {
    expect(formContext(ana, seasons)).toEqual({
      season: '2026',
      month: 'Noviembre',
      division: '1',
      rivals: [{ name: 'Carla', pending: true }]
    });
  });

  it('offers the admin who plays every rival, pending first, with their results', () => {
    expect(formContext({ name: 'Bea', admin: true }, seasons)).toEqual({
      season: '2026',
      month: 'Noviembre',
      division: '1',
      rivals: [
        { name: 'Carla', pending: true },
        { name: 'Dani', pending: true },
        {
          name: 'Ana',
          pending: false,
          result: {
            games1: 9,
            games2: 8,
            tiebreak1: 10,
            tiebreak2: 8,
            walkover: false,
            date: '2026-11-20'
          }
        }
      ],
      months: [october, november]
    });
  });

  it('gives a player who does not play this month no division nor rivals', () => {
    expect(formContext({ name: 'Zoe', admin: false }, seasons)).toEqual({
      season: '2026',
      month: 'Noviembre',
      rivals: []
    });
  });

  it('gives the admin every month of the current season too', () => {
    expect(formContext(admin, seasons)).toEqual({
      season: '2026',
      month: 'Noviembre',
      rivals: [],
      months: [october, november]
    });
  });

  it('has nothing to record without a current season with months', () => {
    expect(formContext(ana, [archived])).toBeUndefined();
    expect(
      formContext(ana, [{ id: '2027', months: [], current: true }])
    ).toBeUndefined();
  });
});

describe('resultPrefill', () => {
  it('turns the score around for the second player', () => {
    const match: Match = { player1: 'Ana', player2: 'Bea', score: '9-3' };

    expect(resultPrefill(match, 'Bea')).toEqual({
      games1: 3,
      games2: 9,
      walkover: false
    });
  });

  it('keeps a walkover', () => {
    const match: Match = { player1: 'Ana', player2: 'Bea', score: '9-0 - WO' };

    expect(resultPrefill(match, 'Ana')).toEqual({
      games1: 9,
      games2: 0,
      walkover: true
    });
  });

  it('has nothing to prefill from an unreadable score or another player', () => {
    const match: Match = { player1: 'Ana', player2: 'Bea', score: '¿?' };

    expect(resultPrefill(match, 'Ana')).toBeUndefined();
    expect(resultPrefill({ ...match, score: '9-3' }, 'Carla')).toBeUndefined();
  });
});

describe('canEdit', () => {
  const match: Match = {
    player1: 'Bea',
    player2: 'Ana',
    score: '9-8 - (10-8)'
  };

  it('lets the admin edit any month of the current season only', () => {
    expect(canEdit(admin, { season: current, month: 'Octubre', match })).toBe(
      true
    );
    expect(
      canEdit(admin, { season: archived, month: 'Noviembre', match })
    ).toBe(false);
  });

  it('does not let a player edit, not even their own match of the current month', () => {
    expect(canEdit(ana, { season: current, month: 'Noviembre', match })).toBe(
      false
    );
  });

  it('does not let anybody edit without a session', () => {
    expect(
      canEdit(undefined, { season: current, month: 'Noviembre', match })
    ).toBe(false);
  });
});

describe('canDispute', () => {
  const match: Match = {
    player1: 'Bea',
    player2: 'Ana',
    score: '9-8 - (10-8)'
  };

  it('lets either player put their match of the current month under review', () => {
    for (const name of ['Ana', 'Bea'])
      expect(
        canDispute(
          { name, admin: false },
          { season: current, month: 'Noviembre', match }
        )
      ).toBe(true);
  });

  it('lets the admin put under review only the matches he plays', () => {
    expect(
      canDispute(admin, { season: current, month: 'Noviembre', match })
    ).toBe(false);
    expect(
      canDispute(
        { name: 'Ana', admin: true },
        { season: current, month: 'Noviembre', match }
      )
    ).toBe(true);
  });

  it('does not let anybody review other matches, past months, archived seasons or without a session', () => {
    expect(
      canDispute(
        { name: 'Carla', admin: false },
        { season: current, month: 'Noviembre', match }
      )
    ).toBe(false);
    expect(canDispute(ana, { season: current, month: 'Octubre', match })).toBe(
      false
    );
    expect(
      canDispute(ana, { season: archived, month: 'Noviembre', match })
    ).toBe(false);
    expect(
      canDispute(undefined, { season: current, month: 'Noviembre', match })
    ).toBe(false);
  });
});

describe('disputes', () => {
  const underReview = (
    player1: string,
    player2: string,
    date: string
  ): Match => ({
    player1,
    player2,
    score: '9-1',
    dispute: { by: player2, date }
  });

  it('lists the results under review of the current season, oldest first', () => {
    const late = underReview('Ana', 'Bea', '2026-11-22');
    const early = underReview('Eva', 'Fran', '2026-11-03');
    const october2 = underReview('Ana', 'Bea', '2026-11-03');
    const season: Season = {
      id: '2026',
      current: true,
      months: [
        {
          ...october,
          monthData: [{ ...october.monthData[0], matches: [october2] }]
        },
        {
          month: 'Noviembre',
          monthData: [
            {
              division: '1',
              players: ['Ana', 'Bea', 'Carla'],
              matches: [
                late,
                { player1: 'Ana', player2: 'Carla', score: '9-0' }
              ]
            },
            { division: '2', players: ['Eva', 'Fran'], matches: [early] }
          ]
        }
      ]
    };
    const old: Season = { ...archived, months: [{ ...season.months[1] }] };

    expect(disputes([old, season])).toEqual([
      { season: '2026', month: 'Octubre', division: '1', match: october2 },
      { season: '2026', month: 'Noviembre', division: '2', match: early },
      { season: '2026', month: 'Noviembre', division: '1', match: late }
    ]);
  });

  it('has none without results under review', () => {
    expect(disputes(seasons)).toEqual([]);
  });
});
