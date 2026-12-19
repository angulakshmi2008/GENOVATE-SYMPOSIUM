import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSessionFromRequest } from '../_lib/auth.js';
import { getInitializedPool, isDatabaseConfigured } from '../_lib/db.js';
import { isGoogleSheetsConfigured } from '../_lib/sheets.js';
import { getScreenshotFromSheets } from '../_lib/sheets-store.js';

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
    return res.status(503).json({ error: 'Storage is not configured.' });
  }

  const regId = Number(req.query.regId);
  if (!regId || Number.isNaN(regId)) {
    return res.status(400).json({ error: 'Valid registration ID required.' });
  }

  try {
    let mimeType = '';
    let fileName = 'payment-proof';
    let imageData: Buffer;

    if (useMysql) {
      const pool = await getInitializedPool();
      const [rows]: any = await pool.query(
        'SELECT mime_type, file_name, image_data FROM payment_screenshots WHERE registration_id = ? LIMIT 1',
        [regId]
      );

      if (!rows || rows.length === 0) {
        return res.status(404).json({ error: 'Screenshot not found.' });
      }

      mimeType = String(rows[0].mime_type || '');
      fileName = String(rows[0].file_name || 'payment-proof');
      imageData = rows[0].image_data;
    } else {
      const proof = await getScreenshotFromSheets(regId);
      if (!proof) {
        return res.status(404).json({ error: 'Screenshot not found.' });
      }
      mimeType = proof.mimeType;
      fileName = proof.fileName;
      imageData = Buffer.from(proof.base64Data, 'base64');
    }

    const allowedMimes = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);
    const mime = mimeType.toLowerCase();
    const safeMime = allowedMimes.has(mime) ? mime : 'application/octet-stream';
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'payment-proof';

    res.setHeader('Content-Type', safeMime);
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    return res.status(200).send(imageData);
  } catch (err) {
    console.error('Screenshot fetch error:', err);
    return res.status(500).json({ error: 'Failed to retrieve screenshot.' });
  }
}
