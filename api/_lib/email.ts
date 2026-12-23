import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { isGoogleSheetsConfigured } from './sheets.js';
import { sendEmailViaAppsScript } from './sheets-store.js';

export type EmailProvider = 'resend' | 'apps_script' | 'none';

export interface EmailEventSummary {
  itemTitle: string;
  itemType: string;
  feeAmount: number;
  teamName?: string | null;
  teamMembers?: Array<{ name: string }>;
}

export interface RegistrationEmailPayload {
  registrationRef: string;
  fullName: string;
  googleEmail: string;
  phone?: string;
  participantType: 'internal' | 'external';
  collegeName: string;
  internalRegNo?: string | null;
  totalAmount: number;
  utr?: string | null;
  events: EmailEventSummary[];
  dateDisplay?: string;
}

export function getEmailProvider(): EmailProvider {
  if (process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim().length > 10) {
    return 'resend';
  }
  if (isGoogleSheetsConfigured()) {
    return 'apps_script';
  }
  return 'none';
}

export function isEmailDeliveryConfigured(): boolean {
  return getEmailProvider() !== 'none';
}

function getCodeSecret(): string {
  const secret = process.env.AUTH_SECRET || '';
  if (secret.trim().length >= 16) return secret;
  return 'genovate-2027-fallback-hmac-key';
}

export function generateAttendanceCode(registrationRef: string): string {
  const normalized = registrationRef.trim().toUpperCase();
  const digest = crypto
    .createHmac('sha256', getCodeSecret())
    .update(`attendance:${normalized}`)
    .digest();
  const num = digest.readUInt32BE(0) % 90000;
  return String(10000 + num);
}

export function buildAttendanceQrPayload(registrationRef: string): string {
  const ref = registrationRef.trim().toUpperCase();
  const code = generateAttendanceCode(ref);
  return `GENOVATE27:${ref}:${code}`;
}

