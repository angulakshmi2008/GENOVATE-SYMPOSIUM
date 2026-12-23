import type { GenovateEvent } from '../types';
import { formatEventScheduleLabel } from './dateUtils';

export interface PublicReadiness {
  databaseConfigured: boolean;
  databaseConnected: boolean;
  googleOAuthConfigured: boolean;
  googleOAuthRedirectConfigured?: boolean;
  authSecretConfigured: boolean;
  adminConfigured: boolean;
  googleSheetsConfigured: boolean;
}

export interface PublicSymposiumSettings {
  eventDate: string;
  eventTime: string | null;
  dateDisplay: string;
  whatsappGroupLink: string | null;
  paymentQrDataUrl: string | null;
  paymentAccountDetails: string | null;
  paymentInstructions: string;
  internalRegnoRegex: string;
}

export interface PublicEventRecord {
  id: string;
  number: number;
  title: string;
  category: string;
  classification: 'technical' | 'non_technical';
  eventDate: string | null;
  timing: string | null;
  shortDescription: string;
  fullDescription: string;
  rules: string[];
  instructions: string[];
  feeAmount: number;
  isTeam: boolean;
  minTeamMembers: number;
  maxTeamMembers: number;
  teamSize: string | null;
  participation: 'Team' | 'Individual';
  venue: string | null;
  duration: string | null;
  coordinatorName: string | null;
  coordinatorPhone: string | null;
  registrationEnabled: boolean;
  accent?: string;
  visualType?: 'dna' | 'protein' | 'algorithm' | 'neural' | 'cellular' | 'code';
}

export interface PublicConfigResponse {
  googleClientId: string | null;
  readiness: PublicReadiness;
  settings: PublicSymposiumSettings;
  events?: PublicEventRecord[];
}

export interface AuthenticatedUser {
  id: number;
  email: string;
  name: string;
  role: 'participant' | 'admin';
  avatarUrl?: string | null;
}

export interface ExistingRegistrationSummary {
  registrationRef: string;
  fullName: string;
  googleEmail: string;
  phone: string;
  participantType: 'internal' | 'external';
  collegeName: string;
  internalRegNo: string | null;
  totalAmount: number;
  utr: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'FLAGGED';
  statusReason: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  attendanceCode?: string | null;
  qrPayload?: string | null;
  events: Array<{
    item_id: string;
    item_type: string;
    item_title: string;
    fee_amount: number;
    team_name: string | null;
    teamMembers?: Array<{
      name: string;
      email?: string | null;
      phone?: string | null;
    }>;
  }>;
}

export interface SessionResponse {
  authenticated: boolean;
  user: AuthenticatedUser | null;
  existingRegistration: ExistingRegistrationSummary | null;
  registrations?: ExistingRegistrationSummary[];
  databaseConnected?: boolean;
  databaseError?: string | null;
  emailOtpConfigured?: boolean;
  announcements?: {
    eventDate?: string;
    eventTime?: string | null;
    dateDisplay?: string;
    whatsappGroupLink?: string | null;
    paymentInstructions?: string | null;
  } | null;
  events?: PublicEventRecord[];
}

export function mapPublicEventsToStore(
  records: PublicEventRecord[],
  existingEvents: GenovateEvent[]
): GenovateEvent[] {
  const existingMap = new Map(existingEvents.map((e) => [e.id, e]));
  return records.map((rec) => {
    const prev = existingMap.get(rec.id);
    return {
      ...prev,
      id: rec.id,
      number: rec.number,
      title: rec.title,
      category: rec.category,
      classification: rec.classification,
      shortDescription: rec.shortDescription,
      fullDescription: rec.fullDescription,
      rules: rec.rules,
      instructions: rec.instructions,
      teamSize: rec.teamSize,
      fee: `₹${rec.feeAmount}`,
      feeAmount: rec.feeAmount,
      participation: rec.participation,
      minTeamMembers: rec.minTeamMembers,
      maxTeamMembers: rec.maxTeamMembers,
      coordinatorName: rec.coordinatorName,
      coordinatorPhone: rec.coordinatorPhone,
      eventDate: rec.eventDate ?? null,
      timing: rec.timing ?? null,
      schedule: formatEventScheduleLabel(rec.eventDate, rec.timing, prev?.schedule ?? null),
      venue: rec.venue,
      duration: rec.duration ?? undefined,
      status: rec.registrationEnabled ? 'upcoming' : 'registration_closed',
      registrationEnabled: rec.registrationEnabled,
      imageUrl: prev?.imageUrl ?? null,
      isDetailsAvailable: true,
      accent: rec.accent ?? prev?.accent ?? '#84cc16',
      visualType: rec.visualType ?? prev?.visualType ?? 'dna',
    };
  });
}

