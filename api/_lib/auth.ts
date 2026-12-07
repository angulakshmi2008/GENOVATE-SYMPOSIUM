import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { OAuth2Client } from 'google-auth-library';

export const SESSION_COOKIE_NAME = 'genovate_session';

export interface SessionPayload {
  uid: number;
  sub?: string | null;
  email: string;
  name: string;
  role: 'participant' | 'admin';
  avatarUrl?: string | null;
  exp: number;
}

export function getGoogleClientId(): string | null {
  const raw = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || '';
  const trimmed = raw.trim();
  return trimmed.length > 10 ? trimmed : null;
}

export function getGoogleClientSecret(): string | null {
  const raw = process.env.GOOGLE_CLIENT_SECRET || '';
  const trimmed = raw.trim();
  return trimmed.length > 5 ? trimmed : null;
}

export function isGoogleOAuthConfigured(): boolean {
  return getGoogleClientId() !== null;
}

export function isAuthSecretConfigured(): boolean {
  return Boolean(process.env.AUTH_SECRET && process.env.AUTH_SECRET.trim().length >= 16);
}

export function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD);
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new Error('AUTH_SECRET environment variable (min 16 characters) is not configured.');
  }
  return secret;
}

export function signSessionToken(payload: Omit<SessionPayload, 'exp'>, ttlSeconds = 60 * 60 * 24 * 3): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !isAuthSecretConfigured()) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;

  const expectedSig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url');
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookies(req: VercelRequest): Record<string, string> {
  const raw = req.headers.cookie;
  if (!raw) return {};
  const result: Record<string, string> = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      result[k] = decodeURIComponent(v);
    }
  }
  return result;
}

export function getSessionFromRequest(req: VercelRequest): SessionPayload | null {
  const cookies = parseCookies(req);
  return verifySessionToken(cookies[SESSION_COOKIE_NAME]);
}

export function setSessionCookie(res: VercelResponse, token: string, maxAgeSeconds = 60 * 60 * 24 * 3): void {
  const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isProd) parts.push('Secure');
  appendSetCookie(res, parts.join('; '));
}

export function clearSessionCookie(res: VercelResponse): void {
  const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isProd) parts.push('Secure');
  appendSetCookie(res, parts.join('; '));
}

export function appendSetCookie(res: VercelResponse, cookieString: string): void {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', cookieString);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookieString]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), cookieString]);
  }
}

export function signHmacToken(payload: unknown): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyHmacToken<T>(token: string | undefined): T | null {
  if (!token || !isAuthSecretConfigured()) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url');
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

export function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded || '').split(',')[0].trim();
  return first || req.socket?.remoteAddress || 'unknown';
}

const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= maxRequests) {
    rateBuckets.set(key, recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(key, recent);
  if (rateBuckets.size > 2000) {
    for (const [k, list] of rateBuckets.entries()) {
      if (list.every((ts) => now - ts >= windowMs)) rateBuckets.delete(k);
    }
  }
  return true;
}

export function verifySameOriginRequest(req: VercelRequest): boolean {
  const rawOrigin = req.headers.origin;
  const rawReferer = req.headers.referer;
  const rawHost = req.headers['x-forwarded-host'] || req.headers.host;
  if (!rawHost) return true;
  const expectedHost = (Array.isArray(rawHost) ? rawHost[0] : rawHost).split(',')[0].trim().toLowerCase();

  const checkUrlHost = (raw: string | string[] | undefined): boolean | null => {
    if (!raw) return null;
    const str = Array.isArray(raw) ? raw[0] : raw;
    try {
      return new URL(str).host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  };

  const originOk = checkUrlHost(rawOrigin);
  if (originOk !== null) return originOk;
  const refererOk = checkUrlHost(rawReferer);
  if (refererOk !== null) return refererOk;
  return true;
}

export async function verifyGoogleCredential(idToken: string): Promise<{
  sub: string;
  email: string;
  name: string;
  picture: string | null;
}> {
  const clientId = getGoogleClientId();
  if (!clientId) {
    throw new Error('GOOGLE_CLIENT_ID is not configured on the server.');
  }
  const client = new OAuth2Client(clientId);
  const ticket = await client.verifyIdToken({
    idToken,
    audience: clientId,
  });
  const payload = ticket.getPayload();
  if (!payload || !payload.email || !payload.email_verified || !payload.sub) {
    throw new Error('Google ID token did not contain a verified email account.');
  }
  return {
    sub: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name || payload.email.split('@')[0],
    picture: payload.picture || null,
  };
}

export function verifyAdminCredentials(email: string, password: string): boolean {
  if (!isAdminConfigured()) return false;
  const expectedEmail = process.env.ADMIN_EMAIL!.trim().toLowerCase();
  const expectedPassword = process.env.ADMIN_PASSWORD!;

  const emailBufA = Buffer.from(email.trim().toLowerCase(), 'utf8');
  const emailBufB = Buffer.from(expectedEmail, 'utf8');
  const passBufA = Buffer.from(password, 'utf8');
  const passBufB = Buffer.from(expectedPassword, 'utf8');

  const emailMatch = emailBufA.length === emailBufB.length && crypto.timingSafeEqual(emailBufA, emailBufB);
  const passMatch = passBufA.length === passBufB.length && crypto.timingSafeEqual(passBufA, passBufB);

  return emailMatch && passMatch;
}
