import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { getSessionFromRequest, verifySameOriginRequest } from '../_lib/auth.js';
import { getInitializedPool, isDatabaseConfigured, withTransaction } from '../_lib/db.js';
import { calculateAuthoritativeTotal, type ServerCatalogItem } from '../_lib/pricing.js';
import { listEventsFromDb } from '../_lib/events.js';
import { appendRegistrationToSheet, isGoogleSheetsConfigured } from '../_lib/sheets.js';
import {
  SheetsStoreError,
  getPublicConfigFromSheets,
  submitRegistrationToSheets,
} from '../_lib/sheets-store.js';
import { sendPendingRegistrationEmail } from '../_lib/email.js';

const teamMemberSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().optional().or(z.literal('')),
  phone: z.string().trim().min(7).max(20).optional().or(z.literal('')),
});

const selectedItemSchema = z.object({
  itemId: z.string().min(2).max(64),
  teamName: z.string().trim().max(120).optional(),
  teamMembers: z.array(teamMemberSchema).optional(),
});

const submitSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{8,20}$/, 'Enter a valid phone number'),
  participantType: z.enum(['internal', 'external']),
  collegeName: z.string().trim().max(200).optional(),
  internalRegNo: z.string().trim().max(64).optional(),
  rulesAccepted: z.boolean().refine((val) => val === true, {
    message: 'You must agree to the event rules and regulations.',
  }),
  selectedItems: z.array(selectedItemSchema).min(1, 'Select at least one event to proceed'),
  utr: z.string().trim().max(64).optional().nullable(),
  screenshot: z
    .object({
      fileName: z.string().max(200),
      mimeType: z.enum(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']),
      base64Data: z.string().min(16),
    })
    .optional()
    .nullable(),
});

function generateRef(): string {
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `GNV27-${random}`;
}

