/** @jest-environment node */
import { signIn, signOut } from '@/app/actions/session';
import { getCurrentUser, SESSION_COOKIE } from '@/server/session';
import { cookieJar } from '../../server/cookieJar';

jest.mock('next/headers', () => ({
  cookies: async () => jest.requireActual('../../server/cookieJar').cookieJar
}));
jest.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`);
  }
}));

const phone = (value: string) => {
  const data = new FormData();
  data.append('phone', value);
  return data;
};

const useEnv = (env: Record<string, string>) =>
  jest.replaceProperty(process, 'env', {
    ...process.env,
    SESSION_SECRET: 'test-secret',
    PLAYERS: JSON.stringify({
      '600000002': { name: 'Alejandro Rodriguez', email: 'a@x.com' }
    }),
    ...env
  });

beforeEach(() => {
  cookieJar.clear();
  useEnv({});
});

afterEach(() => jest.restoreAllMocks());

describe('signIn', () => {
  it('signs in a club member with the phone in any format and goes home', async () => {
    await expect(signIn(undefined, phone('+34 600 00 00 02'))).rejects.toThrow(
      'redirect /'
    );

    expect(await getCurrentUser()).toMatchObject({
      name: 'Alejandro Rodriguez'
    });
  });

  it('does not sign in a phone that is not in the club', async () => {
    expect(await signIn(undefined, phone('600 99 99 99'))).toEqual({
      ok: false,
      error: 'No estás en el club'
    });
    expect(cookieJar.get(SESSION_COOKIE)).toBeUndefined();
  });

  it('rejects something that is not a phone', async () => {
    expect(await signIn(undefined, phone('hola'))).toEqual({
      ok: false,
      error: 'Número no válido'
    });
  });

  it('is not available in production until there is a real login', async () => {
    useEnv({ NODE_ENV: 'production' });

    expect(await signIn(undefined, phone('600000002'))).toEqual({
      ok: false,
      error: 'El acceso aún no está disponible'
    });
    expect(cookieJar.get(SESSION_COOKIE)).toBeUndefined();
  });

  it('signs in in production when phone sign-in is explicitly allowed', async () => {
    useEnv({ NODE_ENV: 'production', ALLOW_PHONE_SIGN_IN: 'true' });

    await expect(signIn(undefined, phone('600000002'))).rejects.toThrow(
      'redirect /'
    );

    expect(await getCurrentUser()).toMatchObject({
      name: 'Alejandro Rodriguez'
    });
  });
});

describe('signOut', () => {
  it('ends the session and goes home', async () => {
    await expect(signIn(undefined, phone('600000002'))).rejects.toThrow();

    await expect(signOut()).rejects.toThrow('redirect /');

    expect(await getCurrentUser()).toBeUndefined();
  });
});
