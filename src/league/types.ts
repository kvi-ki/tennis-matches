export type Dispute = { by: string; date: string; comment?: string };

export type Match = {
  player1: string;
  player2: string;
  score: string;
  date?: string;
  reportedBy?: string;
  dispute?: Dispute;
};

export type Division = {
  division: string;
  players: string[];
  matches: Match[];
};

export type Month = {
  month: string;
  monthData: Division[];
};

export type League = Month[];

export type User = { name: string; admin: boolean };

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
