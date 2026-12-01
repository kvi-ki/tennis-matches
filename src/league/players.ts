import { normalizePhone } from './phone';

export type PlayerAccount = { name: string; email?: string; admin: boolean };

export const parsePlayers = (json: string): Map<string, PlayerAccount> => {
  const config = parseJson(json);
  if (!isRecord(config))
    throw invalidConfig(
      'tiene que ser un objeto {"teléfono": {name, email?, admin?}}'
    );

  const players = new Map<string, PlayerAccount>();
  const keyOf = new Map<string, string>();
  for (const [key, entry] of Object.entries(config)) {
    const phone = normalizePhone(key);
    if (!phone.ok) throw invalidConfig(`"${key}" no es un teléfono válido`);
    const previousKey = keyOf.get(phone.value);
    if (previousKey !== undefined)
      throw invalidConfig(
        `"${previousKey}" y "${key}" son el mismo teléfono (${phone.value})`
      );

    keyOf.set(phone.value, key);
    players.set(phone.value, toAccount(key, entry));
  }
  return players;
};

const toAccount = (key: string, entry: unknown): PlayerAccount => {
  const account = parsePlayerAccount(entry);
  if (!account)
    throw invalidConfig(
      `"${key}" necesita name (texto); email (texto) y admin (true/false) son opcionales`
    );
  return account;
};

export const parsePlayerAccount = (
  entry: unknown
): PlayerAccount | undefined => {
  if (
    !isRecord(entry) ||
    typeof entry.name !== 'string' ||
    entry.name.trim() === '' ||
    !['string', 'undefined'].includes(typeof entry.email) ||
    !['boolean', 'undefined'].includes(typeof entry.admin)
  )
    return undefined;
  const email = (entry.email as string | undefined)?.trim();
  return {
    name: entry.name,
    ...(email && { email }),
    admin: entry.admin === true
  };
};

const parseJson = (json: string): unknown => {
  try {
    return JSON.parse(json);
  } catch {
    throw invalidConfig('no es un JSON válido');
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const invalidConfig = (reason: string) => new Error(`PLAYERS: ${reason}`);
