import { Side } from './score';
import { Division, League, Match, Month } from './types';

export const currentMonth = (league: League): Month | undefined =>
  league[league.length - 1];

export const divisionOf = (
  month: Month,
  player: string
): Division | undefined =>
  month.monthData.find((division) => division.players.includes(player));

export const isBetween = (match: Match, playerA: string, playerB: string) =>
  (match.player1 === playerA && match.player2 === playerB) ||
  (match.player1 === playerB && match.player2 === playerA);

export const sideOf = (match: Match, player: string): Side | undefined => {
  if (match.player1 === player) return 'player1';
  if (match.player2 === player) return 'player2';
  return undefined;
};
