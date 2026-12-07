import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), '.env.local');
  const out = { ...process.env };
  if (!fs.existsSync(envPath)) return out;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

const env = loadEnvLocal();
const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5173';
const AUTH_SECRET = env.AUTH_SECRET || '';
if (AUTH_SECRET.length < 16) {
  console.error('AUTH_SECRET missing or too short in .env.local; cannot run signed session tests.');
  process.exit(1);
}

function signSession(payload) {
  const full = { ...payload, exp: Math.floor(Date.now() / 1000) + 300 };
  const enc = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(enc).digest('base64url');
  return `genovate_session=${encodeURIComponent(`${enc}.${sig}`)}`;
}

const TINY_PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

async function run() {
  console.log(`Running GENOVATE 2027 automated verification against ${BASE_URL}...`);

  // 1. Health & MySQL readiness
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert.equal(healthRes.status, 200, 'GET /api/health must return 200');
  const health = await healthRes.json();
  assert.equal(health.ok, true, 'Health endpoint should report ok: true');
  assert.equal(health.status.databaseConnected, true, 'MySQL must be connected');
  assert.equal(health.status.databaseError, null, 'databaseError must be null');
  console.log('✓ Health & MySQL connection verified');

  // 2. Public config & Official 18 Events check
  const pubRes = await fetch(`${BASE_URL}/api/config/public`);
  assert.equal(pubRes.status, 200);
  const pub = await pubRes.json();
  assert.equal(pub.events.length, 18, 'Expected exactly 18 official events');
  assert.equal(pub.events.filter((e) => e.classification === 'technical').length, 8, 'Expected 8 technical events');
  assert.equal(pub.events.filter((e) => e.classification === 'non_technical').length, 10, 'Expected 10 non-technical events');
  const hackathon = pub.events.find((e) => e.title === 'Hackathon');
  assert.equal(hackathon.eventDate, '2027-02-01');
  assert.equal(hackathon.timing, '8:00 AM–8:00 PM');
  assert.equal(pub.events.find((e) => e.title === 'Solo Dance').timing, 'After Group Dance');
  assert.equal(pub.events.find((e) => e.title === 'Ramp Walk').timing, 'After Solo Dance');
  assert.equal(pub.events.find((e) => e.title === 'Solo Singing').timing, 'After Ramp Walk');
  console.log('✓ Official 18 events, classifications, dates, and timings verified');

  // 3. RBAC, Auth & CSRF isolation tests
  const testEmail1 = `test-e2e-1-${Date.now()}@example.com`;
  const testEmail2 = `test-e2e-2-${Date.now()}@example.com`;
  const partCookie1 = signSession({ uid: 990001, sub: 'test-sub-1', email: testEmail1, name: '=TestUser1', role: 'participant' });
  const partCookie2 = signSession({ uid: 990002, sub: 'test-sub-2', email: testEmail2, name: 'TestUser2', role: 'participant' });
  const adminCookie = signSession({ uid: 0, email: env.ADMIN_EMAIL || 'admin@example.com', name: 'Verifier Admin', role: 'admin' });

  for (const protectedUrl of [
    '/api/admin/registrations',
    '/api/admin/settings',
    '/api/admin/export?format=csv',
    '/api/admin/screenshot?regId=1',
  ]) {
    const unauth = await fetch(`${BASE_URL}${protectedUrl}`);
    assert.equal(unauth.status, 401, `Unauthenticated ${protectedUrl} must return 401`);
    const asPart = await fetch(`${BASE_URL}${protectedUrl}`, { headers: { Cookie: partCookie1 } });
    assert.equal(asPart.status, 401, `Participant on ${protectedUrl} must return 401`);
  }

  const adminOnSubmit = await fetch(`${BASE_URL}/api/registrations/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({}),
  });
  assert.equal(adminOnSubmit.status, 401, 'Admin role must not submit participant registration');

  const csrfRes = await fetch(`${BASE_URL}/api/registrations/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example', Cookie: partCookie1 },
    body: JSON.stringify({}),
  });
  assert.equal(csrfRes.status, 403, 'Cross-origin POST must be rejected with 403');

  const badAdminLogin = await fetch(`${BASE_URL}/api/auth/admin-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'wrong@example.com', password: 'wrong-password' }),
  });
  assert.equal(badAdminLogin.status, 401, 'Invalid admin login must return 401');

  const oauthCsrf = await fetch(`${BASE_URL}/api/auth/google?code=fake&state=fake`, { redirect: 'manual' });
  assert.equal(oauthCsrf.status, 302);
  assert.match(oauthCsrf.headers.get('location') || '', /INVALID_STATE/, 'OAuth callback without state cookie must fail with INVALID_STATE');
  console.log('✓ RBAC, cross-origin CSRF, OAuth state verification, and login rejection verified');

  const conn = await mysql.createConnection({
    host: env.MYSQL_HOST,
    port: Number(env.MYSQL_PORT || 3306),
    user: env.MYSQL_USER,
    password: env.MYSQL_PASSWORD,
    database: env.MYSQL_DATABASE,
  });

  const createdRefs = [];
  try {
    // 4. Spoofed file upload rejection (magic-byte check)
    const spoofedRes = await fetch(`${BASE_URL}/api/registrations/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: partCookie1 },
      body: JSON.stringify({
        participantType: 'external',
        fullName: '=SUM(1+1)',
        collegeName: 'Test Institute',
        phone: '9876543210',
        rulesAccepted: true,
        selectedItems: [{ itemId: 'event-01' }],
        utr: `UTRTEST${Date.now()}`,
        screenshot: {
          fileName: '../evil.png"\r\nX-Injected: yes',
          mimeType: 'image/png',
          base64Data: Buffer.from('<script>alert(1)</script>not-a-png').toString('base64'),
        },
      }),
    });
    assert.equal(spoofedRes.status, 400, 'Spoofed non-PNG upload must be rejected with 400');

    // 5. Real registration submit -> DB persistence -> PENDING verification
    const utr1 = `UTRTEST${Date.now()}`;
    const submitRes = await fetch(`${BASE_URL}/api/registrations/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: partCookie1 },
      body: JSON.stringify({
        participantType: 'external',
        fullName: '=FormulaTestUser',
        collegeName: 'Verification College',
        phone: '9876543210',
        rulesAccepted: true,
        selectedItems: [{ itemId: 'event-01' }],
        utr: utr1,
        screenshot: {
          fileName: 'receipt"\r\n.png',
          mimeType: 'image/png',
          base64Data: TINY_PNG_B64,
        },
      }),
    });
    assert.equal(submitRes.status, 201, 'Valid registration submit must return 201');
    const submitBody = await submitRes.json();
    createdRefs.push(submitBody.registrationRef);
    assert.equal(submitBody.status, 'PENDING');
    assert.equal(submitBody.totalAmount, 150);

    // 6. Duplicate UTR rejection across a different user
    const dupUtrRes = await fetch(`${BASE_URL}/api/registrations/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: partCookie2 },
      body: JSON.stringify({
        participantType: 'external',
        fullName: 'Second User',
        collegeName: 'Verification College',
        phone: '9876543211',
        rulesAccepted: true,
        selectedItems: [{ itemId: 'event-02' }],
        utr: utr1,
        screenshot: {
          fileName: 'receipt2.png',
          mimeType: 'image/png',
          base64Data: TINY_PNG_B64,
        },
      }),
    });
    assert.equal(dupUtrRes.status, 409, 'Duplicate UTR must be rejected with 409');

    // 7. Duplicate registration email rejection
    const dupEmailRes = await fetch(`${BASE_URL}/api/registrations/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: partCookie1 },
      body: JSON.stringify({
        participantType: 'external',
        fullName: 'Duplicate Email User',
        collegeName: 'Verification College',
        phone: '9876543210',
        rulesAccepted: true,
        selectedItems: [{ itemId: 'event-02' }],
        utr: `UTRDIFF${Date.now()}`,
        screenshot: {
          fileName: 'receipt3.png',
          mimeType: 'image/png',
          base64Data: TINY_PNG_B64,
        },
      }),
    });
    assert.equal(dupEmailRes.status, 409, 'Duplicate Google email registration must be rejected with 409');
    console.log('✓ Submission, magic-byte check, duplicate UTR rejection, and duplicate email rejection verified');

    // 8. Admin retrieval, screenshot security headers, CSV injection neutralization & status workflow
    const adminList = await (await fetch(`${BASE_URL}/api/admin/registrations`, { headers: { Cookie: adminCookie } })).json();
    const reg = adminList.registrations.find((r) => r.registrationRef === submitBody.registrationRef);
    assert.ok(reg, 'Submitted registration must appear in Admin list');
    assert.equal(reg.hasScreenshot, true);

    const shotRes = await fetch(`${BASE_URL}/api/admin/screenshot?regId=${reg.id}`, { headers: { Cookie: adminCookie } });
    assert.equal(shotRes.status, 200);
    assert.equal(shotRes.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(!(shotRes.headers.get('content-disposition') || '').includes('\n'), 'Filename header must be sanitized');

    const csvText = await (await fetch(`${BASE_URL}/api/admin/export?format=csv`, { headers: { Cookie: adminCookie } })).text();
    assert.ok(csvText.includes(`'=FormulaTestUser`), 'CSV formula prefix must be neutralized');

    for (const [action, reason] of [
      ['APPROVED', undefined],
      ['FLAGGED', 'Verify UTR slip'],
      ['REJECTED', 'Invalid transaction test'],
    ]) {
      const actRes = await fetch(`${BASE_URL}/api/admin/registrations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ registrationId: reg.id, action, reason }),
      });
      assert.equal(actRes.status, 200, `Admin ${action} must return 200`);

      const meRes = await (await fetch(`${BASE_URL}/api/auth/me`, { headers: { Cookie: partCookie1 } })).json();
      assert.equal(meRes.registrations[0].status, action, `Participant portal must immediately reflect ${action}`);
      if (reason) {
        assert.equal(meRes.registrations[0].statusReason, reason);
      }
    }

    // Check SYNC_SHEET fails safely without failing MySQL
    const syncRes = await fetch(`${BASE_URL}/api/admin/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ registrationId: reg.id, action: 'SYNC_SHEET' }),
    });
    assert.ok([200, 502].includes(syncRes.status), 'SYNC_SHEET returns 200 or safe 502 when bridge unconfigured');
    console.log('✓ Admin approval/flag/rejection, screenshot headers, CSV safety, and participant refresh verified');

    // 9. Admin Event CRUD propagation & cleanup restore
    const ev2 = pub.events.find((e) => e.id === 'event-02');
    const editEvRes = await fetch(`${BASE_URL}/api/admin/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ action: 'updateEvent', event: { ...ev2, rules: ['Automated test rule'] } }),
    });
    assert.equal(editEvRes.status, 200);
    const pubAfter = await (await fetch(`${BASE_URL}/api/config/public`)).json();
    assert.deepEqual(pubAfter.events.find((e) => e.id === 'event-02').rules, ['Automated test rule']);
    await fetch(`${BASE_URL}/api/admin/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ action: 'updateEvent', event: ev2 }),
    });
    console.log('✓ Event CRUD propagation verified & restored');
  } finally {
    for (const ref of createdRefs) {
      const [rows] = await conn.query('SELECT id, user_id FROM registrations WHERE registration_ref = ?', [ref]);
      for (const r of rows) {
        await conn.execute('DELETE FROM audit_logs WHERE registration_id = ?', [r.id]);
        await conn.execute('DELETE rtm FROM registration_team_members rtm JOIN registration_events re ON re.id = rtm.registration_event_id WHERE re.registration_id = ?', [r.id]);
        await conn.execute('DELETE FROM registration_events WHERE registration_id = ?', [r.id]);
        await conn.execute('DELETE FROM payment_screenshots WHERE registration_id = ?', [r.id]);
        await conn.execute('DELETE FROM registrations WHERE id = ?', [r.id]);
        await conn.execute('DELETE FROM users WHERE id = ? AND email LIKE ?', [r.user_id, 'test-e2e-%']);
      }
    }
    await conn.end();
  }

  console.log('ALL AUTOMATED VERIFICATION CHECKS PASSED.');
}

run().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
