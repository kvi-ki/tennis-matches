import { divisionOf, isBetween, sideOf } from '@/league/league';
import {
  canDispute,
  canEdit,
  ResultPrefill,
  resultPrefill
} from '@/league/resultForm';
import {
  formatScore,
  Games,
  MAX_GAMES_NEW,
  opponent,
  ScoreInput
} from '@/league/score';
import { Season } from '@/league/seasons';
import { Match, Month, User } from '@/league/types';
import { describeMatch, MatchView } from './matchView';
import { registerHref } from './navigation';

export type Pair = {
  month: string;
  division: string;
  player1: string;
  player2: string;
};

export type ResultKey = Pair & { season: string };

export type ScoreDraft = {
  games1?: number;
  games2?: number;
  tiebreak1: string;
  tiebreak2: string;
  walkover: boolean;
  date: string;
};

export type ResultActionsProps = {
  result: ResultKey;
  label: string;
  editHref?: string;
  dispute: boolean;
};

export const GAME_COUNTS = Array.from(
  { length: MAX_GAMES_NEW + 1 },
  (_, games) => games
);

export const outOfRangeScore = (prefill: ResultPrefill | undefined) =>
  prefill && Math.max(prefill.games1, prefill.games2) > MAX_GAMES_NEW
    ? `${prefill.games1}-${prefill.games2}`
    : undefined;

export const draftFrom = (
  prefill: ResultPrefill | undefined,
  today: string
): ScoreDraft => {
  const inRange = outOfRangeScore(prefill) ? undefined : prefill;
  return {
    games1: inRange?.games1,
    games2: inRange?.games2,
    tiebreak1: prefill?.tiebreak1?.toString() ?? '',
    tiebreak2: prefill?.tiebreak2?.toString() ?? '',
    walkover: prefill?.walkover ?? false,
    date: prefill?.date ?? today
  };
};

export const hasTiebreak = ({ games1, games2, walkover }: ScoreDraft) =>
  !walkover &&
  games1 !== undefined &&
  games2 !== undefined &&
  Math.max(games1, games2) === 9 &&
  Math.min(games1, games2) === 8;

export const previewOf = (
  draft: ScoreDraft,
  { player1, player2 }: Pick<Pair, 'player1' | 'player2'>
): MatchView | undefined => {
  const { games1, games2, walkover } = draft;
  if (games1 === undefined || games2 === undefined) return undefined;
  const games = { player1: games1, player2: games2 };
  const view = (score: ScoreInput) => {
    const described = describeMatch({
      player1,
      player2,
      score: formatScore(score)
    });
    return described.winner ? described : undefined;
  };
  const tiebreak = hasTiebreak(draft) ? pointsOf(draft) : undefined;
  return (tiebreak && view({ games, tiebreak })) || view({ games, walkover });
};

const pointsOf = ({ tiebreak1, tiebreak2 }: ScoreDraft): Games | undefined =>
  /^\d+$/.test(tiebreak1) && /^\d+$/.test(tiebreak2)
    ? { player1: Number(tiebreak1), player2: Number(tiebreak2) }
    : undefined;

export const adminPair = (
  months: Month[],
  wanted: Partial<Pair>,
  self: string
): Pair | undefined => {
  const month =
    months.find((candidate) => candidate.month === wanted.month) ??
    months[months.length - 1];
  const division =
    month?.monthData.find(
      (candidate) => candidate.division === wanted.division
    ) ??
    (month && divisionOf(month, self)) ??
    month?.monthData[0];
  if (!month || !division) return undefined;

  const { players } = division;
  const player1 =
    pick(wanted.player1, players) ??
    (players.includes(self) ? self : players[0]);
  const others = players.filter((name) => name !== player1);
  const player2 = pick(wanted.player2, others) ?? others[0];
  return player1 && player2
    ? { month: month.month, division: division.division, player1, player2 }
    : undefined;
};

const pick = (name: string | undefined, names: string[]) =>
  name !== undefined && names.includes(name) ? name : undefined;

export const pairMatch = (
  months: Month[],
  { month, division, player1, player2 }: Pair
): Match | undefined =>
  months
    .find((candidate) => candidate.month === month)
    ?.monthData.find((candidate) => candidate.division === division)
    ?.matches.find((candidate) => isBetween(candidate, player1, player2));

export const pairResult = (
  months: Month[],
  pair: Pair
): ResultPrefill | undefined => {
  const match = pairMatch(months, pair);
  return match && resultPrefill(match, pair.player1);
};

export const resultActions = (
  user: User | undefined,
  location: { season: Season; month: string; division: string; match: Match }
): ResultActionsProps | undefined => {
  if (!user) return undefined;
  const edit = canEdit(user, location);
  const dispute = !edit && canDispute(user, location);
  if (!edit && !dispute) return undefined;

  const { season, month, division, match } = location;
  const side = sideOf(match, user.name);
  const [player, rival] = side
    ? [user.name, match[opponent(side)]]
    : [match.player1, match.player2];
  return {
    result: {
      season: season.id,
      month,
      division,
      player1: match.player1,
      player2: match.player2
    },
    label: side ? `contra ${rival}` : `de ${player} contra ${rival}`,
    ...(edit && {
      editHref: registerHref({
        mes: month,
        div: division,
        jugador: player,
        rival
      })
    }),
    dispute
  };
};
