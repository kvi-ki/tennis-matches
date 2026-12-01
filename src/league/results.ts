import { todayInMadrid } from './dates';
import { currentMonth, isBetween, sideOf } from './league';
import { formatScore, ScoreInput, validateScore } from './score';
import { Division, League, Match, Result, User } from './types';

export type MatchKey = {
  month: string;
  division: string;
  player1: string;
  player2: string;
};

export type ResultInput = MatchKey & { score: ScoreInput; date?: string };

export type ResultErrorCode =
  | 'not_found'
  | 'forbidden'
  | 'month_closed'
  | 'invalid_score'
  | 'already_reported'
  | 'not_disputed';

export type ResultError = { code: ResultErrorCode; message: string };

type LeagueChange = Result<League, ResultError>;

export const MAX_COMMENT_LENGTH = 200;

const NO_RESULT = 'Ese partido no tiene resultado';

export const applyResult = (
  league: League,
  input: ResultInput,
  user: User,
  now: Date = new Date()
): LeagueChange => {
  const division = findDivision(league, input);
  if (!division || !hasBothPlayers(division, input))
    return failure(
      'not_found',
      'Los dos jugadores tienen que estar en esa división ese mes'
    );
  const denied = permissionError(league, input, user);
  if (denied) return { ok: false, error: denied };
  const existing = division.matches.find((m) =>
    isBetween(m, input.player1, input.player2)
  );
  if (existing && !user.admin)
    return failure(
      'already_reported',
      'Este partido ya tiene resultado. Si no estás de acuerdo, márcalo para revisión.'
    );
  const scoreError = validateScore(input.score);
  if (scoreError) return failure('invalid_score', scoreError.message);

  const reportedBy = existing ? existing.reportedBy : user.name;
  const match: Match = {
    player1: input.player1,
    player2: input.player2,
    score: formatScore(input.score),
    date: input.date ?? todayInMadrid(now),
    ...(reportedBy && { reportedBy })
  };
  const matches = existing
    ? division.matches.map((m) => (m === existing ? match : m))
    : [...division.matches, match];
  return success(replaceMatches(league, input, matches));
};

export const removeResult = (
  league: League,
  key: MatchKey,
  user: User
): LeagueChange => {
  if (!user.admin)
    return failure('forbidden', 'Solo el admin puede borrar resultados');
  const found = findMatch(league, key);
  if (!found) return failure('not_found', NO_RESULT);

  const matches = found.division.matches.filter((m) => m !== found.match);
  return success(replaceMatches(league, key, matches));
};

export const disputeResult = (
  league: League,
  key: MatchKey,
  user: User,
  comment: string,
  now: Date = new Date()
): LeagueChange => {
  const found = findMatch(league, key);
  if (!found) return failure('not_found', NO_RESULT);
  if (!sideOf(found.match, user.name))
    return failure(
      'forbidden',
      'Solo los jugadores del partido pueden marcarlo para revisión'
    );
  if (currentMonth(league)?.month !== key.month)
    return failure(
      'month_closed',
      'Solo se pueden revisar resultados del mes en curso'
    );

  const said = Array.from(comment.trim()).slice(0, MAX_COMMENT_LENGTH).join('');
  return success(
    replaceMatch(league, key, found, {
      ...found.match,
      dispute: {
        by: user.name,
        date: todayInMadrid(now),
        ...(said && { comment: said })
      }
    })
  );
};

export const resolveDispute = (
  league: League,
  key: MatchKey,
  user: User
): LeagueChange => {
  if (!user.admin)
    return failure(
      'forbidden',
      'Solo el admin puede dar por bueno un resultado'
    );
  const found = findMatch(league, key);
  if (!found) return failure('not_found', NO_RESULT);
  if (!found.match.dispute)
    return failure('not_disputed', 'Ese partido no está en revisión');

  const { player1, player2, score, date, reportedBy } = found.match;
  return success(
    replaceMatch(league, key, found, {
      player1,
      player2,
      score,
      ...(date && { date }),
      ...(reportedBy && { reportedBy })
    })
  );
};

export const findMatch = (
  league: League,
  key: MatchKey
): { division: Division; match: Match } | undefined => {
  const division = findDivision(league, key);
  const match =
    division &&
    hasBothPlayers(division, key) &&
    division.matches.find((m) => isBetween(m, key.player1, key.player2));
  return match ? { division, match } : undefined;
};

const findDivision = (league: League, key: MatchKey): Division | undefined =>
  league
    .find((month) => month.month === key.month)
    ?.monthData.find((division) => division.division === key.division);

const hasBothPlayers = (division: Division, { player1, player2 }: MatchKey) =>
  player1 !== player2 &&
  division.players.includes(player1) &&
  division.players.includes(player2);

export const permissionError = (
  league: League,
  { month, player1, player2 }: Omit<MatchKey, 'division'>,
  user: User
): ResultError | undefined => {
  if (user.admin) return undefined;
  if (user.name !== player1 && user.name !== player2)
    return error(
      'forbidden',
      'Solo los jugadores del partido pueden cambiar su resultado'
    );
  if (currentMonth(league)?.month !== month)
    return error(
      'month_closed',
      'Solo se pueden cambiar resultados del mes en curso'
    );
  return undefined;
};

const replaceMatch = (
  league: League,
  key: MatchKey,
  { division, match }: { division: Division; match: Match },
  replacement: Match
): League =>
  replaceMatches(
    league,
    key,
    division.matches.map((m) => (m === match ? replacement : m))
  );

const replaceMatches = (
  league: League,
  key: MatchKey,
  matches: Match[]
): League =>
  league.map((month) =>
    month.month !== key.month
      ? month
      : {
          ...month,
          monthData: month.monthData.map((division) =>
            division.division === key.division
              ? { ...division, matches }
              : division
          )
        }
  );

const success = (league: League): LeagueChange => ({ ok: true, value: league });

const error = (code: ResultErrorCode, message: string): ResultError => ({
  code,
  message
});

const failure = (code: ResultErrorCode, message: string): LeagueChange => ({
  ok: false,
  error: error(code, message)
});
