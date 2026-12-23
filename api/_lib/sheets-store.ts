import { DEFAULT_EVENTS_CATALOG, OFFICIAL_SYMPOSIUM_DEFAULTS, type CatalogEventRecord } from './events.js';
import { isGoogleSheetsConfigured } from './sheets.js';

export class SheetsStoreError extends Error {
  code: string;
  constructor(message: string, code = 'SHEETS_STORE_ERROR') {
    super(message);
    this.name = 'SheetsStoreError';
    this.code = code;
  }
}

export interface StoredTeamMember {
  name: string;
  email?: string | null;
  phone?: string | null;
}

export interface StoredRegistrationEvent {
  itemId: string;
  itemType: string;
  itemTitle: string;
  feeAmount: number;
  teamName: string | null;
  teamMembers: StoredTeamMember[];
}

export interface StoredAuditLog {
  adminEmail: string;
  action: string;
  reason: string | null;
  createdAt: string;
}

export interface StoredRegistrationRecord {
  id: number;
  registrationRef: string;
  fullName: string;
  googleEmail: string;
  phone: string;
  participantType: 'internal' | 'external';
  collegeName: string;
  internalRegNo: string | null;
  totalAmount: number;
  utr: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'FLAGGED';
  statusReason: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  sheetsSynced: boolean;
  hasScreenshot: boolean;
  createdAt: string;
  events: StoredRegistrationEvent[];
  auditLogs: StoredAuditLog[];
}

export function getDefaultSymposiumSettings() {
  return {
    eventDate: OFFICIAL_SYMPOSIUM_DEFAULTS.eventDate,
    eventTime: OFFICIAL_SYMPOSIUM_DEFAULTS.eventTime as string | null,
    dateDisplay: OFFICIAL_SYMPOSIUM_DEFAULTS.dateDisplay,
    whatsappGroupLink: null as string | null,
    paymentQrDataUrl: null as string | null,
    paymentAccountDetails: null as string | null,
    paymentInstructions:
      'Scan the official organizer QR code and submit the exact payable amount along with the transaction reference (UTR) and payment screenshot.',
    internalRegnoRegex: '^[A-Za-z0-9\\-\\/]{6,20}$',
    sheetsSpreadsheetUrl: process.env.GOOGLE_SHEETS_URL || null,
  };
}

async function callAppsScript<T = any>(body: Record<string, any>, timeoutMs = 15000): Promise<T> {
  if (!isGoogleSheetsConfigured()) {
    throw new SheetsStoreError('Google Sheets Apps Script bridge is not configured.', 'NOT_CONFIGURED');
  }

  const webhookUrl = process.env.GOOGLE_APPS_SCRIPT_WEBHOOK_URL!.trim();
  const secret = process.env.GOOGLE_APPS_SCRIPT_SECRET!.trim();
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID?.trim() || undefined;
  const tabName = process.env.GOOGLE_SHEETS_TAB_NAME?.trim() || 'Registrations';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret,
        spreadsheetId,
        tabName,
        ...body,
      }),
      signal: controller.signal,
    });

    const text = await res.text();
    let json: any;
    try {
      json = JSON.parse(text);
    } catch {
      throw new SheetsStoreError(
        `Apps Script returned invalid response (HTTP ${res.status}).`,
        'INVALID_RESPONSE'
      );
    }

    if (!res.ok || json?.ok === false) {
      throw new SheetsStoreError(
        json?.error || `Apps Script returned HTTP ${res.status}.`,
        json?.code || 'REMOTE_ERROR'
      );
    }

    return json as T;
  } catch (err: any) {
    if (err instanceof SheetsStoreError) throw err;
    if (err?.name === 'AbortError') {
      throw new SheetsStoreError('Google Sheets backend request timed out.', 'TIMEOUT');
    }
    throw new SheetsStoreError(err?.message || 'Google Sheets backend network error.', 'NETWORK_ERROR');
  } finally {
    clearTimeout(timer);
  }
}

