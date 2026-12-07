/**
 * GENOVATE 2027 — Controlled Google Apps Script Spreadsheet Bridge
 *
 * Security & Idempotency Model:
 * - Primary database is MySQL. This script ONLY acts as a secondary sync mirror.
 * - Authenticates requests using Script Property: GENOVATE_SYNC_SECRET
 * - Uses LockService to serialize concurrent writes and prevent duplicate rows.
 * - Enforces idempotency using unique `registrationRef` in Column A.
 * - Never stores screenshots, passwords, or OAuth tokens.
 */

const ALLOWED_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'FLAGGED'];
const REG_REF_PATTERN = /^GNV27-[A-Z0-9]{4,16}$/;
const HEADERS = [
  'Registration Reference',
  'Submitted At (IST)',
  'Full Name',
  'Google Email',
  'Phone',
  'Type',
  'College / Institution',
  'Internal Reg No',
  'Selected Events',
  'Team Details',
  'Total Fee (INR)',
  'UTR / Reference',
  'Verification Status',
];

function constantTimeEquals(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function jsonOutput(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateTargetSheet(spreadsheetId, tabName) {
  const ss = spreadsheetId
    ? SpreadsheetApp.openById(spreadsheetId)
    : SpreadsheetApp.getActiveSpreadsheet();

  const name = tabName || 'Registrations';
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function findRowByRegistrationRef(sheet, registrationRef) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  const values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === registrationRef) {
      return i + 2; // 1-indexed sheet row
    }
  }
  return -1;
}

function doGet() {
  return jsonOutput({
    ok: true,
    service: 'GENOVATE 2027 Spreadsheet Bridge',
    methodRequired: 'POST',
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonOutput({ ok: false, error: 'Missing request payload.' });
    }

    const expectedSecret = PropertiesService.getScriptProperties().getProperty('GENOVATE_SYNC_SECRET');
    if (!expectedSecret || expectedSecret.length < 16) {
      return jsonOutput({
        ok: false,
        error: 'GENOVATE_SYNC_SECRET is not configured in Apps Script Properties.',
      });
    }

    const body = JSON.parse(e.postData.contents);
    if (!constantTimeEquals(String(body.secret || ''), expectedSecret)) {
      return jsonOutput({ ok: false, error: 'Unauthorized: Invalid sync secret.' });
    }

    const mode = String(body.mode || '');
    const spreadsheetId = String(
      body.spreadsheetId || PropertiesService.getScriptProperties().getProperty('GENOVATE_SPREADSHEET_ID') || ''
    ).trim();
    const tabName = String(body.tabName || 'Registrations').trim();

    lock.waitLock(15000);
    const sheet = getOrCreateTargetSheet(spreadsheetId, tabName);

    if (mode === 'upsert') {
      const r = body.row;
      if (!r || typeof r !== 'object') {
        return jsonOutput({ ok: false, error: 'Missing registration row payload.' });
      }

      const regRef = String(r.registrationRef || '').trim().toUpperCase();
      if (!REG_REF_PATTERN.test(regRef)) {
        return jsonOutput({ ok: false, error: 'Invalid registrationRef format.' });
      }

      const status = String(r.status || 'PENDING').toUpperCase();
      const safeStatus = ALLOWED_STATUSES.indexOf(status) >= 0 ? status : 'PENDING';

      const rowValues = [
        regRef,
        String(r.createdAt || ''),
        String(r.fullName || '').slice(0, 200),
        String(r.googleEmail || '').slice(0, 200),
        String(r.phone || '').slice(0, 30),
        String(r.participantType || '').toUpperCase() === 'INTERNAL' ? 'INTERNAL' : 'EXTERNAL',
        String(r.collegeName || '').slice(0, 200),
        String(r.internalRegNo || '-').slice(0, 64),
        String(r.eventsList || '').slice(0, 1000),
        String(r.teamSummary || '-').slice(0, 1500),
        Number(r.totalAmount || 0),
        String(r.utr || 'N/A (Waived)').slice(0, 64),
        safeStatus,
      ];

      const existingRow = findRowByRegistrationRef(sheet, regRef);
      if (existingRow >= 2) {
        sheet.getRange(existingRow, 1, 1, HEADERS.length).setValues([rowValues]);
        return jsonOutput({ ok: true, action: 'updated', registrationRef: regRef });
      } else {
        sheet.appendRow(rowValues);
        return jsonOutput({ ok: true, action: 'inserted', registrationRef: regRef });
      }
    }

    if (mode === 'updateStatus') {
      const regRef = String(body.registrationRef || '').trim().toUpperCase();
      const newStatus = String(body.status || '').toUpperCase();

      if (!REG_REF_PATTERN.test(regRef)) {
        return jsonOutput({ ok: false, error: 'Invalid registrationRef format.' });
      }
      if (ALLOWED_STATUSES.indexOf(newStatus) === -1) {
        return jsonOutput({ ok: false, error: 'Invalid verification status.' });
      }

      const existingRow = findRowByRegistrationRef(sheet, regRef);
      if (existingRow >= 2) {
        sheet.getRange(existingRow, 13).setValue(newStatus);
        return jsonOutput({ ok: true, action: 'status_updated', registrationRef: regRef, status: newStatus });
      }
      return jsonOutput({ ok: false, error: 'Registration row not found in spreadsheet.' });
    }

    return jsonOutput({ ok: false, error: 'Unsupported sync mode.' });
  } catch (err) {
    return jsonOutput({ ok: false, error: err && err.message ? err.message : 'Apps Script execution error.' });
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {}
  }
}
