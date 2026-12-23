/**
 * GENOVATE 2027 — Google Sheets Sync & Zero-Cost Cloud Storage Bridge
 * Deploy in Google Apps Script as a Web App:
 *   Execute as: Me
 *   Who has access: Anyone
 *
 * Script Properties required:
 *   GENOVATE_SYNC_SECRET     (matching GOOGLE_APPS_SCRIPT_SECRET in Vercel / .env.local)
 * Optional Script Property:
 *   GENOVATE_SPREADSHEET_ID  (fallback spreadsheet ID)
 *
 * Uses ONLY SpreadsheetApp + LockService + PropertiesService (zero extra Drive permissions).
 */

var MAX_CELL_CHARS = 45000;

var PUBLIC_HEADERS = [
  'Registration Ref',
  'Timestamp',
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
  'Payment Verification Status',
  'Notes / Audit',
];

var REG_STORE_HEADERS = [
  'id',
  'registration_ref',
  'full_name',
  'google_email',
  'phone',
  'participant_type',
  'college_name',
  'internal_reg_no',
  'total_amount',
  'utr_normalized',
  'status',
  'status_reason',
  'reviewed_by',
  'reviewed_at',
  'sheets_synced',
  'created_at',
  'events_json',
  'audit_logs_json',
  'has_screenshot',
];

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet(ss, name, headers, hidden) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length > 0) {
      var headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setValues([headers]);
      if (!hidden) {
        headerRange.setFontWeight('bold');
        headerRange.setBackground('#111827');
        headerRange.setFontColor('#39ff14');
        sheet.setFrozenRows(1);
      }
    }
  } else if (headers && headers.length > 0 && sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  if (hidden && !sheet.isSheetHidden()) {
    sheet.hideSheet();
  }
  return sheet;
}

function findRowByColValue(sheet, colIndexOneBased, targetValue, caseInsensitive) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  var values = sheet.getRange(2, colIndexOneBased, lastRow - 1, 1).getValues();
  var needle = caseInsensitive ? String(targetValue || '').trim().toLowerCase() : String(targetValue || '').trim();
  if (!needle) return -1;
  for (var i = 0; i < values.length; i++) {
    var cell = caseInsensitive
      ? String(values[i][0] || '').trim().toLowerCase()
      : String(values[i][0] || '').trim();
    if (cell === needle) return i + 2;
  }
  return -1;
}

function chunkString(str, size) {
  var chunks = [];
  if (!str) return chunks;
  for (var i = 0; i < str.length; i += size) {
    chunks.push(str.slice(i, i + size));
  }
  return chunks;
}

function safeJsonParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(String(raw));
  } catch (err) {
    return fallback;
  }
}

function upsertPublicSheetRow(ss, tabName, record) {
  var sheet = getOrCreateSheet(ss, tabName || 'Registrations', PUBLIC_HEADERS, false);
  var rowValues = [
    String(record.registrationRef || ''),
    String(record.createdAt || new Date().toISOString()),
    String(record.fullName || ''),
    String(record.googleEmail || ''),
    String(record.phone || ''),
    String(record.participantType || ''),
    String(record.collegeName || ''),
    String(record.internalRegNo || ''),
    String(record.eventsList || ''),
    String(record.teamSummary || ''),
    Number(record.totalAmount || 0),
    String(record.utr || ''),
    String(record.status || 'PENDING'),
    String(record.notes || ''),
  ];

  var existingRow = findRowByColValue(sheet, 1, record.registrationRef, false);
  var targetRow = existingRow > 1 ? existingRow : sheet.getLastRow() + 1;
  var range = sheet.getRange(targetRow, 1, 1, PUBLIC_HEADERS.length);
  range.setNumberFormat('@');
  range.setValues([rowValues]);
}

function updatePublicSheetStatus(ss, tabName, registrationRef, status, notes) {
  var sheet = ss.getSheetByName(tabName || 'Registrations');
  if (!sheet || sheet.getLastRow() <= 1) return false;
  var row = findRowByColValue(sheet, 1, registrationRef, false);
  if (row <= 1) return false;
  sheet.getRange(row, 13).setValue(String(status || 'PENDING'));
  if (notes !== undefined && notes !== null) {
    sheet.getRange(row, 14).setValue(String(notes));
  }
  return true;
}