function mergeSettings(raw: any) {
  const defaults = getDefaultSymposiumSettings();
  if (!raw || typeof raw !== 'object') return defaults;
  return {
    eventDate: raw.eventDate || defaults.eventDate,
    eventTime: raw.eventTime ?? null,
    dateDisplay: raw.dateDisplay || defaults.dateDisplay,
    whatsappGroupLink: raw.whatsappGroupLink || null,
    paymentQrDataUrl: raw.paymentQrDataUrl || null,
    paymentAccountDetails: raw.paymentAccountDetails || null,
    paymentInstructions: raw.paymentInstructions || defaults.paymentInstructions,
    internalRegnoRegex: raw.internalRegnoRegex || defaults.internalRegnoRegex,
    sheetsSpreadsheetUrl: raw.sheetsSpreadsheetUrl || defaults.sheetsSpreadsheetUrl,
  };
}

function mergeEvents(raw: any): CatalogEventRecord[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_EVENTS_CATALOG;
  }
  const byId = new Map<string, CatalogEventRecord>(
    DEFAULT_EVENTS_CATALOG.map((ev) => [ev.id, ev])
  );
  for (const item of raw) {
    if (item && typeof item.id === 'string' && item.id.trim()) {
      const base = byId.get(item.id);
      const isTeam = Boolean(item.isTeam);
      const minMembers = isTeam ? Number(item.minTeamMembers || 1) : 1;
      const maxMembers = isTeam
        ? Math.max(minMembers, Number(item.maxTeamMembers || minMembers))
        : Math.max(1, Number(item.maxTeamMembers || 1));
      byId.set(item.id, {
        ...base,
        ...item,
        id: item.id,
        number: Number(item.number || base?.number || byId.size + 1),
        title: String(item.title || base?.title || ''),
        category: String(item.category || base?.category || 'Technical'),
        classification: item.classification === 'non_technical' ? 'non_technical' : 'technical',
        eventDate: item.eventDate ?? base?.eventDate ?? null,
        timing: item.timing ?? base?.timing ?? null,
        shortDescription: String(item.shortDescription ?? base?.shortDescription ?? ''),
        fullDescription: String(item.fullDescription ?? base?.fullDescription ?? ''),
        rules: Array.isArray(item.rules) ? item.rules.map(String) : base?.rules || [],
        instructions: Array.isArray(item.instructions) ? item.instructions.map(String) : base?.instructions || [],
        feeAmount: Number(item.feeAmount ?? base?.feeAmount ?? 150),
        isTeam,
        minTeamMembers: minMembers,
        maxTeamMembers: maxMembers,
        teamSize: item.teamSize ?? base?.teamSize ?? null,
        participation: isTeam ? 'Team' : 'Individual',
        venue: item.venue ?? base?.venue ?? null,
        duration: item.duration ?? base?.duration ?? null,
        coordinatorName: item.coordinatorName ?? base?.coordinatorName ?? null,
        coordinatorPhone: item.coordinatorPhone ?? base?.coordinatorPhone ?? null,
        registrationEnabled: item.registrationEnabled !== false,
      });
    }
  }
  return Array.from(byId.values()).sort((a, b) => a.number - b.number);
}

export async function pingSheetsStore(): Promise<boolean> {
  try {
    await callAppsScript({ mode: 'ping' }, 8000);
    return true;
  } catch {
    return false;
  }
}

export async function getPublicConfigFromSheets() {
  const data = await callAppsScript<{ settings: any; events: any }>({
    mode: 'store_get_public_config',
  });
  return {
    settings: mergeSettings(data.settings),
    events: mergeEvents(data.events),
  };
}

export async function getParticipantDataFromSheets(email: string) {
  const data = await callAppsScript<{
    registrations: StoredRegistrationRecord[];
    settings: any;
    events: any;
  }>({
    mode: 'store_get_participant',
    email: email.trim().toLowerCase(),
  });

  const mappedRegistrations = (data.registrations || []).map((r) => ({
    registrationRef: r.registrationRef,
    fullName: r.fullName,
    googleEmail: r.googleEmail,
    phone: r.phone,
    participantType: r.participantType,
    collegeName: r.collegeName,
    internalRegNo: r.internalRegNo,
    totalAmount: r.totalAmount,
    utr: r.utr,
    status: r.status,
    statusReason: r.statusReason,
    reviewedAt: r.reviewedAt,
    createdAt: r.createdAt,
    events: (r.events || []).map((ev) => ({
      item_id: ev.itemId,
      item_type: ev.itemType,
      item_title: ev.itemTitle,
      fee_amount: ev.feeAmount,
      team_name: ev.teamName,
      teamMembers: ev.teamMembers || [],
    })),
  }));

  return {
    registrations: mappedRegistrations,
    settings: mergeSettings(data.settings),
    events: mergeEvents(data.events),
  };
}

