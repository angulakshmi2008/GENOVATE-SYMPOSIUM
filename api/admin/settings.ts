import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { getSessionFromRequest, verifySameOriginRequest } from '../_lib/auth.js';
import { getInitializedPool, isDatabaseConfigured } from '../_lib/db.js';
import { isGoogleSheetsConfigured } from '../_lib/sheets.js';
import { listEventsFromDb } from '../_lib/events.js';
import {
  getPublicConfigFromSheets,
  saveEventsToSheets,
  saveSettingsToSheets,
} from '../_lib/sheets-store.js';

const updateSchema = z.object({
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  eventTime: z.string().max(20).nullable().optional(),
  dateDisplay: z.string().trim().min(3).max(120),
  whatsappGroupLink: z.string().trim().url().nullable().optional().or(z.literal('')),
  paymentQrDataUrl: z.string().max(2_000_000).nullable().optional(),
  paymentAccountDetails: z.string().max(2000).nullable().optional(),
  paymentInstructions: z.string().max(2000).nullable().optional(),
  internalRegnoRegex: z.string().min(2).max(120).optional(),
  sheetsSpreadsheetUrl: z.string().trim().url().nullable().optional().or(z.literal('')),
});

const eventPayloadSchema = z.object({
  id: z.string().trim().regex(/^[a-zA-Z0-9_-]{2,64}$/).optional(),
  number: z.number().int().min(1).max(999).optional(),
  title: z.string().trim().min(2, 'Event title is required').max(200),
  classification: z.enum(['technical', 'non_technical']),
  category: z.string().trim().min(2).max(120).optional(),
  eventDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format')
    .nullable()
    .optional()
    .or(z.literal('')),
  timing: z.string().trim().max(120).nullable().optional(),
  shortDescription: z.string().trim().max(1000).default(''),
  fullDescription: z.string().trim().max(10000).default(''),
  rules: z.array(z.string().trim().min(1).max(1000)).max(50).default([]),
  instructions: z.array(z.string().trim().min(1).max(1000)).max(50).default([]),
  feeAmount: z.number().int().min(0).max(50000),
  isTeam: z.boolean(),
  minTeamMembers: z.number().int().min(1).max(20),
  maxTeamMembers: z.number().int().min(1).max(20),
  teamSize: z.string().trim().max(120).nullable().optional(),
  venue: z.string().trim().max(255).nullable().optional(),
  duration: z.string().trim().max(120).nullable().optional(),
  coordinatorName: z.string().trim().max(255).nullable().optional(),
  coordinatorPhone: z.string().trim().max(30).nullable().optional(),
  registrationEnabled: z.boolean().default(true),
});