function isValidImageSignature(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function sanitizeUploadFilename(name: string): string {
  const cleaned = pathBasename(name).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  return cleaned || 'payment-proof.png';
}

function pathBasename(filePath: string): string {
  const parts = filePath.split(/[/\\]/);
  return parts[parts.length - 1] || filePath;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!verifySameOriginRequest(req)) {
    return res.status(403).json({ error: 'Cross-origin request rejected.' });
  }

  const useMysql = isDatabaseConfigured();
  const useSheets = !useMysql && isGoogleSheetsConfigured();

  if (!useMysql && !useSheets) {
    return res.status(503).json({
      error: 'Backend storage is not configured on the server. Registrations cannot be accepted until storage is connected.',
      code: 'DB_NOT_CONFIGURED',
    });
  }

  const session = getSessionFromRequest(req);
  if (!session || !session.email || session.role !== 'participant') {
    return res.status(401).json({
      error: 'Participant authentication is required before submitting a registration.',
      code: 'AUTH_REQUIRED',
    });
  }

  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return res.status(400).json({
      error: firstIssue?.message || 'Invalid registration data provided.',
      issues: parsed.error.issues,
    });
  }

  const data = parsed.data;
  const isInternal = data.participantType === 'internal';

  try {
    const pool = useMysql ? await getInitializedPool() : null;
    let regNoRegexStr = '^[A-Za-z0-9\\-\\/]{6,20}$';
    let catalogSourceEvents;

    if (pool) {
      const [settingRows]: any = await pool.query('SELECT internal_regno_regex FROM symposium_settings WHERE id = 1 LIMIT 1');
      regNoRegexStr = settingRows?.[0]?.internal_regno_regex || regNoRegexStr;
      catalogSourceEvents = await listEventsFromDb(pool);
    } else {
      const sheetsCfg = await getPublicConfigFromSheets();
      regNoRegexStr = sheetsCfg.settings.internalRegnoRegex || regNoRegexStr;
      catalogSourceEvents = sheetsCfg.events;
    }

    // Validate Internal vs External details
    let collegeName = 'SIMATS Engineering';
    let internalRegNo: string | null = null;

    if (isInternal) {
      const regNo = (data.internalRegNo || '').trim().toUpperCase();
      if (!regNo) {
        return res.status(400).json({
          error: 'College registration number is required for internal participants.',
          field: 'internalRegNo',
        });
      }
      const regex = new RegExp(regNoRegexStr);
      if (!regex.test(regNo)) {
        return res.status(400).json({
          error: 'College registration number format does not match institutional requirements.',
          field: 'internalRegNo',
        });
      }
      internalRegNo = regNo;
      collegeName = 'SIMATS Engineering';
    } else {
      const extCollege = (data.collegeName || '').trim();
      if (extCollege.length < 3) {
        return res.status(400).json({
          error: 'College / institution name is required for external participants.',
          field: 'collegeName',
        });
      }
      collegeName = extCollege;
      internalRegNo = null;
    }

    // Authoritative live event catalog & fee calculation from backend source of truth
    const dbEvents = catalogSourceEvents;
    const dynamicCatalog = new Map<string, ServerCatalogItem>(
      dbEvents.map((ev) => [
        ev.id,
        {
          id: ev.id,
          title: ev.title,
          itemType: ev.classification,
          fee: ev.feeAmount,
          isTeam: ev.isTeam,
          minTeamMembers: ev.minTeamMembers,
          maxTeamMembers: ev.maxTeamMembers,
          registrationEnabled: ev.registrationEnabled,
        },
      ])
    );

    let totalAmount = 0;
    let items: Array<ServerCatalogItem & { appliedFee: number }> = [];
    try {
      const calculated = calculateAuthoritativeTotal(
        data.selectedItems.map((i) => i.itemId),
        isInternal,
        dynamicCatalog
      );
      totalAmount = calculated.totalAmount;
      items = calculated.items;
    } catch (calcErr: any) {
      return res.status(400).json({
        error: calcErr?.message || 'One or more selected events are unavailable for registration.',
      });
    }

    // Validate team sizes per selected team event
    const itemPayloadMap = new Map(data.selectedItems.map((i) => [i.itemId, i]));
    for (const item of items) {
      const submittedItem = itemPayloadMap.get(item.id);
      if (item.isTeam) {
        if (!submittedItem?.teamName || submittedItem.teamName.trim().length < 2) {
          return res.status(400).json({
            error: `Team name is required for ${item.title}.`,
          });
        }
        const additionalMembers = (submittedItem.teamMembers || []).filter((m) => m.name.trim().length > 0);
        const totalMembers = 1 + additionalMembers.length; // Team lead + extra members
        if (totalMembers < item.minTeamMembers || totalMembers > item.maxTeamMembers) {
          return res.status(400).json({
            error: `${item.title} requires ${item.minTeamMembers} to ${item.maxTeamMembers} participants (including you as team lead).`,
          });
        }
      }
    }

    // Validate payment fields when payable amount > 0
    let utrNormalized: string | null = null;
    let screenshotBuffer: Buffer | null = null;

    if (totalAmount > 0) {
      const rawUtr = (data.utr || '').trim().toUpperCase().replace(/\s+/g, '');
      if (!rawUtr || !/^[A-Z0-9\-_]{6,40}$/.test(rawUtr)) {
        return res.status(400).json({
          error: 'Enter a valid UTR / Transaction Reference (6–40 alphanumeric characters).',
          field: 'utr',
        });
      }
      utrNormalized = rawUtr;

      if (!data.screenshot || !data.screenshot.base64Data) {
        return res.status(400).json({
          error: 'Payment screenshot upload is required.',
          field: 'screenshot',
        });
      }

      const base64Body = data.screenshot.base64Data.includes(',')
        ? data.screenshot.base64Data.split(',')[1]
        : data.screenshot.base64Data;
      screenshotBuffer = Buffer.from(base64Body, 'base64');

      if (
        screenshotBuffer.length === 0 ||
        screenshotBuffer.length > 3 * 1024 * 1024 ||
        !isValidImageSignature(screenshotBuffer, data.screenshot.mimeType)
      ) {
        return res.status(400).json({
          error: 'Payment screenshot must be a valid PNG, JPG, or WEBP image under 3 MB.',
          field: 'screenshot',
        });
      }
    } else if (data.utr && data.utr.trim().length > 0) {
      utrNormalized = data.utr.trim().toUpperCase().replace(/\s+/g, '');
    }

    const registrationRef = generateRef();
    const eventsSummary = items.map((i) => `${i.title} (₹${i.appliedFee})`).join('; ');
    const teamSummary = items
      .filter((i) => i.isTeam)
      .map((i) => {
        const sub = itemPayloadMap.get(i.id);
        const members = (sub?.teamMembers || []).map((m) => m.name).filter(Boolean).join(', ');
        return `${i.title}: ${sub?.teamName || 'Team'}${members ? ` [${members}]` : ''}`;
      })
      .join(' | ');

    let sheetsSynced = false;

    if (useSheets) {
      const createdAtIso = new Date().toISOString();
      const storedEvents = items.map((item) => {
        const subItem = itemPayloadMap.get(item.id);
        const members = (subItem?.teamMembers || [])
          .filter((m) => m.name.trim().length > 0)
          .map((m) => ({
            name: m.name.trim(),
            email: m.email || null,
            phone: m.phone || null,
          }));
        return {
          itemId: item.id,
          itemType: item.itemType,
          itemTitle: item.title,
          feeAmount: item.appliedFee,
          teamName: subItem?.teamName || null,
          teamMembers: members,
        };
      });

      const sheetSave = await submitRegistrationToSheets({
        registration: {
          registrationRef,
          fullName: data.fullName,
          googleEmail: session.email,
          phone: data.phone,
          participantType: data.participantType,
          collegeName,
          internalRegNo,
          totalAmount,
          utr: utrNormalized,
          eventsList: eventsSummary,
          teamSummary,
          events: storedEvents,
          createdAt: createdAtIso,
        },
        screenshot:
          screenshotBuffer && data.screenshot
            ? {
                fileName: sanitizeUploadFilename(data.screenshot.fileName),
                mimeType: data.screenshot.mimeType,
                fileSize: screenshotBuffer.length,
                base64Data: screenshotBuffer.toString('base64'),
              }
            : null,
      });

      sheetsSynced = Boolean(sheetSave.sheetsSynced);
    } else if (pool) {
      const saved = await withTransaction(async (conn) => {
        // Ensure authenticated Google user record exists in MySQL
        await conn.execute(
          `INSERT INTO users (google_sub, email, name, avatar_url, role)
           VALUES (?, ?, ?, ?, 'participant')
           ON DUPLICATE KEY UPDATE
             name = VALUES(name),
             avatar_url = COALESCE(VALUES(avatar_url), avatar_url)`,
          [session.sub || `oauth_${session.email}`, session.email, session.name || data.fullName, session.avatarUrl || null]
        );

        const [uRows]: any = await conn.query('SELECT id FROM users WHERE email = ? LIMIT 1', [session.email]);
        if (!uRows || uRows.length === 0) {
          throw new Error('Authenticated user record not found in database.');
        }
        const userId = uRows[0].id;

        // Insert registration (status strictly PENDING)
        const [regResult]: any = await conn.execute(
          `INSERT INTO registrations (
            registration_ref, user_id, full_name, google_email, phone,
            participant_type, college_name, internal_reg_no, rules_accepted,
            total_amount, utr_normalized, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 'PENDING')`,
          [
            registrationRef,
            userId,
            data.fullName,
            session.email,
            data.phone,
            data.participantType,
            collegeName,
            internalRegNo,
            totalAmount,
            utrNormalized,
          ]
        );

        const registrationId = regResult.insertId;

        // Insert selected events & team members
        for (const item of items) {
          const subItem = itemPayloadMap.get(item.id);
          const [evRes]: any = await conn.execute(
            `INSERT INTO registration_events (registration_id, item_id, item_type, item_title, fee_amount, team_name)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [registrationId, item.id, item.itemType, item.title, item.appliedFee, subItem?.teamName || null]
          );
          const regEventId = evRes.insertId;

          if (subItem?.teamMembers && subItem.teamMembers.length > 0) {
            for (const member of subItem.teamMembers) {
              if (member.name.trim()) {
                await conn.execute(
                  `INSERT INTO registration_team_members (registration_event_id, member_name, member_email, member_phone)
                   VALUES (?, ?, ?, ?)`,
                  [regEventId, member.name.trim(), member.email || null, member.phone || null]
                );
              }
            }
          }
        }

        // Store screenshot securely in DB if uploaded
        if (screenshotBuffer && data.screenshot) {
          await conn.execute(
            `INSERT INTO payment_screenshots (registration_id, mime_type, file_size, file_name, image_data)
             VALUES (?, ?, ?, ?, ?)`,
            [
              registrationId,
              data.screenshot.mimeType,
              screenshotBuffer.length,
              sanitizeUploadFilename(data.screenshot.fileName),
              screenshotBuffer,
            ]
          );
        }

        // Log initial audit entry
        await conn.execute(
          `INSERT INTO audit_logs (registration_id, admin_email, action, reason)
           VALUES (?, ?, 'CREATED', 'Participant submitted registration awaiting verification')`,
          [registrationId, session.email]
        );

        return { registrationId, registrationRef };
      });

      const sheetResult = await appendRegistrationToSheet({
        registrationRef: saved.registrationRef,
        fullName: data.fullName,
        googleEmail: session.email,
        phone: data.phone,
        participantType: data.participantType,
        collegeName,
        internalRegNo,
        eventsList: eventsSummary,
        teamSummary,
        totalAmount,
        utr: utrNormalized,
        status: 'PENDING',
        createdAt: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      });

      sheetsSynced = sheetResult.synced;

      if (sheetResult.synced) {
        await pool
          .execute('UPDATE registrations SET sheets_synced = 1 WHERE id = ?', [saved.registrationId])
          .catch((syncMarkErr) => {
            console.error('Non-fatal sheets_synced update error:', syncMarkErr);
          });
      }
    }

    let pendingEmailSent = false;
    try {
      const mailRes = await sendPendingRegistrationEmail({
        registrationRef,
        fullName: data.fullName,
        googleEmail: session.email,
        phone: data.phone,
        participantType: data.participantType,
        collegeName,
        internalRegNo,
        totalAmount,
        utr: utrNormalized,
        events: items.map((item) => {
          const sub = itemPayloadMap.get(item.id);
          return {
            itemTitle: item.title,
            itemType: item.itemType,
            feeAmount: item.appliedFee,
            teamName: sub?.teamName || null,
            teamMembers: (sub?.teamMembers || [])
              .filter((m) => m.name.trim().length > 0)
              .map((m) => ({ name: m.name.trim() })),
          };
        }),
      });
      pendingEmailSent = Boolean(mailRes.sent);
    } catch (mailErr: any) {
      console.error('Non-fatal pending confirmation email error:', mailErr?.message || mailErr);
    }

    return res.status(201).json({
      registrationRef,
      status: 'PENDING',
      totalAmount,
      utr: utrNormalized,
      sheetsSynced,
      pendingEmailSent,
      events: items.map((i) => ({
        itemId: i.id,
        itemTitle: i.title,
        itemType: i.itemType,
        feeAmount: i.appliedFee,
      })),
    });
  } catch (err: any) {
    if (err instanceof SheetsStoreError) {
      if (err.code === 'DUP_UTR') {
        return res.status(409).json({
          error: err.message,
          field: 'utr',
        });
      }
      if (err.code === 'DUP_EMAIL') {
        return res.status(409).json({
          error: err.message,
          field: 'google_email',
        });
      }
    }
    // Handle MySQL UNIQUE constraint violation (ER_DUP_ENTRY = 1062)
    if (err?.code === 'ER_DUP_ENTRY' || err?.errno === 1062) {
      const msg = String(err?.sqlMessage || err?.message || '');
      if (msg.includes('utr_normalized') || msg.includes('uq_utr')) {
        return res.status(409).json({
          error: 'Duplicate UTR: This UTR / transaction reference has already been submitted by another registration.',
          field: 'utr',
        });
      }
      if (msg.includes('google_email')) {
        return res.status(409).json({
          error: 'A registration has already been submitted using this Google account.',
          field: 'google_email',
        });
      }
      return res.status(409).json({
        error: 'Duplicate registration or transaction reference detected.',
      });
    }

    const dbConnErrorCodes = new Set([
      'ER_ACCESS_DENIED_ERROR',
      'ER_DBACCESS_DENIED_ERROR',
      'ER_BAD_DB_ERROR',
      'ECONNREFUSED',
      'ENOTFOUND',
      'ETIMEDOUT',
      'PROTOCOL_CONNECTION_LOST',
    ]);
    if (dbConnErrorCodes.has(String(err?.code || ''))) {
      console.error('Registration database connectivity error:', err?.code, err?.message);
      return res.status(503).json({
        error: 'Registration database is temporarily unavailable. Please try again in a moment.',
        code: 'DB_UNAVAILABLE',
      });
    }

    console.error('Registration submission error:', err?.code || 'ERR', err?.message || err);
    return res.status(500).json({
      error: 'Unable to save your registration right now due to a server error. Please try again.',
    });
  }
}
