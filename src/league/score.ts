export type Side = 'player1' | 'player2';

export type Games = { player1: number; player2: number };

export type ParsedScore = {
  games: Games;
  tiebreak?: Games;
  walkover: boolean;
  winner: Side;
};

export type ScoreInput = {
  games: Games;
  tiebreak?: Games;
  walkover?: boolean;
};

export const MAX_GAMES_NEW = 9;

const MAX_GAMES_PARSED = 15;

const scoreErrorMessages = {
  games_out_of_range: `Los juegos van de 0 a ${MAX_GAMES_NEW}`,
  no_winner: 'El partido no puede acabar en empate',
  tiebreak_required: 'El tie-break es obligatorio en 9-8',
  tiebreak_not_allowed: 'Solo hay tie-break en 9-8',
  invalid_tiebreak:
    'El tie-break lo gana el ganador del partido por 2 puntos o más',
  invalid_walkover: 'Un W.O. no lleva tie-break'
};

export type ScoreErrorCode = keyof typeof scoreErrorMessages;

export type ScoreError = { code: ScoreErrorCode; message: string };

const SCORE =
  /^(0|[1-9]\d*)-(0|[1-9]\d*)(?: - (?:(WO)|\((0|[1-9]\d*)-(0|[1-9]\d*)\)))?$/;

export const parseScore = (score: string): ParsedScore | undefined => {
  const match = SCORE.exec(score);
  if (!match) return undefined;
  const [, games1, games2, wo, tiebreak1, tiebreak2] = match;
  const games = { player1: Number(games1), player2: Number(games2) };
  const tiebreak =
    tiebreak1 === undefined
      ? undefined
      : { player1: Number(tiebreak1), player2: Number(tiebreak2) };
  const walkover = wo !== undefined;
  if (checkScore({ games, tiebreak, walkover }, MAX_GAMES_PARSED))
    return undefined;
  return {
    games,
    ...(tiebreak && { tiebreak }),
    walkover,
    winner: winnerOf(games)
  };
};

export const formatScore = ({ games, tiebreak, walkover }: ScoreInput) => {
  const base = `${games.player1}-${games.player2}`;
  if (walkover) return `${base} - WO`;
  if (tiebreak) return `${base} - (${tiebreak.player1}-${tiebreak.player2})`;
  return base;
};

export const validateScore = (input: ScoreInput): ScoreError | undefined => {
  const error = checkScore(input, MAX_GAMES_NEW);
  if (error) return error;
  const { games, tiebreak, walkover } = input;
  if (!walkover && !tiebreak && isNineEight(games))
    return scoreError('tiebreak_required');
  return undefined;
};

// Old results have bare 9-8s and games above 9, so new ones are held to stricter rules.
const checkScore = (
  { games, tiebreak, walkover }: ScoreInput,
  maxGames: number
): ScoreError | undefined => {
  const { player1, player2 } = games;
  if (![player1, player2].every((count) => isGameCount(count, maxGames)))
    return scoreError('games_out_of_range');
  if (player1 === player2) return scoreError('no_winner');
  if (!tiebreak) return undefined;
  if (walkover) return scoreError('invalid_walkover');
  if (!isNineEight(games)) return scoreError('tiebreak_not_allowed');
  if (!wonBy(tiebreak, winnerOf(games))) return scoreError('invalid_tiebreak');
  return undefined;
};

const isGameCount = (games: number, maxGames: number) =>
  Number.isSafeInteger(games) && games >= 0 && games <= maxGames;

const isNineEight = ({ player1, player2 }: Games) =>
  Math.max(player1, player2) === 9 && Math.min(player1, player2) === 8;

const winnerOf = (games: Games): Side =>
  games.player1 > games.player2 ? 'player1' : 'player2';

export const opponent = (side: Side): Side =>
  side === 'player1' ? 'player2' : 'player1';

const wonBy = (tiebreak: Games, side: Side) => {
  const loser = opponent(side);
  return (
    [tiebreak.player1, tiebreak.player2].every(Number.isSafeInteger) &&
    tiebreak[loser] >= 0 &&
    tiebreak[side] - tiebreak[loser] >= 2
  );
};

const scoreError = (code: ScoreErrorCode): ScoreError => ({
  code,
  message: scoreErrorMessages[code]
});
