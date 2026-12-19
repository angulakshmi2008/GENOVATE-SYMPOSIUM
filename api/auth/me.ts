import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import {
  appendSetCookie,
  checkRateLimit,
  getClientIp,
  getSessionFromRequest,
  isAuthSecretConfigured,
  parseCookies,
  signSessionToken,
  verifySameOriginRequest,
} from '../_lib/auth.js';
import { getInitializedPool, isDatabaseConfigured } from '../_lib/db.js';
import { listEventsFromDb } from '../_lib/events.js';
import { isGoogleSheetsConfigured } from '../_lib/sheets.js';
import { getParticipantDataFromSheets } from '../_lib/sheets-store.js';

const OTP_COOKIE_NAME = 'genovate_otp_challenge';

const requestOtpSchema = z.object({
  action: z.literal('requestOtp'),
  email: z.string().trim().email('Enter a valid registered email address'),
});

const verifyOtpSchema = z.object({
  action: z.literal('verifyOtp'),
  email: z.string().trim().email('Enter a valid registered email address'),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit verification code'),
});

interface OtpChallengePayload {
  email: string;
  otpHash: string;
  attempts: number;
  issuedAt: number;
  exp: number;
}

function getHmacSecret(): string {
  const secret = process.env.AUTH_SECRET || '';
  if (secret.trim().length < 16) {
    throw new Error('AUTH_SECRET is not configured.');
  }
  return secret;
}

function hashOtp(email: string, code: string): string {
  return crypto
    .createHmac('sha256', getHmacSecret())
    .update(`${email.toLowerCase()}:${code}`)
    .digest('hex');
}

function signOtpChallenge(payload: OtpChallengePayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getHmacSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyOtpChallenge(token: string | undefined): OtpChallengePayload | null {
  if (!token || !isAuthSecretConfigured()) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getHmacSecret()).update(encoded).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as OtpChallengePayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function buildCookieHeader(name: string, value: string, maxAgeSeconds: number): string {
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

function isEmailDeliveryConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim().length > 10);
}

