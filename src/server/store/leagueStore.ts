import { League, Result } from '@/league/types';

export type LeagueChange<E> = (league: League) => Result<League, E>;

export type Commit = {
  message: string | ((changed: League) => string);
  author?: { name: string };
};

export type StoreError = {
  code: 'conflict' | 'unavailable';
  message: string;
};

export interface LeagueStore {
  read(): Promise<League>;
  update<E>(
    change: LeagueChange<E>,
    commit: Commit
  ): Promise<Result<League, E | StoreError>>;
}

export const CONFLICT: StoreError = {
  code: 'conflict',
  message: 'Otra persona estaba guardando a la vez, inténtalo de nuevo'
};

export const UNAVAILABLE: StoreError = {
  code: 'unavailable',
  message: 'No se ha podido guardar, inténtalo de nuevo'
};

export const toJson = (league: League) => JSON.stringify(league, null, 2);
