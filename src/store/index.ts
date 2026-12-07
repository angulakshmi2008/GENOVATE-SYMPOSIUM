import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  User, Participant, Coordinator, AttendanceRecord,
  FeedbackEntry, ProjectSubmission,
  SymposiumConfig, GenovateEvent,
} from '../types';
import { symposiumConfig as defaultConfig, events as defaultEvents } from '../data/siteData';
import { generateRegistrationId, generateAttendanceCode, generateQRToken } from '../lib/utils';

// ─── Initial Demo Seed Data ─────────────────────────
const SEED_PARTICIPANTS: Participant[] = [
  {
    id: 'part-demo-01',
    userId: 'demo-001',
    name: 'Aravind Subramanian',
    email: 'student@genovate.in',
    phone: '9840192834',
    college: 'SIMATS Engineering',
    department: 'Computational Biology',
    year: '3rd Year',
    type: 'internal',
    registrationId: 'GNV27-1001',
    registrationStatus: 'approved',
    paymentStatus: 'not_required',
    transactionId: null,
    paymentProofUrl: null,
    paymentRejectionReason: null,
    qrToken: 'gnv_token_demo_aravind_2027',
    attendanceCode: '48291',
    registeredEvents: ['event-01', 'event-02', 'event-05'],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'part-demo-02',
    userId: 'user-ext-02',
    name: 'Pooja Sundaram',
    email: 'pooja.s@annauniv.edu',
    phone: '9791029384',
    college: 'Anna University, CEG Campus',
    department: 'Biotechnology',
    year: '4th Year',
    type: 'external',
    registrationId: 'GNV27-1002',
    registrationStatus: 'pending',
    paymentStatus: 'submitted',
    transactionId: 'UPI402910492810',
    paymentProofUrl: '/logo.jpg', // Preview placeholder
    paymentRejectionReason: null,
    qrToken: null,
    attendanceCode: null,
    registeredEvents: ['event-01', 'event-03'],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'part-demo-03',
    userId: 'user-ext-03',
    name: 'Karthik Venkat',
    email: 'karthik@iitm.ac.in',
    phone: '9444102938',
    college: 'IIT Madras',
    department: 'Biological Engineering',
    year: 'Postgraduate',
    type: 'external',
    registrationId: 'GNV27-1003',
    registrationStatus: 'approved',
    paymentStatus: 'approved',
    transactionId: 'SBI910492019482',
    paymentProofUrl: '/logo.jpg',
    paymentRejectionReason: null,
    qrToken: 'gnv_token_demo_karthik_2027',
    attendanceCode: '73912',
    registeredEvents: ['event-02', 'event-04', 'event-07'],
    createdAt: new Date().toISOString(),
  },
];

const SEED_COORDINATORS: Coordinator[] = [
  {
    id: 'coord-001',
    userId: 'coord-001',
    name: 'Dr. S. Rajesh & Organizing Team',
    email: 'coordinator@genovate.in',
    phone: '9940874029',
    assignedEventIds: ['event-01', 'event-02', 'event-03', 'event-04'],
  },
];

const SEED_ATTENDANCE: AttendanceRecord[] = [
  {
    id: 'att-seed-01',
    participantId: 'part-demo-03',
    participantName: 'Karthik Venkat',
    registrationId: 'GNV27-1003',
    eventId: 'event-02',
    eventTitle: 'Event 02',
    attendanceCode: '73912',
    checkedInAt: new Date(Date.now() - 3600000).toISOString(),
    checkedInBy: 'Dr. S. Rajesh (Desk 1)',
    method: 'qr',
  },
];

// ─── Auth Store ─────────────────────────────────────
interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => { success: boolean; error?: string };
  register: (data: {
    name: string; email: string; password: string; role: 'participant';
  }) => { success: boolean; error?: string };
  logout: () => void;
}

