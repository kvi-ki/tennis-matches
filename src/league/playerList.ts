import { normalizePhone } from './phone';
import { parsePlayerAccount, PlayerAccount } from './players';
import { League } from './types';

export type PlayerList = {
  players: Map<string, PlayerAccount>;
  withoutPhone: number;
  problems: string[];
};

export const readPlayerList = (json: string): PlayerList => {
  const entries = parseList(json);
  if (!entries)
    return {
      players: new Map(),
      withoutPhone: 0,
      problems: ['Tiene que ser una lista [{name, phone, email?, admin?}]']
    };
  const players = new Map<string, PlayerAccount>();
  const namesByPhone = new Map<string, string[]>();
  const problems: string[] = [];
  let withoutPhone = 0;

  entries.forEach((entry, index) => {
    const account = parsePlayerAccount(entry);
    const phone = isRecord(entry) ? entry.phone : undefined;
    if (!account || typeof phone !== 'string') {
      problems.push(`Datos no válidos: ${labelOf(entry, index)}`);
      return;
    }
    if (phone.trim() === '') {
      withoutPhone++;
      return;
    }
    const normalized = normalizePhone(phone);
    if (!normalized.ok) {
      problems.push(`Teléfono no válido: ${account.name}`);
      return;
    }
    const names = namesByPhone.get(normalized.value) ?? [];
    namesByPhone.set(normalized.value, [...names, account.name]);
    if (names.length === 0) players.set(normalized.value, account);
  });

  for (const names of namesByPhone.values())
    if (names.length > 1)
      problems.push(`Teléfono repetido: ${names.join(', ')}`);

  return { players, withoutPhone, problems };
};

export const toPlayersEnv = (players: Map<string, PlayerAccount>): string =>
  JSON.stringify(
    Object.fromEntries(
      [...players].map(([phone, { name, email, admin }]) => [
        phone,
        { name, ...(email && { email }), ...(admin && { admin }) }
      ])
    )
  );

export const namesNotInLeague = (
  players: Map<string, PlayerAccount>,
  seasons: League[]
): string[] => {
  const inLeague = new Set(
    seasons.flatMap((months) =>
      months.flatMap((month) =>
        month.monthData.flatMap((division) => division.players)
      )
    )
  );
  return [...players.values()]
    .map((player) => player.name)
    .filter((name) => !inLeague.has(name));
};

const parseList = (json: string): unknown[] | undefined => {
  try {
    const list = JSON.parse(json);
    return Array.isArray(list) ? list : undefined;
  } catch {
    return undefined;
  }
};

const labelOf = (entry: unknown, index: number) =>
  isRecord(entry) && typeof entry.name === 'string' && entry.name.trim()
    ? entry.name
    : `#${index + 1}`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
