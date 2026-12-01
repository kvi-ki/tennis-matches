import {
  describeMatch,
  divisionMatches,
  matchDate,
  reviewNote,
  scoreFor
} from '@/components/matchView';
import { League } from '@/league/types';
import data from '../../../public/leagueData.json';

const league: League = data;
const match = (score: string) => ({ player1: 'Ana', player2: 'Bea', score });

describe('describeMatch', () => {
  it('puts the winner first with the score from their side', () => {
    expect(describeMatch(match('3-9'))).toEqual({
      players: ['Bea', 'Ana'],
      winner: 'Bea',
      score: '9-3'
    });
  });

  it('shows the tie-break apart, from the winner side', () => {
    expect(describeMatch(match('8-9 - (8-10)'))).toEqual({
      players: ['Bea', 'Ana'],
      winner: 'Bea',
      score: '9-8',
      tiebreak: '(10-8)'
    });
  });

  it.each(['0-9 - WO', '0-3 - WO'])('shows %s as W.O.', (score) => {
    expect(describeMatch(match(score))).toEqual({
      players: ['Bea', 'Ana'],
      winner: 'Bea',
      score: 'W.O.'
    });
  });

  it.each([
    ['9-9', '9-9'],
    ['0-3 - (WO)', '0-3 - (WO)'],
    ['6-5 - (abandono)', '6-5 - (abandono)'],
    ['', '—']
  ])(
    'keeps the order and shows %p as is when there is no valid result',
    (score, shown) => {
      expect(describeMatch(match(score))).toEqual({
        players: ['Ana', 'Bea'],
        score: shown
      });
    }
  );
});

describe('matchDate', () => {
  it('shows the date as dd/mm/yyyy', () => {
    expect(
      matchDate({ ...match('9-1'), date: '2026-11-27' }, 'Noviembre')
    ).toBe('27/11/2026');
  });

  it('shows the month when the match has no valid date', () => {
    expect(matchDate(match('9-1'), 'Noviembre')).toBe('Noviembre');
    expect(matchDate({ ...match('9-1'), date: 'ayer' }, 'Noviembre')).toBe(
      'Noviembre'
    );
  });
});

describe('divisionMatches', () => {
  it('lists the latest matches of the division first', () => {
    const november = league[league.length - 1];
    const group = divisionMatches({
      season: { id: '2026', months: league, current: true },
      month: november,
      division: november.monthData[0]
    });

    expect(group.season).toBe('2026');
    expect(group.month).toBe('Noviembre');
    expect(group.division).toBe('1');
    expect(group.matches).toEqual([...november.monthData[0].matches].reverse());
  });
});

describe('scoreFor', () => {
  it('shows the score and the tie-break from the player side', () => {
    expect(scoreFor(match('9-8 - (10-8)'), 'Bea')).toEqual({
      score: '8-9',
      tiebreak: '(8-10)'
    });
    expect(scoreFor(match('9-8 - (10-8)'), 'Ana')).toEqual({
      score: '9-8',
      tiebreak: '(10-8)'
    });
  });

  it('shows W.O. for walkovers and the raw score when it is not valid', () => {
    expect(scoreFor(match('0-9 - WO'), 'Ana')).toEqual({ score: 'W.O.' });
    expect(scoreFor(match('6-5 - (abandono)'), 'Ana')).toEqual({
      score: '6-5 - (abandono)'
    });
  });
});

describe('reviewNote', () => {
  it('says who disagrees and what they said', () => {
    expect(
      reviewNote({ by: 'Bea', date: '2026-12-01', comment: 'Fue 9-7' })
    ).toBe('Bea: Fue 9-7');
  });

  it('says who disagrees when there is no comment', () => {
    expect(reviewNote({ by: 'Bea', date: '2026-12-01' })).toBe(
      'Bea no está de acuerdo'
    );
  });
});
