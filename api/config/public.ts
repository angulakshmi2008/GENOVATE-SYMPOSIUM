import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getInitializedPool, isDatabaseConfigured } from '../_lib/db.js';
import { getGoogleClientId, getGoogleClientSecret, isAdminConfigured, isAuthSecretConfigured, isGoogleOAuthConfigured } from '../_lib/auth.js';
import { isGoogleSheetsConfigured } from '../_lib/sheets.js';
import { DEFAULT_EVENTS_CATALOG, listEventsFromDb, OFFICIAL_SYMPOSIUM_DEFAULTS } from '../_lib/events.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const defaults = {
    eventDate: OFFICIAL_SYMPOSIUM_DEFAULTS.eventDate,
    eventTime: OFFICIAL_SYMPOSIUM_DEFAULTS.eventTime as string | null,
    dateDisplay: OFFICIAL_SYMPOSIUM_DEFAULTS.dateDisplay,
    whatsappGroupLink: null as string | null,
    paymentQrDataUrl: null as string | null,
    paymentAccountDetails: null as string | null,
    paymentInstructions:
      'Scan the official organizer QR code and submit the exact payable amount along with the transaction reference (UTR) and payment screenshot.',
    internalRegnoRegex: '^[A-Za-z0-9\\-\\/]{6,20}$',
  };

  let dbConnected = false;
  let settings = { ...defaults };
  let events = DEFAULT_EVENTS_CATALOG;

  if (isDatabaseConfigured()) {
    try {
      const pool = await getInitializedPool();
      const [rows]: any = await pool.query('SELECT * FROM symposium_settings WHERE id = 1 LIMIT 1');
      dbConnected = true;
      if (rows && rows.length > 0) {
        const row = rows[0];
        settings = {
          eventDate: row.event_date || defaults.eventDate,
          eventTime: row.event_time || null,
          dateDisplay: row.date_display || defaults.dateDisplay,
          whatsappGroupLink: row.whatsapp_group_link || null,
          paymentQrDataUrl: row.payment_qr_data_url || null,
          paymentAccountDetails: row.payment_account_details || null,
          paymentInstructions: row.payment_instructions || defaults.paymentInstructions,
          internalRegnoRegex: row.internal_regno_regex || defaults.internalRegnoRegex,
        };
      }
      events = await listEventsFromDb(pool);
    } catch {
      dbConnected = false;
    }
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    googleClientId: getGoogleClientId(),
    readiness: {
      databaseConfigured: isDatabaseConfigured(),
      databaseConnected: dbConnected,
      googleOAuthConfigured: isGoogleOAuthConfigured(),
      googleOAuthRedirectConfigured: Boolean(getGoogleClientSecret()),
      authSecretConfigured: isAuthSecretConfigured(),
      adminConfigured: isAdminConfigured(),
      googleSheetsConfigured: isGoogleSheetsConfigured(),
    },
    settings,
    events,
  });
}
