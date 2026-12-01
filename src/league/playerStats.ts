import { sideOf } from './league';
import { opponent, parseScore } from './score';
import { currentSeason, Season } from './seasons';
import { standings } from './standings';
import { Division, Match } from './types';

export type StatsScope = 'season' | 'all';

export type Appearance = { seasonId: string; month: string; division: string };

export type PlayerSummary = {
  pj: number;
  pg: number;
  pp: number;
  winRate: number;
  jf: number;
  jc: number;
  dif: number;
};

export type TrajectoryRow = Appearance & {
  position: number;
  pg: number;
  pp: number;
  change: 'up' | 'down' | null;
};

export type HeadToHead = {
  opponent: string;
  pj: number;
  pg: number;
  pp: number;
};

export type PlayerMatch = Appearance & {
  match: Match;
  opponent: string;
  won: boolean;
  jf: number;
  jc: number;
};

export type Outcome = 'W' | 'L';

export type Streak = { result: Outcome; count: number };

export type Form = {
  last: Outcome[];
  current: Streak | undefined;
  bestWinStreak: number;
};

export type MonthlyRow = {
  seasonId: string;
  month: string;
  label: string;
  division: number;
  position: number;
  pg: number;
  pp: number;
  dif: number;
};

export type DivisionSummary = {
  first: number;
  last: number;
  ups: number;
  downs: number;
  changed: boolean;
};

export type PlayerStats = {
  latest: Appearance;
  summary: PlayerSummary;
  trajectory: TrajectoryRow[];
  headToHead: HeadToHead[];
  matches: PlayerMatch[];
  form: Form;
  monthly: MonthlyRow[];
  divisionSummary: DivisionSummary | undefined;
};

type Played = {
  season: Season;
  month: string;
  division: Division;
  divisions: Division[];
};

export const playerStats = (
  seasons: Season[],
  name: string,
  scope: StatsScope
): PlayerStats | undefined => {
  const played = playedBy(seasons, name);
  if (played.length === 0) return undefined;

  const current = currentSeason(seasons)?.id;
  const inScope = ({ seasonId }: Appearance) =>
    scope === 'all' || seasonId === current;
  const matches = played
    .flatMap((month) => matchesIn(month, name))
    .filter(inScope)
    .reverse();
  const monthly = played
    .filter((month) => inScope(appearanceOf(month)))
    .map((month) => monthlyRowOf(month, name));
  return {
    latest: appearanceOf(played[played.length - 1]),
    summary: summaryOf(matches),
    trajectory: trajectoryOf(played, name).filter(inScope).reverse(),
    headToHead: headToHeadOf(matches),
    matches,
    form: formOf(matches),
    monthly,
    divisionSummary: divisionSummaryOf(monthly)
  };
};

const playedBy = (seasons: Season[], name: string): Played[] =>
  seasons.flatMap((season) =>
    season.months.flatMap((month) => {
      const divisions = month.monthData.filter((division) =>
        division.players.includes(name)
      );
      if (divisions.length === 0) return [];
      return [
        { season, month: month.month, division: highest(divisions), divisions }
      ];
    })
  );

const highest = (divisions: Division[]) =>
  divisions.reduce((best, division) =>
    Number(division.division) < Number(best.division) ? division : best
  );

const appearanceOf = ({ season, month, division }: Played): Appearance => ({
  seasonId: season.id,
  month,
  division: division.division
});

const matchesIn = (played: Played, name: string): PlayerMatch[] =>
  played.divisions
    .flatMap((division) =>
      division.matches.map((match) => ({ division, match }))
    )
    .sort((a, b) => (a.match.date ?? '').localeCompare(b.match.date ?? ''))
    .flatMap(({ division, match }) => {
      const side = sideOf(match, name);
      const score = side && parseScore(match.score);
      if (!side || !score) return [];
      const other = opponent(side);
      return [
        {
          ...appearanceOf({ ...played, division }),
          match,
          opponent: match[other],
          won: score.winner === side,
          jf: score.games[side],
          jc: score.games[other]
        }
      ];
    });

