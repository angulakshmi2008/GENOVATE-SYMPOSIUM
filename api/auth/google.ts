import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { getInitializedPool, isDatabaseConfigured } from '../_lib/db.js';
import {
  appendSetCookie,
  getGoogleClientId,
  getGoogleClientSecret,
  isAuthSecretConfigured,
  isGoogleOAuthConfigured,
  parseCookies,
  setSessionCookie,
  signHmacToken,
  signSessionToken,
  verifyGoogleCredential,
  verifyHmacToken,
  verifySameOriginRequest,
} from '../_lib/auth.js';

const OAUTH_STATE_COOKIE = 'genovate_oauth_state';

interface OAuthStatePayload {
  nonce: string;
  next: 'participant' | 'register';
  exp: number;
}

function buildCookieString(name: string, value: string, maxAgeSeconds: number): string {
  const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isProd) parts.push('Secure');
  return parts.join('; ');
}

const bodySchema = z.object({
  credential: z.string().min(20),
});

function getRequestOrigin(req: VercelRequest): string {
  const rawProto = req.headers['x-forwarded-proto'];
  const firstProto = (Array.isArray(rawProto) ? rawProto[0] : rawProto || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const proto =
    firstProto === 'https' || firstProto === 'http'
      ? firstProto
      : process.env.VERCEL === '1'
        ? 'https'
        : 'http';

  const rawHost = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:5173';
  const host = (Array.isArray(rawHost) ? rawHost[0] : rawHost)
    .split(',')[0]
    .trim()
    .replace(/\/+$/, '');

  return `${proto}://${host}`;
}

async function completeGoogleLogin(
  profile: { sub: string; email: string; name: string; picture: string | null },
  res: VercelResponse
) {
  let uid = 0;
  const role = 'participant' as const;
  let existingRegistration = null;

  if (isDatabaseConfigured()) {
    try {
      const pool = await getInitializedPool();
      await pool.execute(
        `INSERT INTO users (google_sub, email, name, avatar_url, role)
         VALUES (?, ?, ?, ?, 'participant')
         ON DUPLICATE KEY UPDATE
           google_sub = VALUES(google_sub),
           name = VALUES(name),
           avatar_url = VALUES(avatar_url)`,
        [profile.sub, profile.email, profile.name, profile.picture]
      );

      const [userRows]: any = await pool.query(
        'SELECT id, email, name, avatar_url FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [profile.email]
      );
      if (userRows && userRows.length > 0) {
        uid = Number(userRows[0].id);
      }

      const [regRows]: any = await pool.query(
        `SELECT r.id, r.registration_ref, r.full_name, r.google_email, r.phone, r.participant_type,
                r.college_name, r.internal_reg_no, r.total_amount, r.utr_normalized, r.status,
                r.status_reason, r.created_at
         FROM registrations r
         WHERE LOWER(r.google_email) = LOWER(?)
         ORDER BY r.created_at DESC
         LIMIT 1`,
        [profile.email]
      );

      if (regRows && regRows.length > 0) {
        const reg = regRows[0];
        const [evRows]: any = await pool.query(
          'SELECT item_id, item_type, item_title, fee_amount, team_name FROM registration_events WHERE registration_id = ?',
          [reg.id]
        );
        existingRegistration = {
          registrationRef: reg.registration_ref,
          fullName: reg.full_name,
          googleEmail: reg.google_email,
          phone: reg.phone,
          participantType: reg.participant_type,
          collegeName: reg.college_name,
          internalRegNo: reg.internal_reg_no,
          totalAmount: reg.total_amount,
          utr: reg.utr_normalized,
          status: reg.status,
          statusReason: reg.status_reason,
          createdAt: reg.created_at,
          events: evRows,
        };
      }
    } catch (dbErr) {
      console.error('Non-fatal DB user lookup during Google sign-in:', dbErr);
    }
  }

  const token = signSessionToken({
    uid,
    sub: profile.sub,
    email: profile.email,
    name: profile.name,
    role,
    avatarUrl: profile.picture,
  });
  setSessionCookie(res, token);

  return {
    user: {
      id: uid,
      email: profile.email,
      name: profile.name,
      avatarUrl: profile.picture,
      role,
    },
    existingRegistration,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');

  const rawStateParam = typeof req.query.state === 'string' ? req.query.state : '';
  const verifiedState = verifyHmacToken<OAuthStatePayload>(
    parseCookies(req)[OAUTH_STATE_COOKIE]
  );
  const isParticipantFlow =
    req.query.next === '/participant' ||
    rawStateParam === 'participant' ||
    (verifiedState?.next === 'participant');
  const errorBasePath = isParticipantFlow ? '/participant-login' : '/register';

  if (!isGoogleOAuthConfigured()) {
    if (req.method === 'GET') {
      return res.redirect(302, `${errorBasePath}?authError=OAUTH_NOT_CONFIGURED`);
    }
    return res.status(503).json({
      error: 'Google OAuth is not configured on the server (GOOGLE_CLIENT_ID missing).',
      code: 'OAUTH_NOT_CONFIGURED',
    });
  }

  if (!isAuthSecretConfigured()) {
    if (req.method === 'GET') {
      return res.redirect(302, `${errorBasePath}?authError=AUTH_NOT_CONFIGURED`);
    }
    return res.status(503).json({
      error: 'Server session signing secret (AUTH_SECRET) is not configured.',
      code: 'AUTH_NOT_CONFIGURED',
    });
  }

  // OAuth 2.0 Authorization Code Redirect & Callback Flow (GET /api/auth/google)
  if (req.method === 'GET') {
    const clientId = getGoogleClientId()!;
    const clientSecret = getGoogleClientSecret();
    if (!clientSecret) {
      return res.redirect(302, `${errorBasePath}?authError=GOOGLE_CLIENT_SECRET_MISSING`);
    }

    const origin = getRequestOrigin(req);
    const redirectUri = `${origin}/api/auth/google`;
    if (process.env.VERCEL !== '1') {
      console.info(`[Google OAuth] origin=${origin} redirect_uri=${redirectUri}`);
    }
    const oauthClient = new OAuth2Client(clientId, clientSecret, redirectUri);

    const code = typeof req.query.code === 'string' ? req.query.code : null;
    const oauthError = typeof req.query.error === 'string' ? req.query.error : null;

    if (oauthError) {
      appendSetCookie(res, buildCookieString(OAUTH_STATE_COOKIE, '', 0));
      return res.redirect(302, `${errorBasePath}?authError=${encodeURIComponent(oauthError)}`);
    }

    if (!code) {
      const nonce = crypto.randomBytes(16).toString('base64url');
      const flow: 'participant' | 'register' = req.query.next === '/participant' ? 'participant' : 'register';
      const stateToken = signHmacToken({
        nonce,
        next: flow,
        exp: Math.floor(Date.now() / 1000) + 600,
      } satisfies OAuthStatePayload);
      appendSetCookie(res, buildCookieString(OAUTH_STATE_COOKIE, stateToken, 600));

      const authUrl = oauthClient.generateAuthUrl({
        access_type: 'online',
        scope: ['openid', 'email', 'profile'],
        prompt: 'select_account',
        state: nonce,
      });
      return res.redirect(302, authUrl);
    }

    // Verify CSRF state nonce bound to HttpOnly cookie
    appendSetCookie(res, buildCookieString(OAUTH_STATE_COOKIE, '', 0));
    if (
      !verifiedState ||
      !verifiedState.exp ||
      verifiedState.exp < Math.floor(Date.now() / 1000) ||
      !rawStateParam
    ) {
      return res.redirect(302, `${errorBasePath}?authError=INVALID_STATE`);
    }
    const a = Buffer.from(rawStateParam, 'utf8');
    const b = Buffer.from(verifiedState.nonce, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.redirect(302, `${errorBasePath}?authError=INVALID_STATE`);
    }

    let stage: 'token_exchange' | 'id_token_verify' | 'session_issue' = 'token_exchange';
    try {
      const { tokens } = await oauthClient.getToken(code);
      if (!tokens.id_token) {
        console.error('[Google OAuth Callback Error] step=token_exchange reason=NO_ID_TOKEN');
        return res.redirect(302, `${errorBasePath}?authError=NO_ID_TOKEN`);
      }

      stage = 'id_token_verify';
      const profile = await verifyGoogleCredential(tokens.id_token);

      stage = 'session_issue';
      await completeGoogleLogin(profile, res);
      return res.redirect(302, verifiedState.next === 'participant' ? '/participant' : '/register?step=events');
    } catch (err: any) {
      const oauthErrCode = String(err?.response?.data?.error || err?.cause?.message || '').toLowerCase();
      const oauthErrDesc = String(err?.response?.data?.error_description || err?.message || 'Unknown error');
      const status = err?.response?.status || err?.status || err?.code || 'ERR';

      console.error(
        `[Google OAuth Callback Error] step=${stage} status=${status} error=${oauthErrCode || 'unknown'} description=${JSON.stringify(oauthErrDesc)}`
      );

      let mappedError = 'CALLBACK_FAILED';
      if (oauthErrCode === 'invalid_client') {
        mappedError = 'INVALID_CLIENT_SECRET';
      } else if (oauthErrCode === 'invalid_grant') {
        mappedError = 'INVALID_GRANT';
      } else if (oauthErrCode === 'redirect_uri_mismatch') {
        mappedError = 'REDIRECT_URI_MISMATCH';
      } else if (stage === 'id_token_verify') {
        mappedError = 'INVALID_ID_TOKEN';
      }

      return res.redirect(302, `${errorBasePath}?authError=${mappedError}`);
    }
  }

  // Google Identity Services ID Token Flow (POST /api/auth/google)
  if (req.method === 'POST') {
    if (!verifySameOriginRequest(req)) {
      return res.status(403).json({ error: 'Cross-origin request rejected.' });
    }
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Valid Google credential token is required.' });
    }

    try {
      const profile = await verifyGoogleCredential(parsed.data.credential);
      const authData = await completeGoogleLogin(profile, res);
      return res.status(200).json(authData);
    } catch (err: any) {
      console.error('Google auth verification error:', err);
      return res.status(401).json({
        error: 'Unable to verify Google Sign-In credential.',
      });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
