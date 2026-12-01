import { Division, Month } from './types';

export type Movement = 'up' | 'down';

export const movement = (
  month: Month,
  division: Division,
  position: number
): Movement | undefined => {
  const size = division.players.length;
  if (size < 2) return undefined;

  const numbers = month.monthData.map((d) => Number(d.division));
  const number = Number(division.division);
  if (position === 1 && number > Math.min(...numbers)) return 'up';
  if (position === size && number < Math.max(...numbers)) return 'down';
  return undefined;
};
