import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store';
import { fetchCurrentSession } from './lib/api';
import type { UserRole } from './types';

// Layouts
import PublicLayout from './components/layout/PublicLayout';
import DashboardLayout from './components/layout/DashboardLayout';

// Public pages
import HomePage from './pages/public/HomePage';
import AboutPage from './pages/public/AboutPage';
import EventsPage from './pages/public/EventsPage';
import EventDetailPage from './pages/public/EventDetailPage';
import SchedulePage from './pages/public/SchedulePage';
import PricingPage from './pages/public/PricingPage';
import RulesPage from './pages/public/RulesPage';
import FaqsPage from './pages/public/FaqsPage';
import ContactPage from './pages/public/ContactPage';
import PrivacyPage from './pages/public/PrivacyPage';
import RegisterPage from './pages/auth/RegisterPage';
import LoginPage from './pages/auth/LoginPage';
import ParticipantLoginPage from './pages/auth/ParticipantLoginPage';

// Participant pages
import ParticipantDashboard from './pages/participant/ParticipantDashboard';
import ParticipantRegistrations from './pages/participant/ParticipantRegistrations';
import ParticipantPayment from './pages/participant/ParticipantPayment';
import ParticipantQR from './pages/participant/ParticipantQR';
import ParticipantODLetter from './pages/participant/ParticipantODLetter';
import ParticipantFeedback from './pages/participant/ParticipantFeedback';
import ParticipantSubmission from './pages/participant/ParticipantSubmission';

// Coordinator pages
import CoordinatorDashboard from './pages/coordinator/CoordinatorDashboard';
import CoordinatorEvents from './pages/coordinator/CoordinatorEvents';
import CoordinatorAttendance from './pages/coordinator/CoordinatorAttendance';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminRegistrations from './pages/admin/AdminRegistrations';
import AdminEvents from './pages/admin/AdminEvents';
import AdminPayments from './pages/admin/AdminPayments';
import AdminCoordinators from './pages/admin/AdminCoordinators';
import AdminAttendance from './pages/admin/AdminAttendance';
import AdminFeedback from './pages/admin/AdminFeedback';
import AdminSubmissions from './pages/admin/AdminSubmissions';
import AdminSettings from './pages/admin/AdminSettings';
import AdminResults from './pages/admin/AdminResults';

function ProtectedAdminRoute({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<'checking' | 'authorized' | 'denied'>('checking');

  useEffect(() => {
    let active = true;
    fetchCurrentSession()
      .then((res) => {
        if (!active) return;
        if (res.authenticated && res.user?.role === 'admin') {
          setStatus('authorized');
        } else {
          setStatus('denied');
        }
      })
      .catch(() => {
        if (active) setStatus('denied');
      });
    return () => {
      active = false;
    };
  }, []);

  if (status === 'checking') {
    return (
      <div className="min-h-screen bg-[#070707] text-gray-400 flex items-center justify-center text-xs font-mono">
        Verifying organizer authorization...
      </div>
    );
  }
  if (status === 'denied') {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function ProtectedParticipantRoute({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<'checking' | 'authorized' | 'denied'>('checking');

  useEffect(() => {
    let active = true;
    fetchCurrentSession()
      .then((res) => {
        if (!active) return;
        if (res.authenticated && res.user?.role === 'participant') {
          setStatus('authorized');
        } else {
          setStatus('denied');
        }
      })
      .catch(() => {
        if (active) setStatus('denied');
      });
    return () => {
      active = false;
    };
  }, []);

  if (status === 'checking') {
    return (
      <div className="min-h-screen bg-[#070707] text-gray-400 flex items-center justify-center text-xs font-mono">
        Verifying participant session...
      </div>
    );
  }
  if (status === 'denied') {
    return <Navigate to="/participant-login" replace />;
  }
  return <>{children}</>;
}

function ProtectedRoute({ children, role }: { children: React.ReactNode; role: UserRole }) {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/events/:eventId" element={<EventDetailPage />} />
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/rules" element={<RulesPage />} />
          <Route path="/faqs" element={<FaqsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
        </Route>

        {/* Auth */}
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/participant-login" element={<ParticipantLoginPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Participant */}
        <Route path="/participant" element={<ProtectedParticipantRoute><DashboardLayout role="participant" /></ProtectedParticipantRoute>}>
          <Route index element={<ParticipantDashboard />} />
          <Route path="registrations" element={<ParticipantRegistrations />} />
          <Route path="payment" element={<ParticipantPayment />} />
          <Route path="qr" element={<ParticipantQR />} />
          <Route path="od-letter" element={<ParticipantODLetter />} />
          <Route path="feedback" element={<ParticipantFeedback />} />
          <Route path="submission" element={<ParticipantSubmission />} />
        </Route>

        {/* Coordinator */}
        <Route path="/coordinator" element={<ProtectedRoute role="coordinator"><DashboardLayout role="coordinator" /></ProtectedRoute>}>
          <Route index element={<CoordinatorDashboard />} />
          <Route path="events" element={<CoordinatorEvents />} />
          <Route path="attendance" element={<CoordinatorAttendance />} />
        </Route>

        {/* Admin */}
        <Route path="/admin" element={<ProtectedAdminRoute><DashboardLayout role="admin" /></ProtectedAdminRoute>}>
          <Route index element={<AdminDashboard />} />
          <Route path="registrations" element={<AdminRegistrations />} />
          <Route path="events" element={<AdminEvents />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="coordinators" element={<AdminCoordinators />} />
          <Route path="attendance" element={<AdminAttendance />} />
          <Route path="feedback" element={<AdminFeedback />} />
          <Route path="submissions" element={<AdminSubmissions />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="results" element={<AdminResults />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
