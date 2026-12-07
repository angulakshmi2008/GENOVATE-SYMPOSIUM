import { useEffect, useState } from 'react';
import { NavLink, Link, useNavigate, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  CreditCard,
  MessageSquare,
  UploadCloud,
  Users,
  ScanLine,
  Sliders,
  Award,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Shield,
  Activity,
  ChevronRight,
} from 'lucide-react';
import { useAuthStore } from '../../store';
import { fetchCurrentSession, logoutRequest, type AuthenticatedUser } from '../../lib/api';
import type { UserRole } from '../../types';

interface DashboardLayoutProps {
  role: UserRole;
}

export default function DashboardLayout({ role }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const [sessionUser, setSessionUser] = useState<AuthenticatedUser | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    fetchCurrentSession()
      .then((res) => {
        if (active && res.authenticated && res.user) {
          setSessionUser(res.user);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const activeUser = sessionUser || user;

  const handleLogout = async () => {
    await logoutRequest().catch(() => {});
    logout();
    navigate(role === 'participant' ? '/participant-login' : '/login');
  };

  const participantNav = [
    { to: '/participant', end: true, label: 'Registration Status', icon: LayoutDashboard },
  ];

  const coordinatorNav = [
    { to: '/coordinator', end: true, label: 'Coordinator Desk', icon: LayoutDashboard },
    { to: '/coordinator/events', label: 'Assigned Events', icon: Calendar },
    { to: '/coordinator/attendance', label: 'QR Scanner & Check-in', icon: ScanLine },
  ];

  const adminNav = [
    { to: '/admin', end: true, label: 'Executive Analytics', icon: LayoutDashboard },
    { to: '/admin/registrations', label: 'Registration Desk', icon: Users },
    { to: '/admin/events', label: 'Events Manager', icon: Calendar },
    { to: '/admin/payments', label: 'Payment Approvals', icon: CreditCard },
    { to: '/admin/coordinators', label: 'Coordinators', icon: Shield },
    { to: '/admin/attendance', label: 'Live Attendance', icon: Activity },
    { to: '/admin/submissions', label: 'Submissions', icon: UploadCloud },
    { to: '/admin/feedback', label: 'Feedback Desk', icon: MessageSquare },
    { to: '/admin/results', label: 'Results Publishing', icon: Award },
    { to: '/admin/settings', label: 'Symposium Config', icon: Sliders },
  ];

  const navLinks = role === 'admin' ? adminNav : role === 'coordinator' ? coordinatorNav : participantNav;

  const roleTitle = role === 'admin' ? 'Master Admin' : role === 'coordinator' ? 'Event Coordinator' : 'Participant Portal';
  const roleBadgeColor = role === 'admin' ? 'text-amber-400 border-amber-500/30 bg-amber-500/10' : role === 'coordinator' ? 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10' : 'text-[#39ff14] border-[#39ff14]/30 bg-[#39ff14]/10';

  return (
    <div className="min-h-screen bg-[#070707] text-[#d4d4d4] flex flex-col md:flex-row">
      {/* Mobile Top Header */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-[#0d0d0d] border-b border-white/5 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link to="/" className="flex items-center gap-2">
            <img src="/logo.jpg" alt="Logo" className="w-7 h-7 rounded-full border border-[#39ff14]/40" />
            <span className="font-display font-bold text-white text-sm tracking-wider">GENOVATE</span>
          </Link>
        </div>
        <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase ${roleBadgeColor}`}>
          {role}
        </span>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#0a0a0a] border-r border-white/5 flex flex-col justify-between transition-transform duration-300 ease-in-out md:translate-x-0 md:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full overflow-hidden">
          {/* Sidebar Header */}
          <div className="p-5 border-b border-white/5 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="relative">
                <img
                  src="/logo.jpg"
                  alt="GENOVATE 2027"
                  className="w-10 h-10 rounded-full border border-[#39ff14]/40 group-hover:border-[#39ff14] transition-all"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-[#39ff14] rounded-full border-2 border-black animate-pulse" />
              </div>
              <div>
                <div className="font-display font-bold text-white text-base tracking-wider flex items-center gap-1.5">
                  GENOVATE <span className="text-[#39ff14] text-xs">2027</span>
                </div>
                <div className="text-[11px] text-[#999] tracking-wider uppercase font-mono">
                  {roleTitle}
                </div>
              </div>
            </Link>

            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Identity Box */}
          <div className="p-4 mx-3 my-3 rounded-xl bg-[#121212] border border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center font-bold text-white uppercase text-sm">
                {activeUser?.name ? activeUser.name.slice(0, 2) : 'GE'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">{activeUser?.name || 'Verified User'}</p>
                <p className="text-[11px] text-gray-500 truncate">{activeUser?.email || 'Verified Session'}</p>
              </div>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto custom-scrollbar">
            <div className="text-[10px] uppercase tracking-widest text-gray-500 px-3 py-1 font-mono">
              Navigation
            </div>
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium tracking-wide transition-all ${
                      isActive
                        ? 'bg-[#39ff14]/10 text-[#39ff14] border border-[#39ff14]/30 shadow-[0_0_15px_rgba(57,255,20,0.08)]'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-30 group-hover:opacity-100" />
                </NavLink>
              );
            })}
          </nav>

          {/* Bottom Actions */}
          <div className="p-4 border-t border-white/5 space-y-2">
            <Link
              to="/"
              className="flex items-center justify-between px-3 py-2 text-xs text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
            >
              <span className="flex items-center gap-2">
                <ExternalLink className="w-3.5 h-3.5 text-[#39ff14]" />
                Public Website
              </span>
              <span className="text-[10px] font-mono text-gray-500">Live</span>
            </Link>

            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 border border-rose-500/20 rounded-lg transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Desktop Top Bar */}
        <header className="hidden md:flex items-center justify-between px-8 py-4 bg-[#0a0a0a]/70 backdrop-blur-md border-b border-white/5 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400 uppercase tracking-widest font-mono">Symposium Console</span>
            <span className="text-gray-600">/</span>
            <span className="text-xs text-white font-medium">{roleTitle}</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs">
              <span className="w-2 h-2 rounded-full bg-[#39ff14] animate-ping" />
              <span className="text-[11px] font-mono text-gray-300">GENOVATE '27 System Active</span>
            </div>

            <span className={`text-xs font-mono px-2.5 py-1 rounded border uppercase ${roleBadgeColor}`}>
              {role}
            </span>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
