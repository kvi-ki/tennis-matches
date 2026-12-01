import { currentMonth, divisionOf, isBetween } from './league';
import { parseScore } from './score';
import { League } from './types';

export const pendingOpponents = (league: League, player: string): string[] => {
  const month = currentMonth(league);
  const division = month && divisionOf(month, player);
  if (!division) return [];

  const played = (opponent: string) =>
    division.matches.some(
      (match) => isBetween(match, player, opponent) && parseScore(match.score)
    );
  return division.players.filter(
    (opponent) => opponent !== player && !played(opponent)
  );
};
