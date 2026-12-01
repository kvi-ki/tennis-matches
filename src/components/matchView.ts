import { sideOf } from '@/league/league';
import { opponent, ParsedScore, parseScore, Side } from '@/league/score';
import { Dispute, Match } from '@/league/types';
import { Selection } from './navigation';

export type MatchScore = { score: string; tiebreak?: string };

export type MatchView = MatchScore & {
  players: [string, string];
  winner?: string;
};

export type MatchGroup = {
  season: string;
  month: string;
  division: string;
  matches: Match[];
};

export const describeMatch = (match: Match): MatchView => {
  const parsed = parseScore(match.score);
  if (!parsed)
    return { players: [match.player1, match.player2], ...rawScore(match) };

  const winner = parsed.winner;
  return {
    players: [match[winner], match[opponent(winner)]],
    winner: match[winner],
    ...scoreFrom(parsed, winner)
  };
};

export const scoreFor = (match: Match, player: string): MatchScore => {
  const parsed = parseScore(match.score);
  const side = sideOf(match, player);
  return parsed && side ? scoreFrom(parsed, side) : rawScore(match);
};

const scoreFrom = (
  { games, tiebreak, walkover }: ParsedScore,
  side: Side
): MatchScore => {
  const other = opponent(side);
  return {
    score: walkover ? 'W.O.' : `${games[side]}-${games[other]}`,
    ...(tiebreak && { tiebreak: `(${tiebreak[side]}-${tiebreak[other]})` })
  };
};

const rawScore = (match: Match): MatchScore => ({
  score: match.score.trim() || '—'
});

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export const displayDate = (iso: string | undefined, fallback: string) => {
  const date = iso && ISO_DATE.exec(iso);
  return date ? `${date[3]}/${date[2]}/${date[1]}` : fallback;
};

export const matchDate = (match: Match, fallback: string) =>
  displayDate(match.date, fallback);

export const reviewNote = ({ by, comment }: Dispute) =>
  comment ? `${by}: ${comment}` : `${by} no está de acuerdo`;

export const divisionMatches = ({
  season,
  month,
  division
}: Selection): MatchGroup => ({
  season: season.id,
  month: month.month,
  division: division.division,
  matches: [...division.matches].reverse()
});
