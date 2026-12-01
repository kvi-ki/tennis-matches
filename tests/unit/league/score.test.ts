import {
  formatScore,
  parseScore,
  ScoreInput,
  validateScore
} from '@/league/score';

describe('parseScore', () => {
  it('reads a straight win of player1', () => {
    expect(parseScore('9-6')).toEqual({
      games: { player1: 9, player2: 6 },
      walkover: false,
      winner: 'player1'
    });
  });

  it('reads a win of player2', () => {
    expect(parseScore('4-9')?.winner).toBe('player2');
  });

  it.each([
    ['7-5', 'player1'],
    ['2-0', 'player1'],
    ['10-9', 'player1'],
    ['8-10', 'player2'],
    ['11-9', 'player1'],
    ['9-8', 'player1'],
    ['8-9', 'player2']
  ])('reads %s, a match cut by time, as played', (score, winner) => {
    expect(parseScore(score)).toMatchObject({ winner, walkover: false });
    expect(parseScore(score)).not.toHaveProperty('tiebreak');
  });

  it('reads the tie-break of a 9-8', () => {
    expect(parseScore('8-9 - (8-10)')).toEqual({
      games: { player1: 8, player2: 9 },
      tiebreak: { player1: 8, player2: 10 },
      walkover: false,
      winner: 'player2'
    });
  });

  it('reads a long tie-break', () => {
    expect(parseScore('9-8 - (14-12)')?.tiebreak).toEqual({
      player1: 14,
      player2: 12
    });
  });

  it.each([
    ['0-3 - WO', 'player2'],
    ['0-1 - WO', 'player2'],
    ['0-9 - WO', 'player2'],
    ['9-0 - WO', 'player1']
  ])('reads the walkover %s with its games', (score, winner) => {
    expect(parseScore(score)).toEqual({
      games: expect.any(Object),
      walkover: true,
      winner
    });
  });

  it.each([
    ['empty', ''],
    ['a tie', '5-5'],
    ['a tied walkover', '0-0 - WO'],
    ['not a score', 'abc'],
    ['a walkover in parentheses', '0-3 - (WO)'],
    ['a lowercase walkover', '0-3 - wo'],
    ['an abandono', '6-5 - (abandono)'],
    ['a tie-break without its closing parenthesis', '9-8 - (14-12'],
    ['a tie-break without parentheses', '9-8 - 10-8'],
    ['a tie-break outside 9-8', '9-6 - (10-8)'],
    ['a tie-break after 10-9', '10-9 - (10-8)'],
    ['16 games', '16-2'],
    ['a tie-break won by the loser of the match', '9-8 - (8-10)'],
    ['a tie-break won by one point', '9-8 - (10-9)'],
    ['an unknown note', '9-6 - (lluvia)'],
    ['extra spaces', '9-8  -  (10-8)'],
    ['no spaces around the dash', '9-8-(10-8)'],
    ['surrounding spaces', ' 9-6 '],
    ['leading zeros', '09-6'],
    [
      'a tie-break beyond safe integers',
      '9-8 - (9007199254740994-9007199254740993)'
    ]
  ])('rejects %s', (_, score) => {
    expect(parseScore(score)).toBeUndefined();
  });
});

describe('formatScore', () => {
  it('writes a straight score', () => {
    expect(formatScore({ games: { player1: 9, player2: 6 } })).toBe('9-6');
  });

  it('writes the tie-break after a 9-8', () => {
    expect(
      formatScore({
        games: { player1: 9, player2: 8 },
        tiebreak: { player1: 10, player2: 8 }
      })
    ).toBe('9-8 - (10-8)');
  });

  it('writes a walkover', () => {
    expect(
      formatScore({ games: { player1: 0, player2: 3 }, walkover: true })
    ).toBe('0-3 - WO');
  });

  it.each([
    '9-6',
    '7-5',
    '10-9',
    '9-8',
    '9-8 - (10-8)',
    '8-9 - (5-10)',
    '9-0 - WO',
    '0-3 - WO'
  ])('round-trips %s through parseScore', (score) => {
    expect(formatScore(parseScore(score)!)).toBe(score);
  });
});

