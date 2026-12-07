// ─── Types ─────────────────────────────────────────────
export type UserRole = 'participant' | 'coordinator' | 'admin';

export type RegistrationStatus = 'pending' | 'approved' | 'rejected';
export type PaymentStatus = 'not_required' | 'pending' | 'submitted' | 'approved' | 'rejected';
export type ParticipantType = 'internal' | 'external';
export type EventStatus = 'upcoming' | 'registration_open' | 'registration_closed' | 'ongoing' | 'completed';
export type AttendanceStatus = 'not_checked_in' | 'checked_in';

export interface SymposiumConfig {
  name: string;
  year: number;
  college: string;
  department: string;
  theme: string;
  tagline: string;
  dateDisplay: string;
  eventDate: string; // YYYY-MM-DD (e.g. '2027-02-01', editable to '2027-02-02')
  eventTime: string | null; // HH:mm or null if not confirmed yet
  exactDate: string | null; // Computed ISO string or null
  venue: string;
  logoUrl: string;
  registrationOpen: boolean;
  registrationStartDate: string | null;
  registrationEndDate: string | null;
  whatsappGroupLink: string | null;
  paymentQrImageUrl: string | null;
  paymentAccountDetails: string | null;
  paymentInstructions: string;
  internalRegnoRegex: string;
  sheetsSpreadsheetUrl: string | null;
  registrationFee: string | null;
  odLetterEnabled: boolean;
  odLetterSignatureUrl: string | null;
  announcement: string | null;
  socialLinks: {
    instagram: string | null;
    twitter: string | null;
    linkedin: string | null;
    youtube: string | null;
  };
  facultyConvenor: {
    name: string;
    phone: string;
  };
  studentConvenor: {
    name: string;
    phone: string;
  };
}

export interface GenovateEvent {
  id: string;
  number: number;
  title: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  rules: string[];
  teamSize: string | null;
  fee: string | null;
  feeAmount?: number;
  coordinatorName: string | null;
  coordinatorPhone: string | null;
  eventDate?: string | null;
  timing?: string | null;
  schedule: string | null;
  venue: string | null;
  status: EventStatus;
  registrationEnabled: boolean;
  imageUrl: string | null;
  isDetailsAvailable: boolean;

  // Rich Editorial & Flip Card Metadata
  classification?: 'technical' | 'non_technical';
  minTeamMembers?: number;
  maxTeamMembers?: number;
  participation?: 'Team' | 'Individual' | 'Flexible';
  tagline?: string;
  eligibility?: string;
  rounds?: Array<{ number: number; name: string; description: string }>;
  duration?: string;
  requirements?: string[];
  judgingCriteria?: string[];
  instructions?: string[];
  accent?: string;
  visualType?: 'dna' | 'protein' | 'algorithm' | 'neural' | 'cellular' | 'code';
}

export interface User {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  createdAt: string;
}

export interface Participant {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  college: string;
  department: string;
  year: string;
  type: ParticipantType;
  registrationId: string;
  registrationStatus: RegistrationStatus;
  paymentStatus: PaymentStatus;
  transactionId: string | null;
  paymentProofUrl: string | null;
  paymentRejectionReason: string | null;
  qrToken: string | null;
  attendanceCode: string | null;
  registeredEvents: string[];
  createdAt: string;
}

export interface Coordinator {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  assignedEventIds: string[];
}

export interface AttendanceRecord {
  id: string;
  participantId: string;
  participantName: string;
  registrationId: string;
  eventId: string;
  eventTitle: string;
  attendanceCode: string;
  checkedInAt: string;
  checkedInBy: string;
  method: 'qr' | 'manual';
}

export interface PaymentSubmission {
  id: string;
  participantId: string;
  participantName: string;
  college: string;
  transactionId: string;
  proofUrl: string;
  amount: string;
  submittedAt: string;
  status: PaymentStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
}

export interface FeedbackEntry {
  id: string;
  participantId: string;
  participantName: string;
  overallRating: number;
  eventRatings: Record<string, number>;
  comments: string;
  suggestions: string;
  submittedAt: string;
}

export interface ProjectSubmission {
  id: string;
  participantId: string;
  participantName: string;
  projectTitle: string;
  description: string;
  githubLink: string | null;
  liveLink: string | null;
  pptUrl: string | null;
  submittedAt: string;
  eventId: string;
}