async function sendOtpViaResend(email: string, code: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY!.trim();
  const from = (process.env.EMAIL_FROM || 'GENOVATE 2027 <onboarding@resend.dev>').trim();

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: 'Your GENOVATE 2027 Participant Login Verification Code',
      text: `Your GENOVATE 2027 participant login code is ${code}. It expires in 10 minutes. If you did not request this, ignore this email.`,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Email delivery failed (${response.status}): ${errText.slice(0, 160)}`);
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'POST') {
    if (!verifySameOriginRequest(req)) {
      return res.status(403).json({ error: 'Cross-origin request rejected.' });
    }
    if (!isAuthSecretConfigured()) {
      return res.status(503).json({ error: 'Server authentication secret (AUTH_SECRET) is not configured.' });
    }

    const clientIp = getClientIp(req);
    const action = req.body?.action;

    if (action === 'requestOtp') {
      const parsed = requestOtpSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Valid email is required.' });
      }

      if (!isEmailDeliveryConfigured()) {
        return res.status(503).json({
          error:
            'Email OTP delivery is not configured on the server (RESEND_API_KEY missing). Please sign in using Continue with Google below.',
          code: 'EMAIL_DELIVERY_NOT_CONFIGURED',
        });
      }

      const email = parsed.data.email.toLowerCase();
      const existingChallenge = verifyOtpChallenge(parseCookies(req)[OTP_COOKIE_NAME]);
      const nowSec = Math.floor(Date.now() / 1000);
      if (existingChallenge?.issuedAt && nowSec - existingChallenge.issuedAt < 45) {
        return res.status(429).json({
          error: 'Please wait 45 seconds before requesting another verification code.',
        });
      }

      if (!checkRateLimit(`otp-req:${clientIp}:${email}`, 5, 15 * 60 * 1000)) {
        return res.status(429).json({
          error: 'Too many verification code requests. Please wait 15 minutes before retrying.',
        });
      }

      const otpCode = String(crypto.randomInt(100000, 1000000));
      const challenge: OtpChallengePayload = {
        email,
        otpHash: hashOtp(email, otpCode),
        attempts: 0,
        issuedAt: nowSec,
        exp: nowSec + 600,
      };

      try {
        await sendOtpViaResend(email, otpCode);
      } catch (err: any) {
        console.error('OTP email send error:', err?.message || err);
        return res.status(502).json({ error: 'Unable to send verification code email right now.' });
      }

      appendSetCookie(res, buildCookieHeader(OTP_COOKIE_NAME, signOtpChallenge(challenge), 600));
      return res.status(200).json({
        ok: true,
        message: 'A 6-digit verification code has been sent to your email address.',
      });
    }

    if (action === 'verifyOtp') {
      if (!checkRateLimit(`otp-verify:${clientIp}`, 10, 15 * 60 * 1000)) {
        return res.status(429).json({
          error: 'Too many verification attempts. Please try again later.',
        });
      }

      const parsed = verifyOtpSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Valid email and 6-digit code are required.' });
      }

      const cookies = parseCookies(req);
      const challenge = verifyOtpChallenge(cookies[OTP_COOKIE_NAME]);
      if (!challenge) {
        return res.status(401).json({ error: 'Verification code expired or not requested. Request a new code.' });
      }

      const email = parsed.data.email.toLowerCase();
      if (challenge.email !== email) {
        return res.status(401).json({ error: 'Verification code does not match this email address.' });
      }

      if (challenge.attempts >= 5) {
        res.setHeader('Set-Cookie', buildCookieHeader(OTP_COOKIE_NAME, '', 0));
        return res.status(429).json({ error: 'Too many invalid attempts. Please request a new code.' });
      }

      const providedHash = hashOtp(email, parsed.data.code);
      const a = Buffer.from(providedHash, 'utf8');
      const b = Buffer.from(challenge.otpHash, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        const updated = { ...challenge, attempts: challenge.attempts + 1 };
        res.setHeader('Set-Cookie', buildCookieHeader(OTP_COOKIE_NAME, signOtpChallenge(updated), 600));
        return res.status(401).json({ error: 'Incorrect verification code. Please check and try again.' });
      }

      let uid = 0;
      let displayName = email.split('@')[0];
      let avatarUrl: string | null = null;

      if (isDatabaseConfigured()) {
        try {
          const pool = await getInitializedPool();
          const [userRows]: any = await pool.query(
            'SELECT id, name, avatar_url FROM users WHERE LOWER(email) = ? LIMIT 1',
            [email]
          );
          if (userRows && userRows.length > 0) {
            uid = Number(userRows[0].id);
            displayName = userRows[0].name || displayName;
            avatarUrl = userRows[0].avatar_url || null;
          } else {
            const [regRows]: any = await pool.query(
              'SELECT full_name FROM registrations WHERE LOWER(google_email) = ? LIMIT 1',
              [email]
            );
            if (regRows?.[0]?.full_name) {
              displayName = regRows[0].full_name;
            }
          }
        } catch {
          // Non-fatal user profile enrichment
        }
      }

      const sessionToken = signSessionToken({
        uid,
        email,
        name: displayName,
        role: 'participant',
        avatarUrl,
      });

      res.setHeader('Set-Cookie', [
        buildCookieHeader('genovate_session', sessionToken, 60 * 60 * 24 * 3),
        buildCookieHeader(OTP_COOKIE_NAME, '', 0),
      ]);

      return res.status(200).json({
        ok: true,
        user: {
          id: uid,
          email,
          name: displayName,
          role: 'participant',
          avatarUrl,
        },
      });
    }

    return res.status(400).json({ error: 'Unsupported action.' });
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const emailOtpConfigured = isEmailDeliveryConfigured();
  const session = getSessionFromRequest(req);
  if (!session) {
    return res.status(200).json({
      authenticated: false,
      user: null,
      existingRegistration: null,
      registrations: [],
      emailOtpConfigured,
    });
  }

  const registrations: any[] = [];
  let databaseConnected = false;
  let databaseError: string | null = null;
  let announcements: any = null;
  let liveEvents: any[] = [];

  if (session.role === 'participant') {
    const useMysql = isDatabaseConfigured();
    const useSheets = !useMysql && isGoogleSheetsConfigured();

    if (!useMysql && !useSheets) {
      console.error('[Participant Portal DB Error] Neither MySQL nor Google Sheets storage is configured.');
      databaseError = 'Registration details are temporarily unavailable. Please try again.';
    } else if (useSheets) {
      try {
        const sheetsData = await getParticipantDataFromSheets(session.email);
        databaseConnected = true;
        registrations.push(...sheetsData.registrations);
        announcements = {
          eventDate: sheetsData.settings.eventDate,
          eventTime: sheetsData.settings.eventTime,
          dateDisplay: sheetsData.settings.dateDisplay,
          whatsappGroupLink: sheetsData.settings.whatsappGroupLink,
          paymentInstructions: sheetsData.settings.paymentInstructions,
        };
        liveEvents = sheetsData.events;
      } catch (err: any) {
        console.error('[Participant Portal Sheets Error]', err?.message || err);
        databaseConnected = false;
        databaseError = 'Registration details are temporarily unavailable. Please try again.';
      }
    } else {
      try {
        const pool = await getInitializedPool();
        databaseConnected = true;

        const [regRows]: any = await pool.query(
          `SELECT r.id, r.registration_ref, r.full_name, r.google_email, r.phone, r.participant_type,
                  r.college_name, r.internal_reg_no, r.total_amount, r.utr_normalized, r.status,
                  r.status_reason, r.reviewed_at, r.created_at
           FROM registrations r
           WHERE LOWER(r.google_email) = LOWER(?)
           ORDER BY r.created_at DESC`,
          [session.email]
        );

        for (const reg of regRows || []) {
          const [evRows]: any = await pool.query(
            'SELECT id, item_id, item_type, item_title, fee_amount, team_name FROM registration_events WHERE registration_id = ?',
            [reg.id]
          );

          const eventsWithMembers = [];
          for (const ev of evRows || []) {
            const [memberRows]: any = await pool.query(
              'SELECT member_name, member_email, member_phone FROM registration_team_members WHERE registration_event_id = ?',
              [ev.id]
            );
            eventsWithMembers.push({
              item_id: ev.item_id,
              item_type: ev.item_type,
              item_title: ev.item_title,
              fee_amount: ev.fee_amount,
              team_name: ev.team_name,
              teamMembers: (memberRows || []).map((m: any) => ({
                name: m.member_name,
                email: m.member_email,
                phone: m.member_phone,
              })),
            });
          }

          registrations.push({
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
            reviewedAt: reg.reviewed_at,
            createdAt: reg.created_at,
            events: eventsWithMembers,
          });
        }

        const [setRows]: any = await pool.query('SELECT * FROM symposium_settings WHERE id = 1 LIMIT 1');
        if (setRows && setRows.length > 0) {
          const s = setRows[0];
          announcements = {
            eventDate: s.event_date,
            eventTime: s.event_time,
            dateDisplay: s.date_display,
            whatsappGroupLink: s.whatsapp_group_link,
            paymentInstructions: s.payment_instructions,
          };
        }

        liveEvents = await listEventsFromDb(pool);
      } catch (err: any) {
        console.error('[Participant Portal DB Error]', err?.code || 'ERR', err?.message || err);
        databaseConnected = false;
        databaseError = 'Registration details are temporarily unavailable. Please try again.';
      }
    }
  }

  return res.status(200).json({
    authenticated: true,
    user: {
      id: session.uid,
      email: session.email,
      name: session.name,
      role: session.role,
      avatarUrl: session.avatarUrl || null,
    },
    existingRegistration: registrations[0] || null,
    registrations,
    databaseConnected,
    databaseError,
    emailOtpConfigured,
    announcements,
    events: liveEvents,
  });
}
