import { sideOf } from './league';
import { opponent, parseScore } from './score';
import { Division } from './types';

export type StandingRow = {
  name: string;
  pts: number;
  pj: number;
  pg: number;
  pp: number;
  jf: number;
  jc: number;
  dif: number;
};

const POINTS_PER_WIN = 3;
const POINTS_PER_LOSS = 1;

export const standings = (division: Division): StandingRow[] =>
  division.players
    .map((name) => rowFor(name, division))
    .sort((a, b) => b.pts - a.pts || b.dif - a.dif);

const rowFor = (name: string, division: Division): StandingRow => {
  const row = { name, pts: 0, pj: 0, pg: 0, pp: 0, jf: 0, jc: 0, dif: 0 };
  for (const match of division.matches) {
    const side = sideOf(match, name);
    const score = side && parseScore(match.score);
    if (!side || !score) continue;

    const won = score.winner === side;
    row.pj += 1;
    row.pg += won ? 1 : 0;
    row.pp += won ? 0 : 1;
    row.pts += won ? POINTS_PER_WIN : POINTS_PER_LOSS;
    row.jf += score.games[side];
    row.jc += score.games[opponent(side)];
  }
  return { ...row, dif: row.jf - row.jc };
};