const DEMO_USERS: Array<User & { password: string }> = [
  { id: 'coord-001', email: 'coordinator@genovate.in', role: 'coordinator', name: 'Kristen (Coordinator)', password: 'coord2027', createdAt: new Date().toISOString() },
  { id: 'demo-001', email: 'student@genovate.in', role: 'participant', name: 'Aravind Subramanian', password: 'student2027', createdAt: new Date().toISOString() },
];

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      login: (email, password) => {
        const registeredUsers = useRegistrationStore.getState().registeredUsers;
        const allUsers = [...DEMO_USERS, ...registeredUsers];
        const found = allUsers.find(u => u.email === email && u.password === password);
        if (found) {
          const { password: _, ...user } = found;
          set({ user, isAuthenticated: true });
          return { success: true };
        }
        return { success: false, error: 'Invalid email or password' };
      },
      register: (data) => {
        const registeredUsers = useRegistrationStore.getState().registeredUsers;
        if ([...DEMO_USERS, ...registeredUsers].find(u => u.email === data.email)) {
          return { success: false, error: 'Email already registered' };
        }
        const newUser: User & { password: string } = {
          id: `user-${Date.now()}`,
          email: data.email,
          role: 'participant',
          name: data.name,
          password: data.password,
          createdAt: new Date().toISOString(),
        };
        useRegistrationStore.getState().addRegisteredUser(newUser);
        const { password: _, ...user } = newUser;
        set({ user, isAuthenticated: true });
        return { success: true };
      },
      logout: () => set({ user: null, isAuthenticated: false }),
    }),
    { name: 'genovate-auth-v2' }
  )
);

// ─── Registration Store ─────────────────────────────
interface RegistrationState {
  participants: Participant[];
  registeredUsers: Array<User & { password: string }>;
  addRegisteredUser: (u: User & { password: string }) => void;
  addParticipant: (data: Omit<Participant, 'id' | 'registrationId' | 'qrToken' | 'attendanceCode' | 'createdAt' | 'registrationStatus' | 'paymentStatus'> & { type: 'internal' | 'external' }) => Participant;
  updateParticipant: (id: string, updates: Partial<Participant>) => void;
  getParticipantByUserId: (userId: string) => Participant | undefined;
  getParticipantByRegId: (regId: string) => Participant | undefined;
  approvePayment: (participantId: string, adminId: string) => void;
  rejectPayment: (participantId: string, reason: string, adminId: string) => void;
}

export const useRegistrationStore = create<RegistrationState>()(
  persist(
    (set, get) => ({
      participants: SEED_PARTICIPANTS,
      registeredUsers: [],
      addRegisteredUser: (u) => set(s => ({ registeredUsers: [...s.registeredUsers, u] })),
      addParticipant: (data) => {
        const registrationId = generateRegistrationId();
        const isInternal = data.type === 'internal';
        const qrToken = isInternal ? generateQRToken() : null;
        const attendanceCode = isInternal ? generateAttendanceCode(get().participants.map(p => p.attendanceCode).filter(Boolean) as string[]) : null;
        const participant: Participant = {
          ...data,
          id: `part-${Date.now()}`,
          registrationId,
          registrationStatus: isInternal ? 'approved' : 'pending',
          paymentStatus: isInternal ? 'not_required' : 'pending',
          qrToken,
          attendanceCode,
          createdAt: new Date().toISOString(),
        };
        set(s => ({ participants: [...s.participants, participant] }));
        return participant;
      },
      updateParticipant: (id, updates) => set(s => ({
        participants: s.participants.map(p => p.id === id ? { ...p, ...updates } : p),
      })),
      getParticipantByUserId: (userId) => get().participants.find(p => p.userId === userId),
      getParticipantByRegId: (regId) => get().participants.find(p => p.registrationId === regId),
      approvePayment: (participantId, _adminId) => {
        const existing = get().participants.map(p => p.attendanceCode).filter(Boolean) as string[];
        set(s => ({
          participants: s.participants.map(p =>
            p.id === participantId
              ? {
                  ...p,
                  paymentStatus: 'approved' as const,
                  registrationStatus: 'approved' as const,
                  qrToken: p.qrToken || generateQRToken(),
                  attendanceCode: p.attendanceCode || generateAttendanceCode(existing),
                }
              : p
          ),
        }));
      },
      rejectPayment: (participantId, reason, _adminId) => set(s => ({
        participants: s.participants.map(p =>
          p.id === participantId
            ? { ...p, paymentStatus: 'rejected' as const, paymentRejectionReason: reason }
            : p
        ),
      })),
    }),
    { name: 'genovate-registrations-v2' }
  )
);

