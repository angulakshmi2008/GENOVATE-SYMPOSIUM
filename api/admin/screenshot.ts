import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSessionFromRequest } from '../_lib/auth.js';
import { getInitializedPool, isDatabaseConfigured } from '../_lib/db.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const session = getSessionFromRequest(req);
  if (!session || session.role !== 'admin') {
    return res.status(401).json({ error: 'Unauthorized: Admin access required.' });
  }

  if (!isDatabaseConfigured()) {
    return res.status(503).json({ error: 'Database not configured.' });
  }

  const regId = Number(req.query.regId);
  if (!regId || Number.isNaN(regId)) {
    return res.status(400).json({ error: 'Valid registration ID required.' });
  }

  try {
    const pool = await getInitializedPool();
    const [rows]: any = await pool.query(
      'SELECT mime_type, file_name, image_data FROM payment_screenshots WHERE registration_id = ? LIMIT 1',
      [regId]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ error: 'Screenshot not found.' });
    }

    const row = rows[0];
    res.setHeader('Content-Type', row.mime_type);
    res.setHeader('Content-Disposition', `inline; filename="${row.file_name}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    return res.status(200).send(row.image_data);
  } catch (err) {
    console.error('Screenshot fetch error:', err);
    return res.status(500).json({ error: 'Failed to retrieve screenshot.' });
  }
}
