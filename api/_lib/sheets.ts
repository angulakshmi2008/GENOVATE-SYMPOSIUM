export function isGoogleSheetsConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_APPS_SCRIPT_WEBHOOK_URL &&
      process.env.GOOGLE_APPS_SCRIPT_WEBHOOK_URL.trim().startsWith('https://') &&
      process.env.GOOGLE_APPS_SCRIPT_SECRET &&
      process.env.GOOGLE_APPS_SCRIPT_SECRET.trim().length >= 16
  );
}

export interface SheetRegistrationRow {
  registrationRef: string;
  fullName: string;
  googleEmail: string;
  phone: string;
  participantType: 'internal' | 'external';
  collegeName: string;
  internalRegNo: string | null;
  eventsList: string;
  teamSummary: string;
  totalAmount: number;
  utr: string | null;
  status: string;
  createdAt: string;
}

async function postToAppsScript(payload: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
  const webhookUrl = process.env.GOOGLE_APPS_SCRIPT_WEBHOOK_URL!.trim();
  const secret = process.env.GOOGLE_APPS_SCRIPT_SECRET!.trim();

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    redirect: 'follow',
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      ...payload,
      secret,
      spreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID || '1moQmyw4jJfhF6wT78o_Vc08-PhuUt4p5H8zS7tEm0No',
      tabName: process.env.GOOGLE_SHEETS_TAB_NAME || 'Registrations',
    }),
  });

  if (!response.ok) {
    return { ok: false, error: `Apps Script HTTP ${response.status}` };
  }

  const data = (await response.json()) as { ok?: boolean; error?: string };
  if (!data?.ok) {
    return { ok: false, error: data?.error || 'Apps Script rejected sync request' };
  }

  return { ok: true };
}

/**
 * Secondary idempotent sync to Google Sheets via Apps Script bridge.
 * Never throws or fails the primary MySQL registration transaction.
 */
export async function appendRegistrationToSheet(row: SheetRegistrationRow): Promise<{ synced: boolean; error?: string }> {
  if (!isGoogleSheetsConfigured()) {
    return {
      synced: false,
      error: 'Google Apps Script bridge is not configured (GOOGLE_APPS_SCRIPT_WEBHOOK_URL or GOOGLE_APPS_SCRIPT_SECRET missing).',
    };
  }

  try {
    // Strictly send only non-sensitive registration fields (never screenshots, passwords, or OAuth tokens)
    const sanitizedRow: SheetRegistrationRow = {
      registrationRef: row.registrationRef,
      createdAt: row.createdAt,
      fullName: row.fullName,
      googleEmail: row.googleEmail,
      phone: row.phone,
      participantType: row.participantType,
      collegeName: row.collegeName,
      internalRegNo: row.internalRegNo || '-',
      eventsList: row.eventsList,
      teamSummary: row.teamSummary || '-',
      totalAmount: Number(row.totalAmount || 0),
      utr: row.utr || 'N/A (Waived)',
      status: row.status,
    };

    const res = await postToAppsScript({
      mode: 'upsert',
      row: sanitizedRow,
    });

    return { synced: res.ok, error: res.error };
  } catch (err: any) {
    console.error('Google Apps Script sync error:', err);
    return { synced: false, error: err?.message || 'Apps Script sync failed' };
  }
}

export async function updateStatusInSheet(registrationRef: string, newStatus: string): Promise<{ synced: boolean; error?: string }> {
  if (!isGoogleSheetsConfigured()) {
    return { synced: false, error: 'Google Apps Script bridge not configured.' };
  }

  try {
    const res = await postToAppsScript({
      mode: 'updateStatus',
      registrationRef,
      status: newStatus,
    });
    return { synced: res.ok, error: res.error };
  } catch (err: any) {
    console.error('Google Apps Script status update error:', err);
    return { synced: false, error: err?.message || 'Apps Script status update failed' };
  }
}