describe('validateScore', () => {
  const score = (
    player1: number,
    player2: number,
    extra: Partial<ScoreInput> = {}
  ): ScoreInput => ({ games: { player1, player2 }, ...extra });

  it.each([
    score(9, 0),
    score(6, 9),
    score(7, 5),
    score(1, 0),
    score(2, 0),
    score(9, 7),
    score(9, 8, { tiebreak: { player1: 10, player2: 8 } }),
    score(8, 9, { tiebreak: { player1: 12, player2: 14 } }),
    score(9, 0, { walkover: true }),
    score(0, 3, { walkover: true }),
    score(1, 0, { walkover: true }),
    score(9, 8, { walkover: true }),
    score(0, 9, { walkover: true })
  ])('accepts %j', (input) => {
    expect(validateScore(input)).toBeUndefined();
  });

  it.each<[string, ScoreInput, string]>([
    [
      '10-9, above the 9 games a match is played to',
      score(10, 9),
      'games_out_of_range'
    ],
    ['10-8', score(10, 8), 'games_out_of_range'],
    ['11-9', score(11, 9), 'games_out_of_range'],
    ['16 games', score(16, 2), 'games_out_of_range'],
    [
      'a walkover above 9 games',
      score(0, 10, { walkover: true }),
      'games_out_of_range'
    ],
    ['a negative game', score(9, -1), 'games_out_of_range'],
    ['a fractional game', score(9, 2.5), 'games_out_of_range'],
    ['9-9', score(9, 9), 'no_winner'],
    ['0-0', score(0, 0), 'no_winner'],
    ['a tied walkover', score(0, 0, { walkover: true }), 'no_winner'],
    ['a 9-8 without tie-break', score(9, 8), 'tiebreak_required'],
    ['an 8-9 without tie-break', score(8, 9), 'tiebreak_required'],
    [
      'a tie-break outside 9-8',
      score(9, 6, { tiebreak: { player1: 10, player2: 8 } }),
      'tiebreak_not_allowed'
    ],
    [
      'a tie-break beyond safe integers',
      score(9, 8, {
        tiebreak: { player1: 9007199254740994, player2: 9007199254740993 }
      }),
      'invalid_tiebreak'
    ],
    [
      'a tie-break won by the loser of the match',
      score(9, 8, { tiebreak: { player1: 8, player2: 10 } }),
      'invalid_tiebreak'
    ],
    [
      'a tie-break won by one point',
      score(9, 8, { tiebreak: { player1: 10, player2: 9 } }),
      'invalid_tiebreak'
    ],
    [
      'a walkover with tie-break',
      score(9, 8, { walkover: true, tiebreak: { player1: 10, player2: 0 } }),
      'invalid_walkover'
    ]
  ])('rejects %s', (_, input, code) => {
    expect(validateScore(input)?.code).toBe(code);
  });

  it.each<[ScoreInput, string]>([
    [score(10, 9), 'Los juegos van de 0 a 9'],
    [score(5, 5), 'El partido no puede acabar en empate'],
    [score(9, 8), 'El tie-break es obligatorio en 9-8'],
    [
      score(9, 6, { tiebreak: { player1: 10, player2: 8 } }),
      'Solo hay tie-break en 9-8'
    ],
    [
      score(9, 8, { tiebreak: { player1: 10, player2: 9 } }),
      'El tie-break lo gana el ganador del partido por 2 puntos o más'
    ],
    [
      score(9, 8, { walkover: true, tiebreak: { player1: 10, player2: 0 } }),
      'Un W.O. no lleva tie-break'
    ]
  ])('explains %j in Spanish', (input, message) => {
    expect(validateScore(input)?.message).toBe(message);
  });
});
