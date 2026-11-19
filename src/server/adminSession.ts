import argon2 from 'argon2';
import { SignJWT, jwtVerify } from 'jose';
import type { Request } from 'express';

export const ADMIN_SESSION_COOKIE = 'sword_admin_session';
export const ADMIN_SESSION_MAX_AGE_SECONDS = 12 * 60 * 60; // 12 hours

const DUMMY_ARGON2ID_HASH =
  '$argon2id$v=19$m=65536,t=3,p=1$pvIhzWYCDMx2mvlQsK1YgA$Yv7OpkOR4+9oL2pB26U8p2goI5PpvtL+uWIDB8aWhMA';

export interface AdminSessionConfig {
  sessionSecret: string;
  sessionVersion: string;
}

export interface AdminSessionConfigResult {
  ok: true;
  config: AdminSessionConfig;
}

export interface AdminSessionConfigError {
  ok: false;
  missingOrInvalidVar: string;
  reason: string;
}

function sanitizeEnvValue(raw: string | undefined): string {
  const trimmed = raw?.trim() ?? '';
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function getSessionConfig(
  env: NodeJS.ProcessEnv = process.env
): AdminSessionConfigResult | AdminSessionConfigError {
  const rawSecret = sanitizeEnvValue(env.SESSION_SECRET);
  if (!rawSecret) {
    return {
      ok: false,
      missingOrInvalidVar: 'SESSION_SECRET',
      reason: 'Переменная SESSION_SECRET не задана в этом окружении Vercel.',
    };
  }
  if (Buffer.byteLength(rawSecret, 'utf8') < 32) {
    return {
      ok: false,
      missingOrInvalidVar: 'SESSION_SECRET',
      reason: 'SESSION_SECRET должен содержать не менее 32 символов/байт.',
    };
  }
  const rawVersion = sanitizeEnvValue(env.SESSION_VERSION) || '1';
  return {
    ok: true,
    config: { sessionSecret: rawSecret, sessionVersion: rawVersion },
  };
}

export function getSessionVerifyConfig(
  env: NodeJS.ProcessEnv = process.env
): AdminSessionConfigResult | AdminSessionConfigError {
  return getSessionConfig(env);
}

export async function verifyPassword(passwordHash: string | null, inputPassword: string): Promise<boolean> {
  try {
    const hasUsableHash = Boolean(passwordHash?.startsWith('$argon2id$'));
    const valid = await argon2.verify(hasUsableHash ? passwordHash! : DUMMY_ARGON2ID_HASH, inputPassword);
    return hasUsableHash && valid;
  } catch {
    return false;
  }
}

export interface AdminSessionClaims {
  email: string;
  role: 'ADMIN';
  ver: string;
}

export async function signAdminSession(
  email: string,
  config: AdminSessionConfig,
  ttlSeconds: number = ADMIN_SESSION_MAX_AGE_SECONDS
): Promise<string> {
  const secretKey = new TextEncoder().encode(config.sessionSecret);
  const nowSec = Math.floor(Date.now() / 1000);
  return await new SignJWT({
    role: 'ADMIN',
    ver: config.sessionVersion,
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(normalizeEmail(email))
    .setIssuedAt(nowSec)
    .setExpirationTime(nowSec + ttlSeconds)
    .sign(secretKey);
}

export async function verifyAdminSession(
  token: string,
  config: AdminSessionConfig
): Promise<AdminSessionClaims | null> {
  if (!token) return null;
  try {
    const secretKey = new TextEncoder().encode(config.sessionSecret);
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ['HS256'],
    });
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.ver !== 'string' ||
      payload.role !== 'ADMIN' ||
      payload.ver !== config.sessionVersion
    ) {
      return null;
    }
    return {
      email: normalizeEmail(payload.sub),
      role: 'ADMIN',
      ver: payload.ver,
    };
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawVal = part.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(rawVal);
    } catch {
      result[key] = rawVal;
    }
  }
  return result;
}

export function isSecureCookieContext(req: Pick<Request, 'secure' | 'headers'>): boolean {
  if (process.env.NODE_ENV === 'production') return true;
  if (req.secure) return true;
  const proto = String(req.headers['x-forwarded-proto'] ?? '').split(',')[0]?.trim().toLowerCase();
  return proto === 'https';
}

export function serializeSessionCookie(token: string, secure: boolean): string {
  const parts = [
    `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${ADMIN_SESSION_MAX_AGE_SECONDS}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function serializeClearSessionCookie(secure: boolean): string {
  const parts = [
    `${ADMIN_SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

function tryParseOrigin(value: string | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function getAllowedRequestOrigins(
  req: Pick<Request, 'protocol' | 'headers'>,
  envAppUrl: string | undefined = process.env.APP_URL
): Set<string> {
  const allowed = new Set<string>();
  const host = (
    (req.headers['x-forwarded-host'] as string | undefined) ??
    (req.headers.host as string | undefined) ??
    ''
  )
    .split(',')[0]
    ?.trim();

  const proto =
    ((req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim()) ||
    req.protocol ||
    'http';

  if (host) {
    allowed.add(`${proto}://${host}`);
    if (proto === 'http') allowed.add(`https://${host}`);
  }

  const configuredOrigin = tryParseOrigin(envAppUrl?.trim());
  if (configuredOrigin) {
    allowed.add(configuredOrigin);
  }

  return allowed;
}

export function isTrustedCsrfRequest(
  req: Pick<Request, 'method' | 'protocol' | 'headers'>,
  envAppUrl: string | undefined = process.env.APP_URL
): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }

  const fetchSite = String(req.headers['sec-fetch-site'] ?? '').trim().toLowerCase();
  if (fetchSite === 'cross-site') {
    return false;
  }

  const allowedOrigins = getAllowedRequestOrigins(req, envAppUrl);

  const originHeader = req.headers.origin as string | undefined;
  if (originHeader !== undefined) {
    const parsedOrigin = tryParseOrigin(originHeader);
    return Boolean(parsedOrigin && allowedOrigins.has(parsedOrigin));
  }

  const refererHeader = req.headers.referer as string | undefined;
  if (refererHeader !== undefined) {
    const parsedRefererOrigin = tryParseOrigin(refererHeader);
    return Boolean(parsedRefererOrigin && allowedOrigins.has(parsedRefererOrigin));
  }

  // If browser UA sent neither Origin nor Referer, only allow when Sec-Fetch-Site is explicitly same-origin
  const ua = String(req.headers['user-agent'] ?? '');
  if (ua.includes('Mozilla/') && fetchSite !== 'same-origin') {
    return false;
  }

  return true;
}

export async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Timeout exceeded (${label})`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

