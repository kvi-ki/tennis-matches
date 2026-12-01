/** @jest-environment node */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  leagueTitle,
  loadAuthConfig,
  phoneSignInEnabled
} from '@/server/config';

const production = {
  NODE_ENV: 'production',
  PLAYERS:
    '{"600 11 12 22":{"name":"Javier Salinas","email":"j@x.com","admin":true}}',
  SESSION_SECRET: 'a-long-production-secret'
} as const;

const development = { NODE_ENV: 'development' } as const;

describe('loadAuthConfig', () => {
  let dir: string;
  let playersFile: string;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'players-'));
    playersFile = path.join(dir, 'players.json');
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const writePlayers = (entries: unknown[]) =>
    writeFileSync(playersFile, JSON.stringify(entries));

  it('uses three dev players and a dev secret outside production', () => {
    const config = loadAuthConfig(development, playersFile);

    expect(config.players).toEqual(
      new Map([
        [
          '+34600000001',
          { name: 'Javier Salinas', email: 'javier@example.com', admin: true }
        ],
        [
          '+34600000002',
          {
            name: 'Alejandro Rodriguez',
            email: 'alejandro@example.com',
            admin: false
          }
        ],
        [
          '+34600000003',
          { name: 'Marc Ramon', email: 'marc@example.com', admin: false }
        ]
      ])
    );
    expect(config.sessionSecret).not.toBe('');
    expect(config.playersSource).toBe('dev');
  });

  it('uses the local player list outside production', () => {
    writePlayers([
      { name: 'Ana', phone: '600 11 12 22', email: '', admin: true },
      { name: 'Bea', phone: '', email: '', admin: false }
    ]);

    const config = loadAuthConfig(development, playersFile);

    expect(config.players).toStrictEqual(
      new Map([['+34600111222', { name: 'Ana', admin: true }]])
    );
    expect(config.playersSource).toBe('file');
  });

  it('falls back to the dev players, saying it once, when the local list has no phones', () => {
    const info = jest.spyOn(console, 'info').mockImplementation(() => {});
    writePlayers([{ name: 'Ana', phone: '', email: '', admin: true }]);

    loadAuthConfig(development, playersFile);
    const config = loadAuthConfig(development, playersFile);

    expect(config.playersSource).toBe('dev');
    expect(config.players.get('+34600000001')?.name).toBe('Javier Salinas');
    expect(info).toHaveBeenCalledTimes(1);
    expect(info).toHaveBeenCalledWith(
      expect.stringContaining('no tiene teléfonos')
    );
  });

  it('fails on a local list with invalid phones, naming the players', () => {
    writePlayers([{ name: 'Ana', phone: '12345' }]);

    expect(() => loadAuthConfig(development, playersFile)).toThrow(
      `${playersFile}: Teléfono no válido: Ana`
    );
  });

  it('prefers PLAYERS to the local list', () => {
    writePlayers([{ name: 'Ana', phone: '600111222' }]);

    const config = loadAuthConfig(
      { ...development, PLAYERS: production.PLAYERS },
      playersFile
    );

    expect([...config.players.keys()]).toEqual(['+34600111222']);
    expect(config.players.get('+34600111222')?.name).toBe('Javier Salinas');
    expect(config.playersSource).toBe('env');
  });

  it('ignores the local list in production', () => {
    writePlayers([{ name: 'Ana', phone: '600333444' }]);

    expect(() =>
      loadAuthConfig(
        { NODE_ENV: 'production', SESSION_SECRET: 'secret' },
        playersFile
      )
    ).toThrow('Faltan variables de entorno: PLAYERS');
  });

  it('only needs the players and the session secret in production', () => {
    expect(loadAuthConfig(production, playersFile)).toEqual({
      players: new Map([
        [
          '+34600111222',
          { name: 'Javier Salinas', email: 'j@x.com', admin: true }
        ]
      ]),
      sessionSecret: 'a-long-production-secret',
      playersSource: 'env'
    });
  });

  it('fails in production listing the missing variables', () => {
    expect(() =>
      loadAuthConfig({ NODE_ENV: 'production', SESSION_SECRET: '  ' })
    ).toThrow('Faltan variables de entorno: PLAYERS, SESSION_SECRET');
  });

  it('rejects invalid players', () => {
    expect(() =>
      loadAuthConfig({ ...production, PLAYERS: '{"12345":{}}' })
    ).toThrow('PLAYERS: "12345" no es un teléfono válido');
  });
});

describe('leagueTitle', () => {
  it('reads the title without needing the auth variables in production', () => {
    expect(
      leagueTitle({ NODE_ENV: 'production', LEAGUE_TITLE: ' Liga Kvi ' })
    ).toBe('Liga Kvi');
    expect(leagueTitle({ NODE_ENV: 'production' })).toBe('Tenis');
  });
});

describe('phoneSignInEnabled', () => {
  it('allows phone sign-in outside production', () => {
    expect(phoneSignInEnabled({ NODE_ENV: 'development' })).toBe(true);
  });

  it('only allows phone sign-in in production with ALLOW_PHONE_SIGN_IN=true', () => {
    expect(phoneSignInEnabled({ NODE_ENV: 'production' })).toBe(false);
    expect(
      phoneSignInEnabled({ NODE_ENV: 'production', ALLOW_PHONE_SIGN_IN: '1' })
    ).toBe(false);
    expect(
      phoneSignInEnabled({
        NODE_ENV: 'production',
        ALLOW_PHONE_SIGN_IN: 'true'
      })
    ).toBe(true);
  });
});
