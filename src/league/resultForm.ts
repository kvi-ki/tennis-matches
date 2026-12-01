import { currentMonth, divisionOf, isBetween, sideOf } from './league';
import { pendingOpponents } from './pending';
import { opponent, parseScore } from './score';
import { currentSeason, Season } from './seasons';
import { Dispute, Match, Month, User } from './types';

export type ResultPrefill = {
  games1: number;
  games2: number;
  tiebreak1?: number;
  tiebreak2?: number;
  walkover: boolean;
  date?: string;
};

export type Rival = { name: string; pending: boolean; result?: ResultPrefill };

export type ResultFormContext = {
  season: string;
  month: string;
  division?: string;
  rivals: Rival[];
  months?: Month[];
};

export type MatchLocation = { season: Season; month: string; match: Match };

export const formContext = (
  user: User,
  seasons: Season[]
): ResultFormContext | undefined => {
  const season = currentSeason(seasons);
  const month = season && currentMonth(season.months);
  if (!season || !month) return undefined;

  const division = divisionOf(month, user.name);
  const pending = pendingOpponents(season.months, user.name);
  const rival = (name: string): Rival => {
    const match = division?.matches.find((m) => isBetween(m, user.name, name));
    const result = match && resultPrefill(match, user.name);
    return { name, pending: pending.includes(name), ...(result && { result }) };
  };
  const hasResult = (name: string) =>
    !!division?.matches.some((m) => isBetween(m, user.name, name));
  const rivals = (division?.players ?? [])
    .filter((name) => name !== user.name)
    .filter((name) => user.admin || !hasResult(name))
    .map(rival)
    .sort((a, b) => Number(b.pending) - Number(a.pending));

  return {
    season: season.id,
    month: month.month,
    ...(division && { division: division.division }),
    rivals,
    ...(user.admin && { months: season.months })
  };
};

export const resultPrefill = (
  match: Match,
  player: string
): ResultPrefill | undefined => {
  const score = parseScore(match.score);
  const side = sideOf(match, player);
  if (!score || !side) return undefined;

  const other = opponent(side);
  const { games, tiebreak, walkover } = score;
  return {
    games1: games[side],
    games2: games[other],
    ...(tiebreak && { tiebreak1: tiebreak[side], tiebreak2: tiebreak[other] }),
    walkover,
    ...(match.date && { date: match.date })
  };
};

export const canEdit = (
  user: User | undefined,
  { season }: MatchLocation
): boolean => !!user?.admin && season.current;

export const canDispute = (
  user: User | undefined,
  { season, month, match }: MatchLocation
): boolean =>
  !!user &&
  season.current &&
  currentMonth(season.months)?.month === month &&
  !!sideOf(match, user.name);

type Disputed = Match & { dispute: Dispute };

export type DisputedMatch = {
  season: string;
  month: string;
  division: string;
  match: Disputed;
};

export const disputes = (seasons: Season[]): DisputedMatch[] => {
  const season = currentSeason(seasons);
  if (!season) return [];
  return season.months
    .flatMap(({ month, monthData }) =>
      monthData.flatMap(({ division, matches }) =>
        matches
          .filter(isDisputed)
          .map((match) => ({ season: season.id, month, division, match }))
      )
    )
    .sort((a, b) => a.match.dispute.date.localeCompare(b.match.dispute.date));
};

const isDisputed = (match: Match): match is Disputed => !!match.dispute;
