import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getInitializedPool, isDatabaseConfigured } from './_lib/db.js';
import { isAdminConfigured, isAuthSecretConfigured, isGoogleOAuthConfigured } from './_lib/auth.js';
import { isGoogleSheetsConfigured } from './_lib/sheets.js';
import { pingSheetsStore } from './_lib/sheets-store.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let mysqlConnected = false;
  let sheetsStoreConnected = false;
  let dbError: string | null = null;

  if (isDatabaseConfigured()) {
    try {
      const pool = await getInitializedPool();
      await pool.query('SELECT 1');
      mysqlConnected = true;
    } catch (err: any) {
      console.error('[Health Check DB Error]', err?.code || 'ERR', err?.message || err);
      dbError = 'Database connection unavailable';
    }
  } else if (isGoogleSheetsConfigured()) {
    sheetsStoreConnected = await pingSheetsStore();
    if (!sheetsStoreConnected) {
      dbError = 'Google Sheets storage webhook unreachable';
    }
  } else {
    dbError = 'Storage backend is not configured';
  }

  const storageConnected = mysqlConnected || sheetsStoreConnected;
  const storageBackend = mysqlConnected ? 'mysql' : sheetsStoreConnected ? 'sheets' : 'none';

  const rawProto = req.headers['x-forwarded-proto'];
  const firstProto = (Array.isArray(rawProto) ? rawProto[0] : rawProto || '').split(',')[0].trim().toLowerCase();
  const proto = firstProto === 'https' || firstProto === 'http' ? firstProto : process.env.VERCEL === '1' ? 'https' : 'http';
  const rawHost = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:5173';
  const host = (Array.isArray(rawHost) ? rawHost[0] : rawHost).split(',')[0].trim().replace(/\/+$/, '');
  const origin = `${proto}://${host}`;

  return res.status(200).json({
    ok: storageConnected && isAuthSecretConfigured(),
    status: {
      databaseConfigured: isDatabaseConfigured() || isGoogleSheetsConfigured(),
      databaseConnected: storageConnected,
      mysqlConfigured: isDatabaseConfigured(),
      mysqlConnected,
      storageBackend,
      databaseError: dbError,
      googleOAuthConfigured: isGoogleOAuthConfigured(),
      oauthOrigin: origin,
      oauthRedirectUri: `${origin}/api/auth/google`,
      authSecretConfigured: isAuthSecretConfigured(),
      adminConfigured: isAdminConfigured(),
      googleSheetsConfigured: isGoogleSheetsConfigured(),
    },
  });
}
