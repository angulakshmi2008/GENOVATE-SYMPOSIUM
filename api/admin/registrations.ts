import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { getSessionFromRequest, verifySameOriginRequest } from '../_lib/auth.js';
import { getInitializedPool, isDatabaseConfigured, withTransaction } from '../_lib/db.js';
import { appendRegistrationToSheet, isGoogleSheetsConfigured, updateStatusInSheet } from '../_lib/sheets.js';
import {
  SheetsStoreError,
  applyAdminActionInSheets,
  listAdminRegistrationsFromSheets,
} from '../_lib/sheets-store.js';
import { generateAttendanceCode, sendAcceptanceEmail } from '../_lib/email.js';

class RegistrationNotFoundError extends Error {}

const actionSchema = z.object({
  registrationId: z.number().int().positive(),
  action: z.enum(['APPROVED', 'REJECTED', 'FLAGGED', 'SYNC_SHEET']),
  reason: z.string().trim().max(1000).optional(),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const session = getSessionFromRequest(req);
  if (!session || session.role !== 'admin') {
    return res.status(401).json({ error: 'Unauthorized: Organizer admin session required.' });
  }

  const useMysql = isDatabaseConfigured();
  const useSheets = !useMysql && isGoogleSheetsConfigured();

  if (!useMysql && !useSheets) {
    return res.status(503).json({ error: 'Backend storage is not configured.' });
  }

  if (req.method === 'GET') {
    try {
      const q = String(req.query.q || '').trim().toLowerCase();
      const status = String(req.query.status || 'ALL').toUpperCase();
      const type = String(req.query.type || 'ALL').toLowerCase();

      if (useSheets) {
        const registrations = await listAdminRegistrationsFromSheets({ q, status, type });
        return res.status(200).json({ registrations });
      }

      const pool = await getInitializedPool();

      const conditions: string[] = [];
      const params: any[] = [];

      if (status !== 'ALL' && ['PENDING', 'APPROVED', 'REJECTED', 'FLAGGED'].includes(status)) {
        conditions.push('r.status = ?');
        params.push(status);
      }

      if (type !== 'all' && ['internal', 'external'].includes(type)) {
        conditions.push('r.participant_type = ?');
        params.push(type);
      }

      if (q) {
        conditions.push(
          `(LOWER(r.full_name) LIKE ? OR LOWER(r.registration_ref) LIKE ? OR LOWER(r.college_name) LIKE ? OR LOWER(r.phone) LIKE ? OR LOWER(COALESCE(r.utr_normalized, '')) LIKE ? OR LOWER(r.google_email) LIKE ?)`
        );
        const like = `%${q}%`;
        params.push(like, like, like, like, like, like);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const [rows]: any = await pool.query(
        `SELECT r.id, r.registration_ref, r.full_name, r.google_email, r.phone,
                r.participant_type, r.college_name, r.internal_reg_no, r.total_amount,
                r.utr_normalized, r.status, r.status_reason, r.reviewed_by, r.reviewed_at,
                r.sheets_synced, r.created_at,
                IF(ps.id IS NOT NULL, 1, 0) AS has_screenshot
         FROM registrations r
         LEFT JOIN payment_screenshots ps ON ps.registration_id = r.id
         ${whereClause}
         ORDER BY r.created_at DESC`,
        params
      );

      if (!rows || rows.length === 0) {
        return res.status(200).json({ registrations: [] });
      }

      const regIds = rows.map((r: any) => r.id);
      const [eventRows]: any = await pool.query(
        `SELECT id, registration_id, item_id, item_type, item_title, fee_amount, team_name
         FROM registration_events
         WHERE registration_id IN (?)`,
        [regIds]
      );

      const eventIds = eventRows.map((e: any) => e.id);
      let memberRows: any[] = [];
      if (eventIds.length > 0) {
        const [mRows]: any = await pool.query(
          `SELECT registration_event_id, member_name, member_email, member_phone
           FROM registration_team_members
           WHERE registration_event_id IN (?)`,
          [eventIds]
        );
        memberRows = mRows;
      }

      const [auditRows]: any = await pool.query(
        `SELECT registration_id, admin_email, action, reason, created_at
         FROM audit_logs
         WHERE registration_id IN (?)
         ORDER BY created_at DESC`,
        [regIds]
      );

      const membersByEvent = new Map<number, any[]>();
      for (const m of memberRows) {
        if (!membersByEvent.has(m.registration_event_id)) membersByEvent.set(m.registration_event_id, []);
        membersByEvent.get(m.registration_event_id)!.push({
          name: m.member_name,
          email: m.member_email,
          phone: m.member_phone,
        });
      }

      const eventsByReg = new Map<number, any[]>();
      for (const ev of eventRows) {
        if (!eventsByReg.has(ev.registration_id)) eventsByReg.set(ev.registration_id, []);
        eventsByReg.get(ev.registration_id)!.push({
          itemId: ev.item_id,
          itemType: ev.item_type,
          itemTitle: ev.item_title,
          feeAmount: ev.fee_amount,
          teamName: ev.team_name,
          teamMembers: membersByEvent.get(ev.id) || [],
        });
      }

      const logsByReg = new Map<number, any[]>();
      for (const log of auditRows) {
        if (!logsByReg.has(log.registration_id)) logsByReg.set(log.registration_id, []);
        logsByReg.get(log.registration_id)!.push({
          adminEmail: log.admin_email,
          action: log.action,
          reason: log.reason,
          createdAt: log.created_at,
        });
      }

      const registrations = rows.map((r: any) => ({
        id: r.id,
        registrationRef: r.registration_ref,
        fullName: r.full_name,
        googleEmail: r.google_email,
        phone: r.phone,
        participantType: r.participant_type,
        collegeName: r.college_name,
        internalRegNo: r.internal_reg_no,
        totalAmount: r.total_amount,
        utr: r.utr_normalized,
        status: r.status,
        statusReason: r.status_reason,
        reviewedBy: r.reviewed_by,
        reviewedAt: r.reviewed_at,
        sheetsSynced: Boolean(r.sheets_synced),
        hasScreenshot: Boolean(r.has_screenshot),
        createdAt: r.created_at,
        events: eventsByReg.get(r.id) || [],
        auditLogs: logsByReg.get(r.id) || [],
      }));

      return res.status(200).json({ registrations });
    } catch (err) {
      console.error('Admin registrations fetch error:', err);
      return res.status(500).json({ error: 'Failed to retrieve registrations from database.' });
    }
  }

  if (req.method === 'POST') {
    if (!verifySameOriginRequest(req)) {
      return res.status(403).json({ error: 'Cross-origin request rejected.' });
    }
    const parsed = actionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid verification action payload.' });
    }

    const { registrationId, action, reason } = parsed.data;

    if ((action === 'REJECTED' || action === 'FLAGGED') && (!reason || reason.trim().length < 3)) {
      return res.status(400).json({
        error: `A clear reason is required when marking a registration as ${action}.`,
      });
    }

    if (useSheets) {
      try {
        const result = await applyAdminActionInSheets({
          registrationId,
          action,
          reason,
          adminEmail: session.email,
        });

        let acceptanceEmailSent = false;
        let attendanceCode: string | null = action === 'APPROVED' ? generateAttendanceCode(result.registrationRef) : null;
        if (action === 'APPROVED' && result.registration) {
          try {
            const mailRes = await sendAcceptanceEmail({
              registrationRef: result.registration.registrationRef,
              fullName: result.registration.fullName,
              googleEmail: result.registration.googleEmail,
              phone: result.registration.phone,
              participantType: result.registration.participantType,
              collegeName: result.registration.collegeName,
              internalRegNo: result.registration.internalRegNo,
              totalAmount: result.registration.totalAmount,
              utr: result.registration.utr,
              events: (result.registration.events || []).map((ev) => ({
                itemTitle: ev.itemTitle,
                itemType: ev.itemType,
                feeAmount: ev.feeAmount,
                teamName: ev.teamName,
                teamMembers: ev.teamMembers || [],
              })),
            });
            acceptanceEmailSent = Boolean(mailRes.sent);
            attendanceCode = mailRes.attendanceCode;
          } catch (mailErr: any) {
            console.error('Non-fatal acceptance email error (sheets):', mailErr?.message || mailErr);
          }
        }

        return res.status(200).json({
          ok: true,
          registrationRef: result.registrationRef,
          status: result.status,
          sheetsSynced: result.sheetsSynced,
          acceptanceEmailSent,
          attendanceCode,
        });
      } catch (err: any) {
        if (err instanceof SheetsStoreError && err.code === 'NOT_FOUND') {
          return res.status(404).json({ error: 'Registration record not found.' });
        }
        console.error('Admin sheets store action error:', err);
        return res.status(500).json({ error: 'Failed to update registration status.' });
      }
    }

    if (action === 'SYNC_SHEET') {
      try {
        const pool = await getInitializedPool();
        const [regRows]: any = await pool.query('SELECT * FROM registrations WHERE id = ? LIMIT 1', [registrationId]);
        if (!regRows || regRows.length === 0) {
          return res.status(404).json({ error: 'Registration record not found.' });
        }
        const reg = regRows[0];
        const [evRows]: any = await pool.query(
          'SELECT id, item_title, fee_amount, team_name FROM registration_events WHERE registration_id = ?',
          [registrationId]
        );
        const evIds = evRows.map((e: any) => e.id);
        let memberRows: any[] = [];
        if (evIds.length > 0) {
          const [mRows]: any = await pool.query(
            'SELECT registration_event_id, member_name FROM registration_team_members WHERE registration_event_id IN (?)',
            [evIds]
          );
          memberRows = mRows;
        }

        const eventsSummary = evRows.map((e: any) => `${e.item_title} (₹${e.fee_amount})`).join('; ');
        const teamSummary = evRows
          .filter((e: any) => e.team_name)
          .map((e: any) => {
            const members = memberRows
              .filter((m: any) => m.registration_event_id === e.id)
              .map((m: any) => m.member_name)
              .join(', ');
            return `${e.item_title}: ${e.team_name}${members ? ` [${members}]` : ''}`;
          })
          .join(' | ');

        const syncRes = await appendRegistrationToSheet({
          registrationRef: reg.registration_ref,
          fullName: reg.full_name,
          googleEmail: reg.google_email,
          phone: reg.phone,
          participantType: reg.participant_type,
          collegeName: reg.college_name,
          internalRegNo: reg.internal_reg_no,
          eventsList: eventsSummary,
          teamSummary,
          totalAmount: reg.total_amount,
          utr: reg.utr_normalized,
          status: reg.status,
          createdAt: new Date(reg.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
        });

        if (syncRes.synced) {
          await pool.execute('UPDATE registrations SET sheets_synced = 1 WHERE id = ?', [registrationId]);
        }

        return res.status(syncRes.synced ? 200 : 502).json({
          ok: syncRes.synced,
          registrationRef: reg.registration_ref,
          sheetsSynced: syncRes.synced,
          error: syncRes.error,
        });
      } catch (err: any) {
        console.error('Admin sheet retry sync error:', err);
        return res.status(500).json({ error: 'Retry sync failed due to a server error.' });
      }
    }

    try {
      const regRef = await withTransaction(async (conn) => {
        const [rows]: any = await conn.query(
          'SELECT id, registration_ref FROM registrations WHERE id = ? LIMIT 1',
          [registrationId]
        );
        if (!rows || rows.length === 0) {
          throw new RegistrationNotFoundError('Registration record not found.');
        }

        await conn.execute(
          `UPDATE registrations
           SET status = ?, status_reason = ?, reviewed_by = ?, reviewed_at = NOW()
           WHERE id = ?`,
          [action, reason?.trim() || null, session.email, registrationId]
        );

        await conn.execute(
          `INSERT INTO audit_logs (registration_id, admin_email, action, reason)
           VALUES (?, ?, ?, ?)`,
          [registrationId, session.email, action, reason?.trim() || null]
        );

        return rows[0].registration_ref as string;
      });

      await updateStatusInSheet(regRef, action);

      let acceptanceEmailSent = false;
      let attendanceCode: string | null = action === 'APPROVED' ? generateAttendanceCode(regRef) : null;
      if (action === 'APPROVED') {
        try {
          const pool = await getInitializedPool();
          const [regRows]: any = await pool.query('SELECT * FROM registrations WHERE id = ? LIMIT 1', [registrationId]);
          const [evRows]: any = await pool.query(
            'SELECT id, item_title, item_type, fee_amount, team_name FROM registration_events WHERE registration_id = ?',
            [registrationId]
          );
          const evIds = (evRows || []).map((e: any) => e.id);
          let memberRows: any[] = [];
          if (evIds.length > 0) {
            const [mRows]: any = await pool.query(
              'SELECT registration_event_id, member_name FROM registration_team_members WHERE registration_event_id IN (?)',
              [evIds]
            );
            memberRows = mRows || [];
          }
          const reg = regRows?.[0];
          if (reg) {
            const mailRes = await sendAcceptanceEmail({
              registrationRef: reg.registration_ref,
              fullName: reg.full_name,
              googleEmail: reg.google_email,
              phone: reg.phone,
              participantType: reg.participant_type,
              collegeName: reg.college_name,
              internalRegNo: reg.internal_reg_no,
              totalAmount: reg.total_amount,
              utr: reg.utr_normalized,
              events: (evRows || []).map((ev: any) => ({
                itemTitle: ev.item_title,
                itemType: ev.item_type,
                feeAmount: ev.fee_amount,
                teamName: ev.team_name,
                teamMembers: memberRows
                  .filter((m: any) => m.registration_event_id === ev.id)
                  .map((m: any) => ({ name: m.member_name })),
              })),
            });
            acceptanceEmailSent = Boolean(mailRes.sent);
            attendanceCode = mailRes.attendanceCode;
          }
        } catch (mailErr: any) {
          console.error('Non-fatal acceptance email error (mysql):', mailErr?.message || mailErr);
        }
      }

      return res.status(200).json({
        ok: true,
        registrationRef: regRef,
        status: action,
        acceptanceEmailSent,
        attendanceCode,
      });
    } catch (err: any) {
      if (err instanceof RegistrationNotFoundError) {
        return res.status(404).json({ error: 'Registration record not found.' });
      }
      console.error('Admin action error:', err);
      return res.status(500).json({ error: 'Failed to update registration status.' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
