import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import {
  isAdminConfigured,
  isAuthSecretConfigured,
  setSessionCookie,
  signSessionToken,
  verifyAdminCredentials,
} from '../_lib/auth.js';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!isAdminConfigured() || !isAuthSecretConfigured()) {
    return res.status(503).json({
      error: 'Admin authentication is not configured on the server. Set ADMIN_EMAIL, ADMIN_PASSWORD, and AUTH_SECRET in environment variables.',
      code: 'ADMIN_NOT_CONFIGURED',
    });
  }

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please provide a valid admin email and password.' });
  }

  const { email, password } = parsed.data;
  if (!verifyAdminCredentials(email, password)) {
    return res.status(401).json({ error: 'Invalid organizer credentials. Access denied.' });
  }

  const token = signSessionToken({
    uid: 0,
    email: email.trim().toLowerCase(),
    name: 'Symposium Organizer',
    role: 'admin',
  });
  setSessionCookie(res, token);

  return res.status(200).json({
    user: {
      id: 0,
      email: email.trim().toLowerCase(),
      name: 'Symposium Organizer',
      role: 'admin',
    },
  });
}
