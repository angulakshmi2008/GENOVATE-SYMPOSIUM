import { v4 as uuidv4 } from 'uuid';

export function generateRegistrationId(): string {
  const prefix = 'GNV';
  const year = '27';
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}${year}-${num}`;
}

export function generateQRToken(): string {
  return `gnv_${uuidv4().replace(/-/g, '').substring(0, 24)}`;
}

export function generateAttendanceCode(existingCodes: string[]): string {
  const existing = new Set(existingCodes);
  let code: string;
  let attempts = 0;
  do {
    code = String(Math.floor(10000 + Math.random() * 90000));
    attempts++;
    if (attempts > 50000) throw new Error('Cannot generate unique attendance code');
  } while (existing.has(code));
  return code;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