export async function submitRegistrationToSheets(params: {
  registration: {
    registrationRef: string;
    fullName: string;
    googleEmail: string;
    phone: string;
    participantType: 'internal' | 'external';
    collegeName: string;
    internalRegNo: string | null;
    totalAmount: number;
    utr: string | null;
    eventsList: string;
    teamSummary: string;
    events: StoredRegistrationEvent[];
    createdAt: string;
  };
  screenshot?: {
    fileName: string;
    mimeType: string;
    fileSize: number;
    base64Data: string;
  } | null;
}) {
  return callAppsScript<{
    registrationId: number;
    registrationRef: string;
    sheetsSynced: boolean;
  }>(
    {
      mode: 'store_submit_registration',
      registration: params.registration,
      screenshot: params.screenshot || null,
    },
    25000
  );
}

export async function listAdminRegistrationsFromSheets(filters: {
  q?: string;
  status?: string;
  type?: string;
}) {
  const data = await callAppsScript<{ registrations: StoredRegistrationRecord[] }>({
    mode: 'store_list_admin_registrations',
    q: filters.q || '',
    status: filters.status || 'ALL',
    type: filters.type || 'ALL',
  });
  return data.registrations || [];
}

export async function applyAdminActionInSheets(params: {
  registrationId: number;
  action: 'APPROVED' | 'REJECTED' | 'FLAGGED' | 'SYNC_SHEET';
  reason?: string;
  adminEmail: string;
}) {
  return callAppsScript<{
    registrationRef: string;
    status?: string;
    sheetsSynced: boolean;
    registration?: StoredRegistrationRecord;
  }>({
    mode: 'store_admin_action',
    registrationId: params.registrationId,
    action: params.action,
    reason: params.reason || null,
    adminEmail: params.adminEmail,
  });
}

export async function sendEmailViaAppsScript(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
  inlineImages?: Array<{
    cid: string;
    fileName: string;
    mimeType: string;
    base64Data: string;
  }>;
  attachments?: Array<{
    fileName: string;
    mimeType: string;
    base64Data: string;
  }>;
}) {
  return callAppsScript<{ ok: boolean; remainingQuota?: number }>(
    {
      mode: 'send_email',
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
      inlineImages: params.inlineImages || [],
      attachments: params.attachments || [],
    },
    20000
  );
}

export async function getScreenshotFromSheets(registrationId: number) {
  try {
    const data = await callAppsScript<{
      mimeType: string;
      fileName: string;
      base64Data: string;
    }>({
      mode: 'store_get_screenshot',
      registrationId,
    });
    return data;
  } catch (err: any) {
    if (err instanceof SheetsStoreError && err.code === 'NOT_FOUND') {
      return null;
    }
    throw err;
  }
}

export async function exportAllFromSheets() {
  const data = await callAppsScript<{
    settings: any;
    registrations: StoredRegistrationRecord[];
  }>({
    mode: 'store_export_all',
  });
  return {
    settings: mergeSettings(data.settings),
    registrations: data.registrations || [],
  };
}

export async function saveSettingsToSheets(settings: Record<string, any>) {
  return callAppsScript<{ ok: boolean }>({
    mode: 'store_save_settings',
    settings,
  });
}

export async function saveEventsToSheets(events: CatalogEventRecord[]) {
  return callAppsScript<{ ok: boolean }>({
    mode: 'store_save_events',
    events,
  });
}

export async function saveContactToSheets(contact: {
  name: string;
  email: string;
  subject: string | null;
  message: string;
}) {
  return callAppsScript<{ ok: boolean }>({
    mode: 'store_save_contact',
    name: contact.name,
    email: contact.email,
    subject: contact.subject || '',
    message: contact.message,
  });
}

export async function deleteRegistrationByRefFromSheets(registrationRef: string) {
  return callAppsScript<{ ok: boolean; deletedRef: string }>({
    mode: 'store_delete_registration_by_ref',
    registrationRef,
  });
}