const summaryOf = (matches: PlayerMatch[]): PlayerSummary => {
  const pg = matches.filter((match) => match.won).length;
  const jf = sum(matches.map((match) => match.jf));
  const jc = sum(matches.map((match) => match.jc));
  return {
    pj: matches.length,
    pg,
    pp: matches.length - pg,
    winRate: matches.length ? pg / matches.length : 0,
    jf,
    jc,
    dif: jf - jc
  };
};

const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);

const rowIn = (division: Division, name: string) =>
  standings(division).find((row) => row.name === name)!;

const positionIn = (division: Division, name: string) =>
  standings(division).findIndex((row) => row.name === name) + 1;

const recordOf = ({ divisions }: Played, name: string) => {
  const rows = divisions.map((division) => rowIn(division, name));
  return {
    pg: sum(rows.map(({ pg }) => pg)),
    pp: sum(rows.map(({ pp }) => pp)),
    dif: sum(rows.map(({ dif }) => dif))
  };
};

const trajectoryOf = (played: Played[], name: string): TrajectoryRow[] =>
  played.map((month, index) => {
    const { pg, pp } = recordOf(month, name);
    const previous = played[index - 1];
    return {
      ...appearanceOf(month),
      position: positionIn(month.division, name),
      pg,
      pp,
      change: previous ? changeBetween(previous.division, month.division) : null
    };
  });

const monthlyRowOf = (played: Played, name: string): MonthlyRow => ({
  seasonId: played.season.id,
  month: played.month,
  label: monthLabel(played.season.id, played.month),
  division: Number(played.division.division),
  position: positionIn(played.division, name),
  ...recordOf(played, name)
});

// Every Spanish month name starts with its usual three-letter abbreviation.
const monthLabel = (seasonId: string, month: string) =>
  `${month.slice(0, 3)} ${seasonId.slice(-2)}`;

const divisionSummaryOf = (
  monthly: MonthlyRow[]
): DivisionSummary | undefined => {
  if (monthly.length === 0) return undefined;
  const steps = monthly
    .slice(1)
    .map((row, index) => row.division - monthly[index].division);
  const ups = steps.filter((step) => step < 0).length;
  const downs = steps.filter((step) => step > 0).length;
  return {
    first: monthly[0].division,
    last: monthly[monthly.length - 1].division,
    ups,
    downs,
    changed: ups + downs > 0
  };
};

const FORM_LENGTH = 10;

const formOf = (newestFirst: PlayerMatch[]): Form => {
  const outcomes = newestFirst
    .map(({ won }): Outcome => (won ? 'W' : 'L'))
    .reverse();
  const streaks = streaksOf(outcomes);
  const winStreaks = streaks.filter(({ result }) => result === 'W');
  return {
    last: outcomes.slice(-FORM_LENGTH),
    current: streaks[streaks.length - 1],
    bestWinStreak: Math.max(0, ...winStreaks.map(({ count }) => count))
  };
};

const streaksOf = (outcomes: Outcome[]): Streak[] =>
  outcomes.reduce<Streak[]>((streaks, result) => {
    const last = streaks[streaks.length - 1];
    return last?.result === result
      ? [...streaks.slice(0, -1), { result, count: last.count + 1 }]
      : [...streaks, { result, count: 1 }];
  }, []);

const changeBetween = (from: Division, to: Division) => {
  const step = Number(to.division) - Number(from.division);
  if (step < 0) return 'up';
  if (step > 0) return 'down';
  return null;
};

const headToHeadOf = (matches: PlayerMatch[]): HeadToHead[] => {
  const byOpponent = new Map<string, HeadToHead>();
  for (const { opponent, won } of matches) {
    const record = byOpponent.get(opponent) ?? {
      opponent,
      pj: 0,
      pg: 0,
      pp: 0
    };
    byOpponent.set(opponent, {
      opponent,
      pj: record.pj + 1,
      pg: record.pg + (won ? 1 : 0),
      pp: record.pp + (won ? 0 : 1)
    });
  }
  return [...byOpponent.values()].sort(
    (a, b) => b.pj - a.pj || a.opponent.localeCompare(b.opponent, 'es')
  );
};