function readSettingsFromSheet(ss) {
  var sheet = ss.getSheetByName('_Settings');
  if (!sheet || sheet.getLastRow() < 2) return null;
  var lastCol = sheet.getLastColumn();
  if (lastCol < 2) return null;
  var row = sheet.getRange(2, 1, 1, lastCol).getValues()[0];
  var count = Number(row[0] || 0);
  if (!count || count <= 0) return null;
  var raw = '';
  for (var i = 0; i < count && i + 1 < row.length; i++) {
    raw += String(row[i + 1] || '');
  }
  return safeJsonParse(raw, null);
}

function writeSettingsToSheet(ss, settingsObj) {
  var sheet = getOrCreateSheet(ss, '_Settings', ['chunk_count', 'chunk_0'], true);
  var chunks = chunkString(JSON.stringify(settingsObj || {}), MAX_CELL_CHARS);
  if (chunks.length === 0) chunks = ['{}'];
  var row = [chunks.length].concat(chunks);
  sheet.clearContents();
  var currentCols = sheet.getMaxColumns();
  if (row.length > currentCols) {
    sheet.insertColumnsAfter(currentCols, row.length - currentCols);
  }
  var headers = ['chunk_count'];
  for (var i = 0; i < chunks.length; i++) headers.push('chunk_' + i);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  var range = sheet.getRange(2, 1, 1, row.length);
  range.setNumberFormat('@');
  range.setValues([row]);
}

function readEventsFromSheet(ss) {
  var sheet = ss.getSheetByName('_Events');
  if (!sheet || sheet.getLastRow() <= 1) return null;
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues();
  var list = [];
  for (var i = 0; i < rows.length; i++) {
    var parsed = safeJsonParse(rows[i][2], null);
    if (parsed && parsed.id) list.push(parsed);
  }
  list.sort(function (a, b) {
    return Number(a.number || 0) - Number(b.number || 0);
  });
  return list.length > 0 ? list : null;
}

function writeEventsToSheet(ss, eventsArray) {
  var sheet = getOrCreateSheet(ss, '_Events', ['id', 'sort_order', 'data_json', 'updated_at'], true);
  sheet.clearContents();
  sheet.getRange(1, 1, 1, 4).setValues([['id', 'sort_order', 'data_json', 'updated_at']]);
  if (!eventsArray || eventsArray.length === 0) return;
  var now = new Date().toISOString();
  var rows = [];
  for (var i = 0; i < eventsArray.length; i++) {
    var ev = eventsArray[i];
    rows.push([String(ev.id), Number(ev.number || i + 1), JSON.stringify(ev), now]);
  }
  var range = sheet.getRange(2, 1, rows.length, 4);
  range.setNumberFormat('@');
  range.setValues(rows);
}

function parseRegStoreRow(row) {
  var events = safeJsonParse(row[16], []);
  var auditLogs = safeJsonParse(row[17], []);
  return {
    id: Number(row[0]),
    registrationRef: String(row[1] || ''),
    fullName: String(row[2] || ''),
    googleEmail: String(row[3] || ''),
    phone: String(row[4] || ''),
    participantType: String(row[5] || 'external'),
    collegeName: String(row[6] || ''),
    internalRegNo: row[7] ? String(row[7]) : null,
    totalAmount: Number(row[8] || 0),
    utr: row[9] ? String(row[9]) : null,
    status: String(row[10] || 'PENDING'),
    statusReason: row[11] ? String(row[11]) : null,
    reviewedBy: row[12] ? String(row[12]) : null,
    reviewedAt: row[13] ? String(row[13]) : null,
    sheetsSynced: String(row[14]) === '1' || row[14] === true || Number(row[14]) === 1,
    createdAt: String(row[15] || ''),
    events: events,
    auditLogs: auditLogs,
    hasScreenshot: String(row[18]) === '1' || row[18] === true || Number(row[18]) === 1,
  };
}

function readAllRegRecords(ss) {
  var sheet = getOrCreateSheet(ss, '_RegRecords', REG_STORE_HEADERS, true);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  var values = sheet.getRange(2, 1, lastRow - 1, REG_STORE_HEADERS.length).getValues();
  var out = [];
  for (var i = 0; i < values.length; i++) {
    if (!values[i][0] && !values[i][1]) continue;
    out.push({ rowIndex: i + 2, record: parseRegStoreRow(values[i]) });
  }
  out.sort(function (a, b) {
    return b.record.id - a.record.id;
  });
  return out;
}