function formatTeamSizeLabel(isTeam: boolean, minMembers: number, maxMembers: number, custom?: string | null) {
  if (custom && custom.trim()) return custom.trim();
  if (!isTeam) return minMembers === maxMembers && minMembers === 1 ? null : `${minMembers}–${maxMembers} Participants`;
  return minMembers === maxMembers ? `${minMembers} Participants` : `${minMembers}–${maxMembers} Participants`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && !verifySameOriginRequest(req)) {
    return res.status(403).json({ error: 'Cross-origin request rejected.' });
  }

  const session = getSessionFromRequest(req);
  if (!session || session.role !== 'admin') {
    return res.status(401).json({ error: 'Unauthorized: Organizer admin session required.' });
  }

  const useMysql = isDatabaseConfigured();
  const useSheets = !useMysql && isGoogleSheetsConfigured();

  if (!useMysql && !useSheets) {
    return res.status(503).json({ error: 'Backend storage is not configured.' });
  }

  let pool: any = null;
  if (useMysql) {
    try {
      pool = await getInitializedPool();
    } catch (err: any) {
      console.error('[Admin Settings DB Error]', err?.code || 'ERR', err?.message || err);
      return res.status(503).json({ error: 'Unable to connect to MySQL database.' });
    }
  }

  if (req.method === 'GET') {
    if (useSheets) {
      try {
        const sheetsCfg = await getPublicConfigFromSheets();
        return res.status(200).json({
          settings: sheetsCfg.settings,
          events: sheetsCfg.events,
          googleSheetsConfigured: true,
        });
      } catch (err: any) {
        console.error('[Admin Settings Sheets Error]', err?.message || err);
        return res.status(503).json({ error: 'Unable to load settings from Google Sheets.' });
      }
    }

    const [rows]: any = await pool.query('SELECT * FROM symposium_settings WHERE id = 1 LIMIT 1');
    const row = rows?.[0];
    const events = await listEventsFromDb(pool);
    return res.status(200).json({
      settings: {
        eventDate: row?.event_date || '2027-02-01',
        eventTime: row?.event_time ?? '08:00',
        dateDisplay: row?.date_display || '01 – 02 February 2027',
        whatsappGroupLink: row?.whatsapp_group_link || null,
        paymentQrDataUrl: row?.payment_qr_data_url || null,
        paymentAccountDetails: row?.payment_account_details || null,
        paymentInstructions: row?.payment_instructions || '',
        internalRegnoRegex: row?.internal_regno_regex || '^[A-Za-z0-9\\-\\/]{6,20}$',
        sheetsSpreadsheetUrl: row?.sheets_spreadsheet_url || process.env.GOOGLE_SHEETS_URL || null,
      },
      events,
      googleSheetsConfigured: isGoogleSheetsConfigured(),
    });
  }

  if (req.method === 'POST' && req.body?.action === 'createEvent') {
    const parsed = eventPayloadSchema.safeParse(req.body.event);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid event payload.' });
    }
    const d = parsed.data;
    const minMembers = d.isTeam ? d.minTeamMembers : 1;
    const maxMembers = d.isTeam ? Math.max(minMembers, d.maxTeamMembers) : Math.max(1, d.maxTeamMembers);
    const categoryLabel =
      d.category?.trim() || (d.classification === 'technical' ? 'Technical' : 'Non-Technical');
    const teamSize = formatTeamSizeLabel(d.isTeam, minMembers, maxMembers, d.teamSize);

    if (useSheets) {
      const sheetsCfg = await getPublicConfigFromSheets();
      const maxOrder = sheetsCfg.events.reduce((m, e) => Math.max(m, e.number || 0), 0);
      const nextOrder = d.number ?? maxOrder + 1;
      const newId = d.id || `event-${Date.now()}`;
      const created = {
        id: newId,
        number: nextOrder,
        title: d.title,
        category: categoryLabel,
        classification: d.classification,
        eventDate: d.eventDate || null,
        timing: d.timing?.trim() || null,
        shortDescription: d.shortDescription,
        fullDescription: d.fullDescription,
        rules: d.rules,
        instructions: d.instructions,
        feeAmount: d.feeAmount,
        isTeam: d.isTeam,
        minTeamMembers: minMembers,
        maxTeamMembers: maxMembers,
        teamSize,
        participation: (d.isTeam ? 'Team' : 'Individual') as 'Team' | 'Individual',
        venue: d.venue || null,
        duration: d.duration || null,
        coordinatorName: d.coordinatorName || null,
        coordinatorPhone: d.coordinatorPhone || null,
        registrationEnabled: d.registrationEnabled,
      };
      const updatedEvents = [...sheetsCfg.events.filter((e) => e.id !== newId), created].sort(
        (a, b) => a.number - b.number
      );
      await saveEventsToSheets(updatedEvents);
      return res.status(201).json({ ok: true, events: updatedEvents });
    }

    const [maxRows]: any = await pool.query('SELECT COALESCE(MAX(sort_order), 0) AS maxOrder FROM events');
    const nextOrder = d.number ?? Number(maxRows?.[0]?.maxOrder || 0) + 1;
    const newId = d.id || `event-${Date.now()}`;

    await pool.execute(
      `INSERT INTO events (
        id, sort_order, title, category, classification, event_date, event_timing,
        short_description, full_description, rules_json, instructions_json,
        fee_amount, is_team, min_team_members, max_team_members,
        team_size, venue, duration, coordinator_name, coordinator_phone, is_enabled
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId,
        nextOrder,
        d.title,
        categoryLabel,
        d.classification,
        d.eventDate || null,
        d.timing?.trim() || null,
        d.shortDescription,
        d.fullDescription,
        JSON.stringify(d.rules),
        JSON.stringify(d.instructions),
        d.feeAmount,
        d.isTeam ? 1 : 0,
        minMembers,
        maxMembers,
        teamSize,
        d.venue || null,
        d.duration || null,
        d.coordinatorName || null,
        d.coordinatorPhone || null,
        d.registrationEnabled ? 1 : 0,
      ]
    );

    const events = await listEventsFromDb(pool);
    return res.status(201).json({ ok: true, events });
  }

  if (req.method === 'PUT' && req.body?.action === 'updateEvent') {
    const parsed = eventPayloadSchema.extend({ id: z.string().trim().min(2).max(64) }).safeParse(req.body.event);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid event update payload.' });
    }
    const d = parsed.data;
    const minMembers = d.isTeam ? d.minTeamMembers : 1;
    const maxMembers = d.isTeam ? Math.max(minMembers, d.maxTeamMembers) : Math.max(1, d.maxTeamMembers);
    const categoryLabel =
      d.category?.trim() || (d.classification === 'technical' ? 'Technical' : 'Non-Technical');
    const teamSize = formatTeamSizeLabel(d.isTeam, minMembers, maxMembers, d.teamSize);

    if (useSheets) {
      const sheetsCfg = await getPublicConfigFromSheets();
      const idx = sheetsCfg.events.findIndex((e) => e.id === d.id);
      if (idx < 0) {
        return res.status(404).json({ error: 'Event not found in storage.' });
      }
      const nextEvents = [...sheetsCfg.events];
      nextEvents[idx] = {
        ...nextEvents[idx],
        title: d.title,
        category: categoryLabel,
        classification: d.classification,
        eventDate: d.eventDate || null,
        timing: d.timing?.trim() || null,
        shortDescription: d.shortDescription,
        fullDescription: d.fullDescription,
        rules: d.rules,
        instructions: d.instructions,
        feeAmount: d.feeAmount,
        isTeam: d.isTeam,
        minTeamMembers: minMembers,
        maxTeamMembers: maxMembers,
        teamSize,
        participation: (d.isTeam ? 'Team' : 'Individual') as 'Team' | 'Individual',
        venue: d.venue || null,
        duration: d.duration || null,
        coordinatorName: d.coordinatorName || null,
        coordinatorPhone: d.coordinatorPhone || null,
        registrationEnabled: d.registrationEnabled,
      };
      await saveEventsToSheets(nextEvents);
      return res.status(200).json({ ok: true, events: nextEvents });
    }

    const [result]: any = await pool.execute(
      `UPDATE events
       SET title = ?,
           category = ?,
           classification = ?,
           event_date = ?,
           event_timing = ?,
           short_description = ?,
           full_description = ?,
           rules_json = ?,
           instructions_json = ?,
           fee_amount = ?,
           is_team = ?,
           min_team_members = ?,
           max_team_members = ?,
           team_size = ?,
           venue = ?,
           duration = ?,
           coordinator_name = ?,
           coordinator_phone = ?,
           is_enabled = ?
       WHERE id = ?`,
      [
        d.title,
        categoryLabel,
        d.classification,
        d.eventDate || null,
        d.timing?.trim() || null,
        d.shortDescription,
        d.fullDescription,
        JSON.stringify(d.rules),
        JSON.stringify(d.instructions),
        d.feeAmount,
        d.isTeam ? 1 : 0,
        minMembers,
        maxMembers,
        teamSize,
        d.venue || null,
        d.duration || null,
        d.coordinatorName || null,
        d.coordinatorPhone || null,
        d.registrationEnabled ? 1 : 0,
        d.id,
      ]
    );

    if (!result?.affectedRows) {
      return res.status(404).json({ error: 'Event not found in database.' });
    }

    const events = await listEventsFromDb(pool);
    return res.status(200).json({ ok: true, events });
  }

  if (req.method === 'PUT') {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings data.' });
    }

    const d = parsed.data;

    // Validate regex compiles cleanly
    if (d.internalRegnoRegex) {
      try {
        new RegExp(d.internalRegnoRegex);
      } catch {
        return res.status(400).json({ error: 'Invalid regular expression for internal registration number.' });
      }
    }

    if (useSheets) {
      await saveSettingsToSheets({
        eventDate: d.eventDate,
        eventTime: d.eventTime || null,
        dateDisplay: d.dateDisplay,
        whatsappGroupLink: d.whatsappGroupLink || null,
        paymentQrDataUrl: d.paymentQrDataUrl || null,
        paymentAccountDetails: d.paymentAccountDetails || null,
        paymentInstructions: d.paymentInstructions || null,
        internalRegnoRegex: d.internalRegnoRegex || '^[A-Za-z0-9\\-\\/]{6,20}$',
        sheetsSpreadsheetUrl: d.sheetsSpreadsheetUrl || null,
      });
      return res.status(200).json({ ok: true });
    }

    await pool.execute(
      `UPDATE symposium_settings
       SET event_date = ?,
           event_time = ?,
           date_display = ?,
           whatsapp_group_link = ?,
           payment_qr_data_url = ?,
           payment_account_details = ?,
           payment_instructions = ?,
           internal_regno_regex = ?,
           sheets_spreadsheet_url = ?
       WHERE id = 1`,
      [
        d.eventDate,
        d.eventTime || null,
        d.dateDisplay,
        d.whatsappGroupLink || null,
        d.paymentQrDataUrl || null,
        d.paymentAccountDetails || null,
        d.paymentInstructions || null,
        d.internalRegnoRegex || '^[A-Za-z0-9\\-\\/]{6,20}$',
        d.sheetsSpreadsheetUrl || null,
      ]
    );

    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
