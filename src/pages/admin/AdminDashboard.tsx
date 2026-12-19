import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, CreditCard, Sliders, Shield, AlertCircle, CheckCircle2, Clock, Calendar } from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats] = useState<{
    total: number;
    internal: number;
    external: number;
    pending: number;
    approved: number;
    flagged: number;
    rejected: number;
  } | null>(null);
  const [health, setHealth] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/registrations', { credentials: 'include' }).then((r) => r.json().then((d) => ({ ok: r.ok, d }))),
      fetch('/api/health').then((r) => r.json()),
    ])
      .then(([regRes, healthRes]) => {
        setHealth(healthRes?.status || null);
        if (!regRes.ok) {
          setStats(null);
          setError(regRes.d?.error || 'Database connection unavailable');
          return;
        }
        const list = regRes.d.registrations || [];
        setStats({
          total: list.length,
          internal: list.filter((r: any) => r.participantType === 'internal').length,
          external: list.filter((r: any) => r.participantType === 'external').length,
          pending: list.filter((r: any) => r.status === 'PENDING').length,
          approved: list.filter((r: any) => r.status === 'APPROVED').length,
          flagged: list.filter((r: any) => r.status === 'FLAGGED').length,
          rejected: list.filter((r: any) => r.status === 'REJECTED').length,
        });
      })
      .catch(() => {
        setStats(null);
        setError('Unable to reach backend APIs.');
      });
  }, []);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="p-6 sm:p-8 rounded-3xl bg-[#0f0f0f] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#39ff14]/10 border border-[#39ff14]/30 text-[#39ff14] text-xs font-mono mb-2 uppercase">
            <Shield className="w-3.5 h-3.5" /> Organizer Command Center
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-white">GENOVATE 2027 Admin</h1>
          <p className="text-xs text-gray-400 mt-1">SIMATS Engineering • Department of Computational Biology</p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/admin/settings"
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-white flex items-center gap-2"
          >
            <Sliders className="w-4 h-4 text-[#39ff14]" /> Symposium Settings
          </Link>
          <Link
            to="/admin/registrations"
            className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-xs font-mono text-amber-300 flex items-center gap-2 font-semibold"
          >
            <CreditCard className="w-4 h-4" /> Pending Verification ({stats ? stats.pending : '—'})
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="p-6 rounded-2xl bg-[#0d0d0d] border border-white/5">
          <span className="text-[11px] font-mono text-gray-400 uppercase">Total Registrations</span>
          <div className="font-display text-3xl font-bold text-white mt-1">{stats ? stats.total : '—'}</div>
          <div className="text-[10px] font-mono text-gray-500 mt-2">
            Internal: {stats ? stats.internal : '—'} • External: {stats ? stats.external : '—'}
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[#0d0d0d] border border-white/5">
          <span className="text-[11px] font-mono text-gray-400 uppercase flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-400" /> Pending Verification
          </span>
          <div className="font-display text-3xl font-bold text-amber-400 mt-1">{stats ? stats.pending : '—'}</div>
          <div className="text-[10px] font-mono text-gray-500 mt-2">Flagged: {stats ? stats.flagged : '—'}</div>
        </div>

        <div className="p-6 rounded-2xl bg-[#0d0d0d] border border-white/5">
          <span className="text-[11px] font-mono text-gray-400 uppercase flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#39ff14]" /> Approved
          </span>
          <div className="font-display text-3xl font-bold text-[#39ff14] mt-1">{stats ? stats.approved : '—'}</div>
          <div className="text-[10px] font-mono text-gray-500 mt-2">Rejected: {stats ? stats.rejected : '—'}</div>
        </div>

        <div className="p-6 rounded-2xl bg-[#0d0d0d] border border-white/5 text-xs font-mono space-y-1.5">
          <span className="text-[11px] text-gray-400 uppercase block">Integration Status</span>
          <div>
            Storage:{' '}
            <span className={health?.databaseConnected ? 'text-[#39ff14]' : 'text-rose-400'}>
              {health?.storageBackend === 'mysql'
                ? 'MySQL Connected'
                : health?.storageBackend === 'sheets'
                  ? 'Google Sheets Bridge'
                  : health?.databaseConnected
                    ? 'Connected'
                    : 'Not Connected'}
            </span>
          </div>
          <div>Google OAuth: <span className={health?.googleOAuthConfigured ? 'text-[#39ff14]' : 'text-amber-400'}>{health?.googleOAuthConfigured ? 'Configured' : 'Pending'}</span></div>
          <div>Google Sheets: <span className={health?.googleSheetsConfigured ? 'text-[#39ff14]' : 'text-amber-400'}>{health?.googleSheetsConfigured ? 'Active' : 'Pending'}</span></div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Link to="/admin/registrations" className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 hover:border-[#39ff14]/40 transition-colors">
          <Users className="w-6 h-6 text-[#39ff14] mb-3" />
          <h3 className="font-heading text-xl font-bold text-white">Registration &amp; Payment Verification</h3>
          <p className="text-xs text-gray-400 mt-1">Inspect screenshots, verify UTRs, approve/reject/flag registrations, and export CSV or JSON backups.</p>
        </Link>

        <Link to="/admin/events" className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 hover:border-[#39ff14]/40 transition-colors">
          <Calendar className="w-6 h-6 text-amber-400 mb-3" />
          <h3 className="font-heading text-xl font-bold text-white">Events Manager</h3>
          <p className="text-xs text-gray-400 mt-1">Add new events, edit names, descriptions, rules, categories, team limits, fees, and registration availability.</p>
        </Link>

        <Link to="/admin/settings" className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 hover:border-[#39ff14]/40 transition-colors">
          <Sliders className="w-6 h-6 text-cyan-400 mb-3" />
          <h3 className="font-heading text-xl font-bold text-white">Symposium Settings</h3>
          <p className="text-xs text-gray-400 mt-1">Update event date/time, upload official payment QR image, set WhatsApp community link, and connect Google Sheets.</p>
        </Link>
      </div>
    </div>
  );
}
