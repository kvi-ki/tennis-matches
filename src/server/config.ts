import 'server-only';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { readPlayerList } from '@/league/playerList';
import { parsePlayers, PlayerAccount } from '@/league/players';

export type PlayersSource = 'env' | 'file' | 'dev';

export type AuthConfig = {
  players: Map<string, PlayerAccount>;
  sessionSecret: string;
  playersSource: PlayersSource;
};

export const LOCAL_PLAYERS_FILE = '.data/players.json';

const REQUIRED_IN_PRODUCTION = ['PLAYERS', 'SESSION_SECRET'] as const;

const DEV_PLAYERS = JSON.stringify({
  '600000001': {
    name: 'Javier Salinas',
    email: 'javier@example.com',
    admin: true
  },
  '600000002': { name: 'Alejandro Rodriguez', email: 'alejandro@example.com' },
  '600000003': { name: 'Marc Ramon', email: 'marc@example.com' }
});

const DEV_SESSION_SECRET = 'dev-session-secret-not-for-production';

export const leagueTitle = (env: NodeJS.ProcessEnv = process.env) =>
  env.LEAGUE_TITLE?.trim() || 'Tenis';

export const phoneSignInEnabled = (
  env: NodeJS.ProcessEnv = process.env
): boolean =>
  env.NODE_ENV !== 'production' || env.ALLOW_PHONE_SIGN_IN === 'true';

export const loadAuthConfig = (
  env: NodeJS.ProcessEnv = process.env,
  localPlayersFile: string = path.resolve(LOCAL_PLAYERS_FILE)
): AuthConfig => {
  const value = (name: string) => env[name]?.trim() || undefined;

  if (env.NODE_ENV === 'production') {
    const missing = REQUIRED_IN_PRODUCTION.filter((name) => !value(name));
    if (missing.length > 0)
      throw new Error(`Faltan variables de entorno: ${missing.join(', ')}`);
  }

  const sessionSecret = value('SESSION_SECRET') ?? DEV_SESSION_SECRET;
  const players = value('PLAYERS');
  if (players)
    return {
      players: parsePlayers(players),
      sessionSecret,
      playersSource: 'env'
    };

  const localPlayers =
    env.NODE_ENV !== 'production'
      ? readLocalPlayers(localPlayersFile)
      : undefined;
  return localPlayers
    ? { players: localPlayers, sessionSecret, playersSource: 'file' }
    : {
        players: parsePlayers(DEV_PLAYERS),
        sessionSecret,
        playersSource: 'dev'
      };
};

let emptyLocalPlayersReported = false;

const readLocalPlayers = (
  file: string
): Map<string, PlayerAccount> | undefined => {
  if (!existsSync(file)) return undefined;
  const list = readPlayerList(readFileSync(file, 'utf8'));
  if (list.problems.length > 0)
    throw new Error(`${file}: ${list.problems.join('; ')}`);
  if (list.players.size > 0) return list.players;

  if (!emptyLocalPlayersReported)
    console.info(`${file} no tiene teléfonos: uso los jugadores de prueba`);
  emptyLocalPlayersReported = true;
  return undefined;
};