function escapeHtml(value: string | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getPortalBaseUrl(): string {
  const explicit = process.env.PUBLIC_SITE_URL?.trim();
  if (explicit && /^https?:\/\//i.test(explicit)) {
    return explicit.replace(/\/+$/, '');
  }
  return 'https://genovate-symposium.vercel.app';
}

interface OutgoingEmail {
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
}

async function dispatchEmail(msg: OutgoingEmail): Promise<{ sent: boolean; provider: EmailProvider; error?: string }> {
  const provider = getEmailProvider();

  if (provider === 'none') {
    return { sent: false, provider: 'none', error: 'No email delivery provider configured.' };
  }

  if (provider === 'resend') {
    const apiKey = process.env.RESEND_API_KEY!.trim();
    const from = (process.env.EMAIL_FROM || 'GENOVATE 2027 <onboarding@resend.dev>').trim();

    const resendAttachments: Array<Record<string, any>> = [];
    for (const inline of msg.inlineImages || []) {
      resendAttachments.push({
        filename: inline.fileName,
        content: inline.base64Data,
        content_id: inline.cid,
      });
    }
    for (const att of msg.attachments || []) {
      resendAttachments.push({
        filename: att.fileName,
        content: att.base64Data,
      });
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [msg.to],
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
        ...(resendAttachments.length > 0 ? { attachments: resendAttachments } : {}),
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Resend email failed (${res.status}): ${errText.slice(0, 200)}`);
    }
    return { sent: true, provider: 'resend' };
  }

  // Zero-cost Gmail delivery via Google Apps Script MailApp
  await sendEmailViaAppsScript({
    to: msg.to,
    subject: msg.subject,
    text: msg.text,
    html: msg.html,
    inlineImages: msg.inlineImages,
    attachments: msg.attachments,
  });

  return { sent: true, provider: 'apps_script' };
}

function renderEmailShell(badgeText: string, badgeBg: string, badgeColor: string, heading: string, innerHtml: string): string {
  const portalUrl = getPortalBaseUrl();
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background:#f4f7f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #d1e3d1;">
          <tr>
            <td style="background:#0a140d;padding:24px 28px;border-bottom:3px solid #65a30d;">
              <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#a3e635;font-weight:700;">SIMATS Engineering • Computational Biology</div>
              <div style="font-size:24px;font-weight:800;color:#ffffff;margin-top:4px;">GENOVATE 2027</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:${badgeBg};color:${badgeColor};font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">${escapeHtml(badgeText)}</span>
              <h1 style="font-size:22px;line-height:1.3;margin:14px 0 12px;color:#0f172a;">${escapeHtml(heading)}</h1>
              ${innerHtml}
              <div style="margin-top:26px;padding-top:18px;border-top:1px solid #e5e7eb;font-size:12px;color:#64748b;line-height:1.6;">
                National Symposium on Computational Biology &amp; Bioinformatics<br/>
                <a href="${escapeHtml(portalUrl)}" style="color:#4d7c0f;text-decoration:none;font-weight:600;">${escapeHtml(portalUrl)}</a>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderEventsRowsHtml(events: EmailEventSummary[]): string {
  return events
    .map((ev) => {
      const typeLabel = ev.itemType === 'non_technical' ? 'Non-Technical' : 'Technical';
      const membersText = (ev.teamMembers || []).map((m) => m.name).filter(Boolean).join(', ');
      const teamLine = ev.teamName
        ? `<div style="font-size:12px;color:#475569;margin-top:2px;">Team: ${escapeHtml(ev.teamName)}${membersText ? ` (${escapeHtml(membersText)})` : ''}</div>`
        : '';
      return `<tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#0f172a;">
          <strong>${escapeHtml(ev.itemTitle)}</strong> <span style="font-size:11px;color:#64748b;">• ${typeLabel}</span>
          ${teamLine}
        </td>
        <td align="right" style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;font-weight:600;color:#0f172a;white-space:nowrap;">₹${Number(ev.feeAmount || 0)}</td>
      </tr>`;
    })
    .join('');
}

function formatParticipantTypeLabel(type: 'internal' | 'external'): string {
  return type === 'internal' ? 'Internal Participant (SIMATS Engineering)' : 'External Delegate';
}

export async function sendOtpEmail(email: string, code: string): Promise<{ sent: boolean; provider: EmailProvider; error?: string }> {
  const html = renderEmailShell(
    'Login Verification',
    '#ecfccb',
    '#3f6212',
    'Your Participant Login Code',
    `<p style="font-size:14px;color:#334155;line-height:1.6;margin:0 0 18px;">
      Use the 6-digit verification code below to sign in to your <strong>GENOVATE 2027 Participant Portal</strong>. This code expires in <strong>10 minutes</strong>.
    </p>
    <div style="background:#f8fafc;border:2px dashed #84cc16;border-radius:12px;padding:20px;text-align:center;margin:16px 0;">
      <div style="font-size:34px;font-weight:800;letter-spacing:10px;color:#0f172a;font-family:'Courier New',monospace;">${escapeHtml(code)}</div>
    </div>
    <p style="font-size:12px;color:#64748b;line-height:1.6;margin:16px 0 0;">
      If you did not request this verification code, you can safely ignore this email.
    </p>`
  );

  return dispatchEmail({
    to: email,
    subject: `Your GENOVATE 2027 Verification Code: ${code}`,
    text: `Your GENOVATE 2027 participant login verification code is ${code}. It expires in 10 minutes. If you did not request this, ignore this email.`,
    html,
  });
}

export async function sendPendingRegistrationEmail(
  reg: RegistrationEmailPayload
): Promise<{ sent: boolean; provider: EmailProvider; error?: string }> {
  const portalUrl = `${getPortalBaseUrl()}/participant-login`;
  const typeLabel = formatParticipantTypeLabel(reg.participantType);
  const eventsText = reg.events
    .map((e) => `- ${e.itemTitle} (₹${e.feeAmount})${e.teamName ? ` [Team: ${e.teamName}]` : ''}`)
    .join('\n');

  const html = renderEmailShell(
    'Payment Verification Pending',
    '#fef3c7',
    '#92400e',
    'Registration Submitted — Awaiting Verification',
    `<p style="font-size:14px;color:#334155;line-height:1.6;margin:0 0 16px;">
      Hello <strong>${escapeHtml(reg.fullName)}</strong>,<br/>
      Thank you for registering for <strong>GENOVATE 2027</strong>. Your registration has been received and is currently <strong>pending payment verification</strong> by our organizing team.
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin:14px 0;">
      <tr>
        <td style="padding:10px 14px;font-size:12px;color:#64748b;border-bottom:1px solid #e2e8f0;">Registration Ref</td>
        <td align="right" style="padding:10px 14px;font-size:13px;font-weight:700;color:#0f172a;font-family:'Courier New',monospace;border-bottom:1px solid #e2e8f0;">${escapeHtml(reg.registrationRef)}</td>
      </tr>
      <tr>
        <td style="padding:10px 14px;font-size:12px;color:#64748b;border-bottom:1px solid #e2e8f0;">Category</td>
        <td align="right" style="padding:10px 14px;font-size:13px;color:#0f172a;border-bottom:1px solid #e2e8f0;">${escapeHtml(typeLabel)}</td>
      </tr>
      <tr>
        <td style="padding:10px 14px;font-size:12px;color:#64748b;border-bottom:1px solid #e2e8f0;">Institution</td>
        <td align="right" style="padding:10px 14px;font-size:13px;color:#0f172a;border-bottom:1px solid #e2e8f0;">${escapeHtml(reg.collegeName)}${reg.internalRegNo ? ` (${escapeHtml(reg.internalRegNo)})` : ''}</td>
      </tr>
      <tr>
        <td style="padding:10px 14px;font-size:12px;color:#64748b;border-bottom:1px solid #e2e8f0;">UTR Reference</td>
        <td align="right" style="padding:10px 14px;font-size:13px;font-family:'Courier New',monospace;color:#0f172a;border-bottom:1px solid #e2e8f0;">${escapeHtml(reg.utr || (reg.totalAmount === 0 ? 'Not Required (Waived)' : 'Pending'))}</td>
      </tr>
      <tr>
        <td style="padding:10px 14px;font-size:12px;color:#64748b;">Total Fee</td>
        <td align="right" style="padding:10px 14px;font-size:15px;font-weight:800;color:#3f6212;">₹${Number(reg.totalAmount || 0)}</td>
      </tr>
    </table>

    <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#475569;margin:18px 0 8px;">Selected Events (${reg.events.length})</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;">
      ${renderEventsRowsHtml(reg.events)}
    </table>

    <p style="font-size:13px;color:#334155;line-height:1.6;margin:18px 0;">
      Once your payment is approved by the admin desk, you will receive an <strong>Acceptance Email with your Attendance QR Code &amp; 5-digit check-in code</strong>. You can check your live status anytime in the Participant Portal:
    </p>
    <div style="text-align:center;margin:18px 0 4px;">
      <a href="${escapeHtml(portalUrl)}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#65a30d;color:#ffffff;font-weight:700;font-size:13px;text-decoration:none;">Check Registration Status →</a>
    </div>`
  );

  const text = [
    `Hello ${reg.fullName},`,
    '',
    'Your GENOVATE 2027 registration has been submitted and is currently PENDING PAYMENT VERIFICATION.',
    '',
    `Registration Ref: ${reg.registrationRef}`,
    `Category: ${typeLabel}`,
    `Institution: ${reg.collegeName}${reg.internalRegNo ? ` (${reg.internalRegNo})` : ''}`,
    `UTR Reference: ${reg.utr || (reg.totalAmount === 0 ? 'Not Required' : 'Pending')}`,
    `Total Fee: ₹${reg.totalAmount}`,
    '',
    'Selected Events:',
    eventsText,
    '',
    'Once the organizing team verifies and approves your payment, you will receive your Acceptance Email with your Attendance QR Code and 5-digit check-in code.',
    `Check live status: ${portalUrl}`,
  ].join('\n');

  return dispatchEmail({
    to: reg.googleEmail,
    subject: `GENOVATE 2027 — Registration Submitted (Pending Verification) [${reg.registrationRef}]`,
    text,
    html,
  });
}

export async function sendAcceptanceEmail(
  reg: RegistrationEmailPayload
): Promise<{ sent: boolean; provider: EmailProvider; attendanceCode: string; qrPayload: string; error?: string }> {
  const attendanceCode = generateAttendanceCode(reg.registrationRef);
  const qrPayload = buildAttendanceQrPayload(reg.registrationRef);
  const portalUrl = `${getPortalBaseUrl()}/participant-login`;
  const typeLabel = formatParticipantTypeLabel(reg.participantType);
  const dateDisplay = reg.dateDisplay || '01 – 02 February 2027';

  const qrBuffer = await QRCode.toBuffer(qrPayload, {
    type: 'png',
    width: 320,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#0a140d',
      light: '#ffffff',
    },
  });
  const qrBase64 = qrBuffer.toString('base64');

  const eventsText = reg.events
    .map((e) => `- ${e.itemTitle} (₹${e.feeAmount})${e.teamName ? ` [Team: ${e.teamName}]` : ''}`)
    .join('\n');

  const html = renderEmailShell(
    'Registration Approved',
    '#dcfce7',
    '#166534',
    'Welcome to GENOVATE 2027 — Your Attendance Pass',
    `<p style="font-size:14px;color:#334155;line-height:1.6;margin:0 0 16px;">
      Congratulations <strong>${escapeHtml(reg.fullName)}</strong>!<br/>
      Your registration and payment have been <strong>verified and approved</strong>. Present the QR code or 5-digit attendance code below at the symposium check-in desk.
    </p>

    <div style="background:#f8fafc;border:2px solid #84cc16;border-radius:16px;padding:22px;text-align:center;margin:18px 0;">
      <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#3f6212;margin-bottom:12px;">Official Attendance QR Pass</div>
      <img src="cid:attendanceQr" alt="GENOVATE 2027 Attendance QR Code" width="220" height="220" style="display:block;margin:0 auto;border:8px solid #ffffff;border-radius:12px;box-shadow:0 2px 10px rgba(0,0,0,0.08);" />
      <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#64748b;margin-top:16px;">5-Digit Attendance Code</div>
      <div style="font-size:34px;font-weight:800;letter-spacing:10px;color:#0a140d;font-family:'Courier New',monospace;margin-top:4px;">${escapeHtml(attendanceCode)}</div>
      <div style="font-size:12px;color:#475569;font-family:'Courier New',monospace;margin-top:8px;">Ref: <strong>${escapeHtml(reg.registrationRef)}</strong></div>
      <div style="font-size:11px;color:#64748b;margin-top:8px;">A copy of this QR pass is also attached as a PNG file for offline access.</div>
    </div>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin:14px 0;">
      <tr>
        <td style="padding:10px 14px;font-size:12px;color:#64748b;border-bottom:1px solid #e2e8f0;">Participant Type</td>
        <td align="right" style="padding:10px 14px;font-size:13px;font-weight:600;color:#0f172a;border-bottom:1px solid #e2e8f0;">${escapeHtml(typeLabel)}</td>
      </tr>
      <tr>
        <td style="padding:10px 14px;font-size:12px;color:#64748b;border-bottom:1px solid #e2e8f0;">Institution</td>
        <td align="right" style="padding:10px 14px;font-size:13px;color:#0f172a;border-bottom:1px solid #e2e8f0;">${escapeHtml(reg.collegeName)}${reg.internalRegNo ? ` (${escapeHtml(reg.internalRegNo)})` : ''}</td>
      </tr>
      <tr>
        <td style="padding:10px 14px;font-size:12px;color:#64748b;border-bottom:1px solid #e2e8f0;">Symposium Dates</td>
        <td align="right" style="padding:10px 14px;font-size:13px;font-weight:600;color:#0f172a;border-bottom:1px solid #e2e8f0;">${escapeHtml(dateDisplay)}</td>
      </tr>
      <tr>
        <td style="padding:10px 14px;font-size:12px;color:#64748b;">Venue</td>
        <td align="right" style="padding:10px 14px;font-size:13px;color:#0f172a;">SIMATS Engineering, Chennai</td>
      </tr>
    </table>

    <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#475569;margin:18px 0 8px;">Confirmed Events (${reg.events.length})</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;">
      ${renderEventsRowsHtml(reg.events)}
    </table>

    <p style="font-size:12px;color:#475569;line-height:1.6;margin:16px 0 0;">
      <strong>Check-in Instructions:</strong> Carry your college ID card along with this digital pass (or the 5-digit code). You can also view your confirmed registration anytime in the Participant Portal.
    </p>
    <div style="text-align:center;margin:18px 0 4px;">
      <a href="${escapeHtml(portalUrl)}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#166534;color:#ffffff;font-weight:700;font-size:13px;text-decoration:none;">Open Participant Portal →</a>
    </div>`
  );

  const text = [
    `Congratulations ${reg.fullName}!`,
    '',
    'Your GENOVATE 2027 registration has been APPROVED.',
    '',
    `Registration Ref: ${reg.registrationRef}`,
    `5-Digit Attendance Code: ${attendanceCode}`,
    `QR Pass Payload: ${qrPayload}`,
    `Category: ${typeLabel}`,
    `Institution: ${reg.collegeName}${reg.internalRegNo ? ` (${reg.internalRegNo})` : ''}`,
    `Dates: ${dateDisplay}`,
    'Venue: SIMATS Engineering, Chennai',
    '',
    'Confirmed Events:',
    eventsText,
    '',
    'Your Attendance QR Code PNG is attached to this email. Please carry your college ID card at check-in.',
    `Participant Portal: ${portalUrl}`,
  ].join('\n');

  const res = await dispatchEmail({
    to: reg.googleEmail,
    subject: `GENOVATE 2027 — Approved! Attendance Pass & QR [${reg.registrationRef}]`,
    text,
    html,
    inlineImages: [
      {
        cid: 'attendanceQr',
        fileName: `GENOVATE27-QR-${reg.registrationRef}.png`,
        mimeType: 'image/png',
        base64Data: qrBase64,
      },
    ],
    attachments: [
      {
        fileName: `GENOVATE27-PASS-${reg.registrationRef}.png`,
        mimeType: 'image/png',
        base64Data: qrBase64,
      },
    ],
  });

  return { ...res, attendanceCode, qrPayload };
}
