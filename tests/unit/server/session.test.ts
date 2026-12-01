/** @jest-environment node */
import {
  endSession,
  getCurrentUser,
  SESSION_COOKIE,
  signSession,
  startSession,
  verifySession
} from '@/server/session';
import { cookieJar } from './cookieJar';

jest.mock('next/headers', () => ({
  cookies: async () => jest.requireActual('./cookieJar').cookieJar
}));

const SECRET = 'test-secret';
const ALEJANDRO = '+34600000002';
const now = new Date('2026-11-30T10:00:00Z');
const nowSeconds = now.getTime() / 1000;
const YEAR_SECONDS = 365 * 24 * 60 * 60;

const players = JSON.stringify({
  '600000001': { name: 'Javier Salinas', email: 'j@x.com', admin: true },
  '600000002': { name: 'Alejandro Rodriguez', email: 'a@x.com' }
});

const useEnv = (env: Record<string, string>) =>
  jest.replaceProperty(process, 'env', {
    ...process.env,
    PLAYERS: players,
    SESSION_SECRET: SECRET,
    ...env
  });

beforeEach(() => {
  cookieJar.clear();
  useEnv({});
});

afterEach(() => jest.restoreAllMocks());

describe('verifySession', () => {
  const token = signSession({ phone: ALEJANDRO, iat: nowSeconds }, SECRET);

  it('reads the phone of a session it signed', () => {
    expect(verifySession(token, SECRET, now)).toBe(ALEJANDRO);
  });

  it('rejects a session signed with another secret', () => {
    expect(verifySession(token, 'other-secret', now)).toBeUndefined();
  });

  it('rejects a session whose phone was changed', () => {
    const [, signature] = token.split('.');
    const forged = Buffer.from(
      JSON.stringify({ phone: '+34600000001', iat: nowSeconds })
    ).toString('base64url');

    expect(
      verifySession(`${forged}.${signature}`, SECRET, now)
    ).toBeUndefined();
  });

  it('rejects a session older than a year', () => {
    const old = signSession(
      { phone: ALEJANDRO, iat: nowSeconds - YEAR_SECONDS - 1 },
      SECRET
    );

    expect(verifySession(old, SECRET, now)).toBeUndefined();
  });

  it.each([
    ['empty', ''],
    ['without signature', 'garbage'],
    ['with three parts', 'a.b.c'],
    ['with empty parts', '.'],
    ['with a longer signature', `${token}x`],
    ['with a changed payload', `x${token}`]
  ])('rejects a token %s', (_, garbage) => {
    expect(verifySession(garbage, SECRET, now)).toBeUndefined();
  });

  it('rejects a signed payload that is not a session', () => {
    const notASession = signSession(
      { phone: 42, iat: 'today' } as never,
      SECRET
    );

    expect(verifySession(notASession, SECRET, now)).toBeUndefined();
  });
});

describe('getCurrentUser', () => {
  it('has no user without a session cookie', async () => {
    expect(await getCurrentUser()).toBeUndefined();
  });

  it('finds the player of the session in PLAYERS', async () => {
    expect(await startSession('+34600000002')).toBe(true);

    expect(await getCurrentUser()).toEqual({
      name: 'Alejandro Rodriguez',
      admin: false,
      phone: ALEJANDRO
    });
  });

  it('reads the name and the admin flag from PLAYERS on every call', async () => {
    await startSession(ALEJANDRO);
    useEnv({
      PLAYERS: JSON.stringify({
        '600000002': { name: 'Alex Rodriguez', email: 'a@x.com', admin: true }
      })
    });

    expect(await getCurrentUser()).toMatchObject({
      name: 'Alex Rodriguez',
      admin: true
    });
  });

  it('has no user once the phone is removed from PLAYERS', async () => {
    await startSession(ALEJANDRO);
    useEnv({
      PLAYERS: JSON.stringify({
        '600000001': { name: 'Javier Salinas', email: 'j@x.com' }
      })
    });

    expect(await getCurrentUser()).toBeUndefined();
  });

  it('has no user with a tampered cookie', async () => {
    await startSession(ALEJANDRO);
    const [payload] = cookieJar.get(SESSION_COOKIE)!.value.split('.');
    cookieJar.set(SESSION_COOKIE, `${payload}.${'A'.repeat(43)}`);

    expect(await getCurrentUser()).toBeUndefined();
  });

  it('has no user after the session secret changes', async () => {
    await startSession(ALEJANDRO);
    useEnv({ SESSION_SECRET: 'rotated-secret' });

    expect(await getCurrentUser()).toBeUndefined();
  });

  it('has no user, without failing, when production lacks the auth variables', async () => {
    await startSession(ALEJANDRO);
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    useEnv({ NODE_ENV: 'production', PLAYERS: '', SESSION_SECRET: '' });

    expect(await getCurrentUser()).toBeUndefined();
    expect(await getCurrentUser()).toBeUndefined();
    expect(log).toHaveBeenCalledTimes(1);
  });
});

describe('startSession', () => {
  it('sets a long-lived httpOnly cookie for the whole site', async () => {
    await startSession('+34600000002');

    expect(cookieJar.get(SESSION_COOKIE)?.options).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      maxAge: YEAR_SECONDS,
      path: '/'
    });
  });

  it('makes the cookie secure in production', async () => {
    useEnv({ NODE_ENV: 'production' });

    await startSession('+34600000002');

    expect(cookieJar.get(SESSION_COOKIE)?.options).toMatchObject({
      secure: true
    });
  });

  it('refuses a phone that is not in PLAYERS', async () => {
    expect(await startSession('+34699999999')).toBe(false);
    expect(cookieJar.get(SESSION_COOKIE)).toBeUndefined();
  });
});

describe('endSession', () => {
  it('signs the player out', async () => {
    await startSession(ALEJANDRO);

    await endSession();

    expect(await getCurrentUser()).toBeUndefined();
  });
});
