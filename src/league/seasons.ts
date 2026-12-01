import { Month } from './types';

export type Season = { id: string; months: Month[]; current: boolean };

export const currentSeason = (seasons: Season[]): Season | undefined =>
  seasons.find((season) => season.current);