function saveScreenshotToSheet(ss, registrationId, screenshot) {
  var sheet = getOrCreateSheet(
    ss,
    '_PaymentProofs',
    ['registration_id', 'mime_type', 'file_name', 'file_size', 'chunk_count', 'chunk_0'],
    true
  );
  var chunks = chunkString(String(screenshot.base64Data || ''), MAX_CELL_CHARS);
  var row = [
    String(registrationId),
    String(screenshot.mimeType || 'image/png'),
    String(screenshot.fileName || 'payment-proof.png'),
    Number(screenshot.fileSize || 0),
    chunks.length,
  ].concat(chunks);

  var currentCols = sheet.getMaxColumns();
  if (row.length > currentCols) {
    sheet.insertColumnsAfter(currentCols, row.length - currentCols);
  }
  var nextRow = sheet.getLastRow() + 1;
  var range = sheet.getRange(nextRow, 1, 1, row.length);
  range.setNumberFormat('@');
  range.setValues([row]);
}

function readScreenshotFromSheet(ss, registrationId) {
  var sheet = ss.getSheetByName('_PaymentProofs');
  if (!sheet || sheet.getLastRow() <= 1) return null;
  var rowIndex = findRowByColValue(sheet, 1, String(registrationId), false);
  if (rowIndex <= 1) return null;
  var lastCol = sheet.getLastColumn();
  var row = sheet.getRange(rowIndex, 1, 1, lastCol).getValues()[0];
  var count = Number(row[4] || 0);
  var base64Data = '';
  for (var i = 0; i < count && 5 + i < row.length; i++) {
    base64Data += String(row[5 + i] || '');
  }
  if (!base64Data) return null;
  return {
    mimeType: String(row[1] || 'image/png'),
    fileName: String(row[2] || 'payment-proof.png'),
    fileSize: Number(row[3] || 0),
    base64Data: base64Data,
  };
}

