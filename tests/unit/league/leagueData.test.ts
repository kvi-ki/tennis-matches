import { parseScore } from '@/league/score';
import { League } from '@/league/types';
import data from '../../../public/leagueData.json';

const league: League = data;

const everyMatch = league.flatMap(({ month, monthData }) =>
  monthData.flatMap((division) =>
    division.matches.map((match) => ({ month, division, match }))
  )
);

const describeMatch = ({ month, division, match }: (typeof everyMatch)[0]) =>
  `${month} div ${division.division}: ${match.player1} vs ${match.player2} "${match.score}"`;

describe('public/leagueData.json', () => {
  it('has only valid scores', () => {
    const invalid = everyMatch
      .filter(({ match }) => !parseScore(match.score))
      .map(describeMatch);

    expect(invalid).toEqual([]);
  });

  it('has only matches between players of their division', () => {
    const outsiders = everyMatch
      .filter(
        ({ division, match }) =>
          !division.players.includes(match.player1) ||
          !division.players.includes(match.player2)
      )
      .map(describeMatch);

    expect(outsiders).toEqual([]);
  });
});
