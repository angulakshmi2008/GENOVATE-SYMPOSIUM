import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSessionFromRequest } from '../_lib/auth.js';
import { getInitializedPool, isDatabaseConfigured } from '../_lib/db.js';
import { isGoogleSheetsConfigured } from '../_lib/sheets.js';
import { exportAllFromSheets } from '../_lib/sheets-store.js';

function escapeCsv(val: any): string {
  let s = val === null || val === undefined ? '' : String(val);
  // Neutralize spreadsheet formula injection while allowing plain numeric negatives
  if (/^[=+@\t\r]/.test(s) || (/^-/.test(s) && !/^-\d+(\.\d+)?$/.test(s))) {
    s = `'${s}`;
  }
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const session = getSessionFromRequest(req);
  if (!session || session.role !== 'admin') {
    return res.status(401).json({ error: 'Unauthorized: Admin access required.' });
  }

  const useMysql = isDatabaseConfigured();
  const useSheets = !useMysql && isGoogleSheetsConfigured();

  if (!useMysql && !useSheets) {
    return res.status(503).json({ error: 'Storage not configured.' });
  }

  const format = String(req.query.format || 'csv').toLowerCase();

  try {
    if (useSheets) {
      const exported = await exportAllFromSheets();
      if (format === 'backup' || format === 'json') {
        const snapshot = {
          exportedAt: new Date().toISOString(),
          exportedBy: session.email,
          storageBackend: 'sheets',
          settings: exported.settings,
          registrations: exported.registrations,
        };
        const fileName = `genovate-2027-backup-${new Date().toISOString().split('T')[0]}.json`;
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        return res.status(200).send(JSON.stringify(snapshot, null, 2));
      }

      const headers = [
        'Registration Ref',
        'Full Name',
        'Google Email',
        'Phone',
        'Participant Type',
        'College / Institution',
        'Internal Reg No',
        'Selected Events',
        'Team Details',
        'Total Fee (INR)',
        'UTR Reference',
        'Status',
        'Status Reason',
        'Reviewed By',
        'Reviewed At',
        'Submitted At',
      ];
      const lines = [headers.map(escapeCsv).join(',')];

      for (const r of exported.registrations) {
        const rEvents = r.events || [];
        const evNames = rEvents.map((e) => `${e.itemTitle} (₹${e.feeAmount})`).join('; ');
        const teamDesc = rEvents
          .filter((e) => e.teamName)
          .map((e) => {
            const ms = (e.teamMembers || []).map((m) => m.name).join(', ');
            return `${e.itemTitle}: ${e.teamName}${ms ? ` [${ms}]` : ''}`;
          })
          .join(' | ');

        lines.push(
          [
            r.registrationRef,
            r.fullName,
            r.googleEmail,
            r.phone,
            r.participantType,
            r.collegeName,
            r.internalRegNo || '',
            evNames,
            teamDesc,
            r.totalAmount,
            r.utr || '',
            r.status,
            r.statusReason || '',
            r.reviewedBy || '',
            r.reviewedAt || '',
            r.createdAt,
          ]
            .map(escapeCsv)
            .join(',')
        );
      }

      const fileName = `genovate-2027-registrations-${new Date().toISOString().split('T')[0]}.csv`;
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      return res.status(200).send(lines.join('\n'));
    }

    const pool = await getInitializedPool();
    const [regs]: any = await pool.query('SELECT * FROM registrations ORDER BY created_at DESC');
    const [events]: any = await pool.query('SELECT * FROM registration_events');
    const [members]: any = await pool.query('SELECT * FROM registration_team_members');
    const [logs]: any = await pool.query('SELECT * FROM audit_logs ORDER BY created_at DESC');

    if (format === 'backup' || format === 'json') {
      const [settings]: any = await pool.query('SELECT * FROM symposium_settings WHERE id = 1');
      const snapshot = {
        exportedAt: new Date().toISOString(),
        exportedBy: session.email,
        settings: settings?.[0] || null,
        registrations: regs,
        registrationEvents: events,
        registrationTeamMembers: members,
        auditLogs: logs,
      };
      const fileName = `genovate-2027-backup-${new Date().toISOString().split('T')[0]}.json`;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      return res.status(200).send(JSON.stringify(snapshot, null, 2));
    }

    // Build CSV
    const eventsByReg = new Map<number, any[]>();
    for (const ev of events) {
      if (!eventsByReg.has(ev.registration_id)) eventsByReg.set(ev.registration_id, []);
      eventsByReg.get(ev.registration_id)!.push(ev);
    }

    const membersByEvent = new Map<number, any[]>();
    for (const m of members) {
      if (!membersByEvent.has(m.registration_event_id)) membersByEvent.set(m.registration_event_id, []);
      membersByEvent.get(m.registration_event_id)!.push(m);
    }

    const headers = [
      'Registration Ref',
      'Full Name',
      'Google Email',
      'Phone',
      'Participant Type',
      'College / Institution',
      'Internal Reg No',
      'Selected Events',
      'Team Details',
      'Total Fee (INR)',
      'UTR Reference',
      'Status',
      'Status Reason',
      'Reviewed By',
      'Reviewed At',
      'Submitted At',
    ];

    const lines = [headers.map(escapeCsv).join(',')];

    for (const r of regs) {
      const rEvents = eventsByReg.get(r.id) || [];
      const evNames = rEvents.map((e: any) => `${e.item_title} (₹${e.fee_amount})`).join('; ');
      const teamDesc = rEvents
        .filter((e: any) => e.team_name)
        .map((e: any) => {
          const ms = (membersByEvent.get(e.id) || []).map((m: any) => m.member_name).join(', ');
          return `${e.item_title}: ${e.team_name}${ms ? ` [${ms}]` : ''}`;
        })
        .join(' | ');

      lines.push(
        [
          r.registration_ref,
          r.full_name,
          r.google_email,
          r.phone,
          r.participant_type,
          r.college_name,
          r.internal_reg_no || '',
          evNames,
          teamDesc,
          r.total_amount,
          r.utr_normalized || '',
          r.status,
          r.status_reason || '',
          r.reviewed_by || '',
          r.reviewed_at || '',
          r.created_at,
        ]
          .map(escapeCsv)
          .join(',')
      );
    }

    const fileName = `genovate-2027-registrations-${new Date().toISOString().split('T')[0]}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    return res.status(200).send(lines.join('\n'));
  } catch (err) {
    console.error('Export error:', err);
    return res.status(500).json({ error: 'Failed to export records.' });
  }
}
