'use server';

import { updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { isIsoDate } from '@/league/dates';
import {
  applyResult,
  disputeResult as putUnderReview,
  findMatch,
  MatchKey,
  removeResult,
  resolveDispute as acceptResult,
  ResultError,
  ResultInput
} from '@/league/results';
import {
  formatScore,
  ScoreErrorCode,
  ScoreInput,
  validateScore
} from '@/league/score';
import { League, Result, User } from '@/league/types';
import { CURRENT_SEASON_ID } from '@/server/history';
import { getCurrentUser } from '@/server/session';
import { Commit, getLeagueStore, LEAGUE_TAG } from '@/server/store';
import { ActionState, failure, ResultField } from './state';

const SIGNED_OUT = 'Tienes que entrar';
const MISSING_MATCH = 'Faltan datos del partido';
const SEASON_CLOSED = 'Esa temporada ya está cerrada';
const NOT_YOURS = 'Solo puedes registrar tus partidos';
const INVALID_DATE = 'Fecha no válida';

const SCORE_FIELD: Record<ScoreErrorCode, ResultField> = {
  games_out_of_range: 'games',
  no_winner: 'games',
  tiebreak_required: 'tiebreak',
  tiebreak_not_allowed: 'tiebreak',
  invalid_tiebreak: 'tiebreak',
  invalid_walkover: 'walkover'
};

export async function saveResult(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return failure(SIGNED_OUT);
  const key = readMatchKey(formData, user.admin ? undefined : user.name);
  if (!key) return failure(MISSING_MATCH);
  if (key.season !== CURRENT_SEASON_ID) return failure(SEASON_CLOSED);
  if (!user.admin && key.player1 !== user.name) return failure(NOT_YOURS);

  const score = readScore(formData);
  const scoreError = validateScore(score);
  if (scoreError)
    return failure(scoreError.message, {
      [SCORE_FIELD[scoreError.code]]: scoreError.message
    });
  const date = field(formData, 'date');
  if (date && !isIsoDate(date))
    return failure(INVALID_DATE, { date: INVALID_DATE });

  const input: ResultInput = { ...key, score, ...(date && { date }) };
  const saved = await write(
    (league) => applyResult(league, input, user),
    `Add result: ${key.player1} ${formatScore(score)} ${key.player2} ${where(key)}`,
    user
  );
  if (saved) return saved;
  const home = new URLSearchParams({
    t: key.season,
    mes: key.month,
    div: key.division,
    guardado: '1'
  });
  redirect(`/?${home}`);
}

export async function deleteResult(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return failure(SIGNED_OUT);
  const key = readMatchKey(formData);
  if (!key) return failure(MISSING_MATCH);
  if (key.season !== CURRENT_SEASON_ID) return failure(SEASON_CLOSED);

  return (
    (await write(
      (league) => removeResult(league, key, user),
      `Remove result: ${key.player1} vs ${key.player2} ${where(key)}`,
      user
    )) ?? { ok: true }
  );
}

export async function disputeResult(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return failure(SIGNED_OUT);
  const key = readMatchKey(formData);
  if (!key) return failure(MISSING_MATCH);
  if (key.season !== CURRENT_SEASON_ID) return failure(SEASON_CLOSED);

  const comment = field(formData, 'comment') ?? '';
  return (
    (await write(
      (league) => putUnderReview(league, key, user, comment),
      (league) => `Dispute: ${summary(league, key)} by ${user.name}`,
      user
    )) ?? { ok: true }
  );
}

export async function resolveDispute(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return failure(SIGNED_OUT);
  const key = readMatchKey(formData);
  if (!key) return failure(MISSING_MATCH);
  if (key.season !== CURRENT_SEASON_ID) return failure(SEASON_CLOSED);

  return (
    (await write(
      (league) => acceptResult(league, key, user),
      (league) => `Resolve dispute: ${summary(league, key)}`,
      user
    )) ?? { ok: true }
  );
}

type SeasonMatchKey = MatchKey & { season: string };

const write = async (
  change: (league: League) => Result<League, ResultError>,
  message: Commit['message'],
  user: User
): Promise<ActionState> => {
  const written = await getLeagueStore().update(change, {
    message,
    author: { name: user.name }
  });
  if (!written.ok) return failure(written.error.message);
  updateTag(LEAGUE_TAG);
  return undefined;
};

const readMatchKey = (
  formData: FormData,
  defaultPlayer1?: string
): SeasonMatchKey | undefined => {
  const [season, month, division, player1, player2] = [
    'season',
    'month',
    'division',
    'player1',
    'player2'
  ].map((name) => field(formData, name));
  const firstPlayer = player1 ?? defaultPlayer1;
  return season && month && division && firstPlayer && player2
    ? { season, month, division, player1: firstPlayer, player2 }
    : undefined;
};

const readScore = (formData: FormData): ScoreInput => {
  const count = (name: string) => {
    const value = field(formData, name);
    return value !== undefined && /^\d+$/.test(value) ? Number(value) : NaN;
  };
  const hasTiebreak = ['tiebreak1', 'tiebreak2'].some((name) =>
    field(formData, name)
  );
  return {
    games: { player1: count('games1'), player2: count('games2') },
    ...(hasTiebreak && {
      tiebreak: { player1: count('tiebreak1'), player2: count('tiebreak2') }
    }),
    walkover: ['on', 'true'].includes(field(formData, 'walkover') ?? '')
  };
};

const field = (formData: FormData, name: string): string | undefined => {
  const value = formData.get(name);
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
};

const where = ({ month, division }: MatchKey) => `(${month}, div ${division})`;

const summary = (league: League, key: MatchKey) => {
  const { player1, score, player2 } = findMatch(league, key)?.match ?? {
    ...key,
    score: '?'
  };
  return `${player1} ${score} ${player2} ${where(key)}`;
};
