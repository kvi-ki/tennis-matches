import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { User } from '@/league/types';
import { AuthConfig, loadAuthConfig, PlayersSource } from './config';

export type CurrentUser = User & { phone: string };

export type Session = { phone: string; iat: number };

export const SESSION_COOKIE = 'session';

const MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

export const signSession = (session: Session, secret: string) => {
  const payload = Buffer.from(JSON.stringify(session)).toString('base64url');
  return `${payload}.${signature(payload, secret)}`;
};

export const verifySession = (
  token: string,
  secret: string,
  now: Date = new Date()
): string | undefined => {
  const [payload, signed, ...rest] = token.split('.');
  if (!payload || !signed || rest.length > 0) return undefined;
  if (!sameText(signed, signature(payload, secret))) return undefined;

  const session = parseSession(payload);
  if (!session || seconds(now) - session.iat > MAX_AGE_SECONDS)
    return undefined;
  return session.phone;
};

export const getCurrentUser = async (): Promise<CurrentUser | undefined> => {
  const auth = authConfig();
  if (!auth) return undefined;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const phone = token && verifySession(token, auth.sessionSecret);
  if (!phone) return undefined;
  const account = auth.players.get(phone);
  return account && { name: account.name, admin: account.admin, phone };
};

export const startSession = async (phone: string): Promise<boolean> => {
  const auth = authConfig();
  if (!auth?.players.has(phone)) return false;

  const token = signSession(
    { phone, iat: seconds(new Date()) },
    auth.sessionSecret
  );
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: MAX_AGE_SECONDS,
    path: '/'
  });
  return true;
};

export const endSession = async () => {
  (await cookies()).delete(SESSION_COOKIE);
};

export const playersSource = (): PlayersSource | undefined =>
  authConfig()?.playersSource;

let configErrorReported = false;

// A misconfigured login must not take down the public, read-only pages.
const authConfig = (): AuthConfig | undefined => {
  try {
    return loadAuthConfig();
  } catch (error) {
    if (!configErrorReported) console.error('Login disabled:', error);
    configErrorReported = true;
    return undefined;
  }
};

const signature = (payload: string, secret: string) =>
  createHmac('sha256', secret).update(payload).digest('base64url');

const sameText = (a: string, b: string) => {
  const bytesA = Buffer.from(a);
  const bytesB = Buffer.from(b);
  return bytesA.length === bytesB.length && timingSafeEqual(bytesA, bytesB);
};

const parseSession = (payload: string): Session | undefined => {
  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return typeof session?.phone === 'string' &&
      Number.isSafeInteger(session.iat)
      ? { phone: session.phone, iat: session.iat }
      : undefined;
  } catch {
    return undefined;
  }
};

const seconds = (date: Date) => Math.floor(date.getTime() / 1000);