function doGet() {
  return jsonResponse({
    ok: true,
    service: 'GENOVATE 2027 Google Sheets Sync & Storage Bridge',
    status: 'READY',
  });
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var props = PropertiesService.getScriptProperties();
    var expectedSecret = props.getProperty('GENOVATE_SYNC_SECRET');

    if (!expectedSecret || payload.secret !== expectedSecret) {
      return jsonResponse({ ok: false, error: 'Unauthorized Apps Script webhook secret.' });
    }

    var spreadsheetId = payload.spreadsheetId || props.getProperty('GENOVATE_SPREADSHEET_ID');
    var ss = spreadsheetId ? SpreadsheetApp.openById(spreadsheetId) : SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) {
      return jsonResponse({ ok: false, error: 'Spreadsheet not found.' });
    }

    var tabName = payload.tabName || 'Registrations';
    var mode = payload.mode || 'upsert';

    // Non-mutating reads (no heavy script lock needed, SpreadsheetApp read is consistent)
    if (mode === 'ping') {
      var mailAuthorized = false;
      var mailQuotaRemaining = null;
      try {
        mailQuotaRemaining = MailApp.getRemainingDailyQuota();
        mailAuthorized = true;
      } catch (mailErr) {
        mailAuthorized = false;
      }
      return jsonResponse({
        ok: true,
        spreadsheetName: ss.getName(),
        tabName: tabName,
        mailAuthorized: mailAuthorized,
        mailQuotaRemaining: mailQuotaRemaining,
      });
    }

    if (mode === 'send_email') {
      var toEmail = String(payload.to || '').trim();
      var subject = String(payload.subject || '').trim();
      if (!toEmail || !subject) {
        return jsonResponse({ ok: false, code: 'INVALID_EMAIL', error: 'Recipient email and subject are required.' });
      }
      var mailOptions = {
        to: toEmail,
        subject: subject,
        body: String(payload.text || ''),
        name: 'GENOVATE 2027 Symposium',
      };
      if (payload.html) {
        mailOptions.htmlBody = String(payload.html);
      }
      if (payload.inlineImages && payload.inlineImages.length > 0) {
        var inlineMap = {};
        for (var im = 0; im < payload.inlineImages.length; im++) {
          var img = payload.inlineImages[im];
          if (img && img.cid && img.base64Data) {
            inlineMap[String(img.cid)] = Utilities.newBlob(
              Utilities.base64Decode(String(img.base64Data)),
              String(img.mimeType || 'image/png'),
              String(img.fileName || 'image.png')
            );
          }
        }
        mailOptions.inlineImages = inlineMap;
      }
      if (payload.attachments && payload.attachments.length > 0) {
        var atts = [];
        for (var ai = 0; ai < payload.attachments.length; ai++) {
          var att = payload.attachments[ai];
          if (att && att.base64Data) {
            atts.push(
              Utilities.newBlob(
                Utilities.base64Decode(String(att.base64Data)),
                String(att.mimeType || 'application/octet-stream'),
                String(att.fileName || 'attachment.png')
              )
            );
          }
        }
        mailOptions.attachments = atts;
      }
      MailApp.sendEmail(mailOptions);
      return jsonResponse({
        ok: true,
        remainingQuota: MailApp.getRemainingDailyQuota(),
      });
    }

    if (mode === 'store_get_public_config') {
      return jsonResponse({
        ok: true,
        settings: readSettingsFromSheet(ss),
        events: readEventsFromSheet(ss),
      });
    }

    if (mode === 'store_get_participant') {
      var targetEmail = String(payload.email || '').trim().toLowerCase();
      var all = readAllRegRecords(ss);
      var matching = [];
      for (var i = 0; i < all.length; i++) {
        if (all[i].record.googleEmail.trim().toLowerCase() === targetEmail) {
          matching.push(all[i].record);
        }
      }
      return jsonResponse({
        ok: true,
        registrations: matching,
        settings: readSettingsFromSheet(ss),
        events: readEventsFromSheet(ss),
      });
    }

    if (mode === 'store_list_admin_registrations') {
      var q = String(payload.q || '').trim().toLowerCase();
      var statusFilter = String(payload.status || 'ALL').toUpperCase();
      var typeFilter = String(payload.type || 'ALL').toLowerCase();
      var entries = readAllRegRecords(ss);
      var filtered = [];
      for (var j = 0; j < entries.length; j++) {
        var r = entries[j].record;
        if (statusFilter !== 'ALL' && ['PENDING', 'APPROVED', 'REJECTED', 'FLAGGED'].indexOf(statusFilter) >= 0) {
          if (r.status !== statusFilter) continue;
        }
        if (typeFilter !== 'all' && (typeFilter === 'internal' || typeFilter === 'external')) {
          if (r.participantType !== typeFilter) continue;
        }
        if (q) {
          var haystack = [
            r.fullName,
            r.registrationRef,
            r.collegeName,
            r.phone,
            r.utr || '',
            r.googleEmail,
          ]
            .join(' ')
            .toLowerCase();
          if (haystack.indexOf(q) < 0) continue;
        }
        filtered.push(r);
      }
      return jsonResponse({ ok: true, registrations: filtered });
    }

    if (mode === 'store_get_screenshot') {
      var proof = readScreenshotFromSheet(ss, payload.registrationId);
      if (!proof) {
        return jsonResponse({ ok: false, code: 'NOT_FOUND', error: 'Screenshot not found.' });
      }
      return jsonResponse({
        ok: true,
        mimeType: proof.mimeType,
        fileName: proof.fileName,
        base64Data: proof.base64Data,
      });
    }

    if (mode === 'store_export_all') {
      var exported = readAllRegRecords(ss).map(function (entry) {
        return entry.record;
      });
      return jsonResponse({
        ok: true,
        settings: readSettingsFromSheet(ss),
        registrations: exported,
      });
    }

    // Mutating operations use ScriptLock for atomic concurrency & uniqueness guarantees
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);

    try {
      if (mode === 'upsert') {
        upsertPublicSheetRow(ss, tabName, payload.record || {});
        return jsonResponse({ ok: true, action: 'upsert' });
      }

      if (mode === 'updateStatus') {
        var updated = updatePublicSheetStatus(ss, tabName, payload.registrationRef, payload.status, payload.notes);
        if (!updated) {
          return jsonResponse({ ok: false, error: 'Registration ref not found in sheet' });
        }
        return jsonResponse({ ok: true, action: 'updateStatus' });
      }

      if (mode === 'store_submit_registration') {
        var reg = payload.registration || {};
        var sheet = getOrCreateSheet(ss, '_RegRecords', REG_STORE_HEADERS, true);
        var emailLower = String(reg.googleEmail || '').trim().toLowerCase();
        var utrUpper = reg.utr ? String(reg.utr).trim().toUpperCase() : '';

        if (!emailLower) {
          return jsonResponse({ ok: false, code: 'INVALID_EMAIL', error: 'Google email is required.' });
        }
        if (findRowByColValue(sheet, 4, emailLower, true) > 1) {
          return jsonResponse({
            ok: false,
            code: 'DUP_EMAIL',
            error: 'A registration has already been submitted using this Google account.',
          });
        }
        if (utrUpper && findRowByColValue(sheet, 10, utrUpper, true) > 1) {
          return jsonResponse({
            ok: false,
            code: 'DUP_UTR',
            error: 'Duplicate UTR: This UTR / transaction reference has already been submitted by another registration.',
          });
        }

        var existingAll = readAllRegRecords(ss);
        var nextId = 1;
        for (var k = 0; k < existingAll.length; k++) {
          if (existingAll[k].record.id >= nextId) nextId = existingAll[k].record.id + 1;
        }

        var createdAtIso = reg.createdAt || new Date().toISOString();
        var initialAudit = [
          {
            adminEmail: emailLower,
            action: 'CREATED',
            reason: 'Participant submitted registration awaiting verification',
            createdAt: createdAtIso,
          },
        ];

        var hasScreenshot = Boolean(payload.screenshot && payload.screenshot.base64Data);
        if (hasScreenshot) {
          saveScreenshotToSheet(ss, nextId, payload.screenshot);
        }

        var storeRow = [
          String(nextId),
          String(reg.registrationRef),
          String(reg.fullName || ''),
          emailLower,
          String(reg.phone || ''),
          String(reg.participantType || 'external'),
          String(reg.collegeName || ''),
          reg.internalRegNo ? String(reg.internalRegNo) : '',
          Number(reg.totalAmount || 0),
          utrUpper,
          'PENDING',
          '',
          '',
          '',
          '1',
          createdAtIso,
          JSON.stringify(reg.events || []),
          JSON.stringify(initialAudit),
          hasScreenshot ? '1' : '0',
        ];

        var insertRowIdx = sheet.getLastRow() + 1;
        var insertRange = sheet.getRange(insertRowIdx, 1, 1, REG_STORE_HEADERS.length);
        insertRange.setNumberFormat('@');
        insertRange.setValues([storeRow]);

        // Also immediately reflect in the human-readable Registrations tab
        upsertPublicSheetRow(ss, tabName, {
          registrationRef: reg.registrationRef,
          createdAt: new Date(createdAtIso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
          fullName: reg.fullName,
          googleEmail: emailLower,
          phone: reg.phone,
          participantType: reg.participantType,
          collegeName: reg.collegeName,
          internalRegNo: reg.internalRegNo || '',
          eventsList: reg.eventsList || '',
          teamSummary: reg.teamSummary || '',
          totalAmount: reg.totalAmount,
          utr: utrUpper,
          status: 'PENDING',
          notes: '',
        });

        return jsonResponse({
          ok: true,
          registrationId: nextId,
          registrationRef: reg.registrationRef,
          sheetsSynced: true,
        });
      }

      if (mode === 'store_admin_action') {
        var regSheet = getOrCreateSheet(ss, '_RegRecords', REG_STORE_HEADERS, true);
        var rowIdx = findRowByColValue(regSheet, 1, String(payload.registrationId), false);
        if (rowIdx <= 1) {
          return jsonResponse({ ok: false, code: 'NOT_FOUND', error: 'Registration record not found.' });
        }
        var current = parseRegStoreRow(regSheet.getRange(rowIdx, 1, 1, REG_STORE_HEADERS.length).getValues()[0]);

        if (payload.action === 'SYNC_SHEET') {
          var evList = (current.events || [])
            .map(function (ev) {
              return ev.itemTitle + ' (₹' + ev.feeAmount + ')';
            })
            .join('; ');
          var tmList = (current.events || [])
            .filter(function (ev) {
              return Boolean(ev.teamName);
            })
            .map(function (ev) {
              var mNames = (ev.teamMembers || [])
                .map(function (m) {
                  return m.name;
                })
                .join(', ');
              return ev.itemTitle + ': ' + ev.teamName + (mNames ? ' [' + mNames + ']' : '');
            })
            .join(' | ');
          upsertPublicSheetRow(ss, tabName, {
            registrationRef: current.registrationRef,
            createdAt: new Date(current.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
            fullName: current.fullName,
            googleEmail: current.googleEmail,
            phone: current.phone,
            participantType: current.participantType,
            collegeName: current.collegeName,
            internalRegNo: current.internalRegNo || '',
            eventsList: evList,
            teamSummary: tmList,
            totalAmount: current.totalAmount,
            utr: current.utr || '',
            status: current.status,
            notes: current.statusReason || '',
          });
          regSheet.getRange(rowIdx, 15).setValue('1');
          return jsonResponse({
            ok: true,
            registrationRef: current.registrationRef,
            sheetsSynced: true,
          });
        }

        var nowIso = new Date().toISOString();
        var nextStatus = String(payload.action || 'PENDING');
        var nextReason = payload.reason ? String(payload.reason).trim() : '';
        var nextReviewer = String(payload.adminEmail || 'organizer');
        var logs = current.auditLogs || [];
        logs.unshift({
          adminEmail: nextReviewer,
          action: nextStatus,
          reason: nextReason || null,
          createdAt: nowIso,
        });

        regSheet.getRange(rowIdx, 11, 1, 5).setNumberFormat('@').setValues([
          [nextStatus, nextReason, nextReviewer, nowIso, '1'],
        ]);
        regSheet.getRange(rowIdx, 18).setNumberFormat('@').setValue(JSON.stringify(logs));

        updatePublicSheetStatus(ss, tabName, current.registrationRef, nextStatus, nextReason);

        return jsonResponse({
          ok: true,
          registrationRef: current.registrationRef,
          status: nextStatus,
          sheetsSynced: true,
          registration: current,
        });
      }

      if (mode === 'store_save_settings') {
        writeSettingsToSheet(ss, payload.settings || {});
        return jsonResponse({ ok: true });
      }

      if (mode === 'store_save_events') {
        writeEventsToSheet(ss, payload.events || []);
        return jsonResponse({ ok: true });
      }

      if (mode === 'store_save_contact') {
        var cSheet = getOrCreateSheet(ss, '_Contacts', ['id', 'name', 'email', 'subject', 'message', 'created_at'], true);
        var nextContactId = cSheet.getLastRow();
        var cRow = cSheet.getLastRow() + 1;
        cSheet
          .getRange(cRow, 1, 1, 6)
          .setNumberFormat('@')
          .setValues([
            [
              String(nextContactId),
              String(payload.name || ''),
              String(payload.email || ''),
              String(payload.subject || ''),
              String(payload.message || ''),
              new Date().toISOString(),
            ],
          ]);
        return jsonResponse({ ok: true });
      }

      if (mode === 'store_delete_registration_by_ref') {
        var targetRef = String(payload.registrationRef || '').trim();
        if (!targetRef) return jsonResponse({ ok: false, error: 'registrationRef required' });
        var storeSheet = ss.getSheetByName('_RegRecords');
        if (storeSheet && storeSheet.getLastRow() > 1) {
          var sIdx = findRowByColValue(storeSheet, 2, targetRef, false);
          if (sIdx > 1) {
            var regIdToDelete = storeSheet.getRange(sIdx, 1).getValue();
            storeSheet.deleteRow(sIdx);
            var proofSheet = ss.getSheetByName('_PaymentProofs');
            if (proofSheet && proofSheet.getLastRow() > 1) {
              var pIdx = findRowByColValue(proofSheet, 1, String(regIdToDelete), false);
              if (pIdx > 1) proofSheet.deleteRow(pIdx);
            }
          }
        }
        var pubSheet = ss.getSheetByName(tabName || 'Registrations');
        if (pubSheet && pubSheet.getLastRow() > 1) {
          var pubIdx = findRowByColValue(pubSheet, 1, targetRef, false);
          if (pubIdx > 1) pubSheet.deleteRow(pubIdx);
        }
        return jsonResponse({ ok: true, deletedRef: targetRef });
      }

      return jsonResponse({ ok: false, error: 'Unsupported webhook mode' });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}