// ─── Attendance Store ───────────────────────────────
interface AttendanceState {
  records: AttendanceRecord[];
  checkIn: (data: Omit<AttendanceRecord, 'id' | 'checkedInAt'>) => { success: boolean; error?: string };
  getEventAttendance: (eventId: string) => AttendanceRecord[];
  isCheckedIn: (participantId: string, eventId: string) => boolean;
}

export const useAttendanceStore = create<AttendanceState>()(
  persist(
    (set, get) => ({
      records: SEED_ATTENDANCE,
      checkIn: (data) => {
        if (get().isCheckedIn(data.participantId, data.eventId)) {
          return { success: false, error: 'Participant already checked in for this event' };
        }
        const record: AttendanceRecord = {
          ...data,
          id: `att-${Date.now()}`,
          checkedInAt: new Date().toISOString(),
        };
        set(s => ({ records: [...s.records, record] }));
        return { success: true };
      },
      getEventAttendance: (eventId) => get().records.filter(r => r.eventId === eventId),
      isCheckedIn: (participantId, eventId) => get().records.some(r => r.participantId === participantId && r.eventId === eventId),
    }),
    { name: 'genovate-attendance-v2' }
  )
);

// ─── Config Store ───────────────────────────────────
interface ConfigState {
  config: SymposiumConfig;
  events: GenovateEvent[];
  updateConfig: (updates: Partial<SymposiumConfig>) => void;
  setEvents: (events: GenovateEvent[]) => void;
  updateEvent: (id: string, updates: Partial<GenovateEvent>) => void;
  coordinators: Coordinator[];
  addCoordinator: (c: Coordinator) => void;
  updateCoordinator: (id: string, updates: Partial<Coordinator>) => void;
  removeCoordinator: (id: string) => void;
  feedbacks: FeedbackEntry[];
  addFeedback: (f: FeedbackEntry) => void;
  submissions: ProjectSubmission[];
  addSubmission: (s: ProjectSubmission) => void;
}

export const useConfigStore = create<ConfigState>()(
  persist(
    (set) => ({
      config: defaultConfig,
      events: defaultEvents,
      updateConfig: (updates) => set(s => ({ config: { ...s.config, ...updates } })),
      setEvents: (events) => set({ events }),
      updateEvent: (id, updates) => set(s => ({
        events: s.events.map(e => e.id === id ? { ...e, ...updates } : e),
      })),
      coordinators: SEED_COORDINATORS,
      addCoordinator: (c) => set(s => ({ coordinators: [...s.coordinators, c] })),
      updateCoordinator: (id, updates) => set(s => ({
        coordinators: s.coordinators.map(c => c.id === id ? { ...c, ...updates } : c),
      })),
      removeCoordinator: (id) => set(s => ({
        coordinators: s.coordinators.filter(c => c.id !== id),
      })),
      feedbacks: [
        {
          id: 'fb-1',
          participantId: 'part-demo-01',
          participantName: 'Aravind Subramanian',
          overallRating: 5,
          eventRatings: {},
          comments: 'Exceptional computational biology event challenges and seamless QR check-in experience.',
          suggestions: 'Introduce a dedicated session on protein folding algorithms next year.',
          submittedAt: new Date().toISOString(),
        },
      ],
      addFeedback: (f) => set(s => ({ feedbacks: [...s.feedbacks, f] })),
      submissions: [
        {
          id: 'sub-1',
          participantId: 'part-demo-01',
          participantName: 'Aravind Subramanian',
          projectTitle: 'DeepCrispr: Neural PAM Target Prediction Engine',
          description: 'A deep convolutional neural network for predicting off-target cleavage sites in CRISPR-Cas9 genome editing.',
          githubLink: 'https://github.com/simats-bio/deepcrispr-engine',
          liveLink: 'https://deepcrispr.simats.edu',
          pptUrl: null,
          submittedAt: new Date().toISOString(),
          eventId: 'event-01',
        },
      ],
      addSubmission: (sub) => set(s => ({ submissions: [...s.submissions, sub] })),
    }),
    { name: 'genovate-config-v3' }
  )
);
