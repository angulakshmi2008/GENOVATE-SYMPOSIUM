import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { checkRateLimit, getClientIp, verifySameOriginRequest } from './_lib/auth.js';
import { getInitializedPool, isDatabaseConfigured } from './_lib/db.js';

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  subject: z.string().trim().max(200).optional(),
  message: z.string().trim().min(5).max(3000),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!verifySameOriginRequest(req)) {
    return res.status(403).json({ error: 'Cross-origin request rejected.' });
  }

  const clientIp = getClientIp(req);
  if (!checkRateLimit(`contact:${clientIp}`, 10, 15 * 60 * 1000)) {
    return res.status(429).json({ error: 'Too many inquiries sent. Please try again later.' });
  }

  if (!isDatabaseConfigured()) {
    return res.status(503).json({
      error: 'Database is not configured on the server. Contact message could not be saved.',
    });
  }

  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please complete all required inquiry fields.' });
  }

  try {
    const pool = await getInitializedPool();
    await pool.execute(
      `INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)`,
      [parsed.data.name, parsed.data.email, parsed.data.subject || null, parsed.data.message]
    );
    return res.status(201).json({ ok: true });
  } catch (err) {
    console.error('Contact save error:', err);
    return res.status(500).json({ error: 'Failed to save inquiry.' });
  }
}