export async function fetchPublicConfig(): Promise<PublicConfigResponse> {
  const res = await fetch('/api/config/public', { credentials: 'include' });
  if (!res.ok) {
    throw new Error('Unable to reach backend configuration endpoint.');
  }
  return res.json();
}

export async function fetchCurrentSession(): Promise<SessionResponse> {
  const res = await fetch('/api/auth/me', { credentials: 'include' });
  if (!res.ok) {
    return { authenticated: false, user: null, existingRegistration: null, registrations: [] };
  }
  return res.json();
}

export async function requestParticipantOtp(email: string): Promise<{ ok: boolean; message: string }> {
  const res = await fetch('/api/auth/me', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ action: 'requestOtp', email }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to send verification code.');
  }
  return data;
}

export async function verifyParticipantOtp(email: string, code: string): Promise<{ ok: boolean; user: AuthenticatedUser }> {
  const res = await fetch('/api/auth/me', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ action: 'verifyOtp', email, code }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Verification failed.');
  }
  return data;
}

export async function authenticateWithGoogle(credential: string): Promise<{
  user: AuthenticatedUser;
  existingRegistration: ExistingRegistrationSummary | null;
}> {
  const res = await fetch('/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ credential }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Google authentication failed.');
  }
  return data;
}

export async function adminLoginRequest(email: string, password: string): Promise<{ user: AuthenticatedUser }> {
  const res = await fetch('/api/auth/admin-login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Admin login failed.');
  }
  return data;
}

export async function logoutRequest(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
}

export async function submitRegistrationRequest(payload: {
  fullName: string;
  phone: string;
  participantType: 'internal' | 'external';
  collegeName?: string;
  internalRegNo?: string;
  rulesAccepted: true;
  selectedItems: Array<{
    itemId: string;
    teamName?: string;
    teamMembers?: Array<{ name: string; email?: string; phone?: string }>;
  }>;
  utr?: string | null;
  screenshot?: {
    fileName: string;
    mimeType: 'image/png' | 'image/jpeg' | 'image/jpg' | 'image/webp';
    base64Data: string;
  } | null;
}) {
  const res = await fetch('/api/registrations/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    const err: any = new Error(data.error || 'Failed to submit registration.');
    err.field = data.field;
    err.status = res.status;
    throw err;
  }
  return data;
}

export interface AdminEventInput {
  id?: string;
  number?: number;
  title: string;
  classification: 'technical' | 'non_technical';
  category?: string;
  eventDate?: string | null;
  timing?: string | null;
  shortDescription: string;
  fullDescription: string;
  rules: string[];
  instructions?: string[];
  feeAmount: number;
  isTeam: boolean;
  minTeamMembers: number;
  maxTeamMembers: number;
  teamSize?: string | null;
  venue?: string | null;
  duration?: string | null;
  coordinatorName?: string | null;
  coordinatorPhone?: string | null;
  registrationEnabled: boolean;
}

export async function fetchAdminEvents(): Promise<PublicEventRecord[]> {
  const res = await fetch('/api/admin/settings', { credentials: 'include' });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to load events from database.');
  }
  return data.events || [];
}

export async function createAdminEvent(event: AdminEventInput): Promise<PublicEventRecord[]> {
  const res = await fetch('/api/admin/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ action: 'createEvent', event }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to create event.');
  }
  return data.events || [];
}

export async function updateAdminEvent(event: AdminEventInput & { id: string }): Promise<PublicEventRecord[]> {
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ action: 'updateEvent', event }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to update event.');
  }
  return data.events || [];
}
