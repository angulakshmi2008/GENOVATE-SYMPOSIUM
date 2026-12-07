import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Download,
  CheckCircle2,
  XCircle,
  Flag,
  Eye,
  X,
  RefreshCw,
  Database,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import Button from '../../components/ui/Button';

interface AdminRegistrationItem {
  id: number;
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
  reviewedBy: string | null;
  reviewedAt: string | null;
  sheetsSynced: boolean;
  hasScreenshot: boolean;
  createdAt: string;
  events: Array<{
    itemId: string;
    itemType: string;
    itemTitle: string;
    feeAmount: number;
    teamName: string | null;
    teamMembers: Array<{ name: string; email: string | null; phone: string | null }>;
  }>;
  auditLogs: Array<{
    adminEmail: string;
    action: string;
    reason: string | null;
    createdAt: string;
  }>;
}

export default function AdminRegistrations() {
  const [registrations, setRegistrations] = useState<AdminRegistrationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'internal' | 'external'>('all');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'FLAGGED'>('ALL');
  const [selected, setSelected] = useState<AdminRegistrationItem | null>(null);
  const [reasonInput, setReasonInput] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [sheetsUrl, setSheetsUrl] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (typeFilter !== 'all') params.set('type', typeFilter);

      const [regRes, setRes] = await Promise.all([
        fetch(`/api/admin/registrations?${params.toString()}`, { credentials: 'include' }),
        fetch('/api/admin/settings', { credentials: 'include' }),
      ]);

      const regData = await regRes.json();
      if (!regRes.ok) {
        throw new Error(regData.error || 'Failed to fetch registrations.');
      }
      setRegistrations(regData.registrations || []);

      if (setRes.ok) {
        const setData = await setRes.json();
        setSheetsUrl(setData?.settings?.sheetsSpreadsheetUrl || null);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to connect to MySQL registrations database.');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter, typeFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleAction = async (regId: number, action: 'APPROVED' | 'REJECTED' | 'FLAGGED' | 'SYNC_SHEET') => {
    if ((action === 'REJECTED' || action === 'FLAGGED') && reasonInput.trim().length < 3) {
      setError(`Please enter a clear reason before marking as ${action}.`);
      return;
    }

    setActionBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          registrationId: regId,
          action,
          reason: action === 'SYNC_SHEET' ? undefined : reasonInput.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update registration.');
      }
      setActionMsg(
        action === 'SYNC_SHEET'
          ? `Registration ${data.registrationRef} synced to Google Sheets.`
          : `Registration ${data.registrationRef} updated to ${data.status}.`
      );
      setSelected(null);
      setReasonInput('');
      await loadData();
      setTimeout(() => setActionMsg(null), 4000);
    } catch (err: any) {
      setError(err?.message || 'Action failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const statusBadge = (status: AdminRegistrationItem['status']) => {
    switch (status) {
      case 'APPROVED':
        return 'bg-[#39ff14]/15 text-[#39ff14] border-[#39ff14]/30';
      case 'REJECTED':
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      case 'FLAGGED':
        return 'bg-orange-500/15 text-orange-300 border-orange-500/30';
      default:
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-white">Registration &amp; Verification Desk</h1>
          <p className="text-xs text-gray-400 mt-1">
            Persistent MySQL records • Manual payment &amp; eligibility approval
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {sheetsUrl && (
            <a
              href={sheetsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-mono hover:bg-emerald-500/25"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Google Sheet</span>
            </a>
          )}

          <a
            href="/api/admin/export?format=csv"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-mono text-white hover:bg-white/10"
          >
            <Download className="w-3.5 h-3.5 text-[#39ff14]" />
            <span>Export CSV</span>
          </a>

          <a
            href="/api/admin/export?format=backup"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-mono text-white hover:bg-white/10"
          >
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span>Backup JSON</span>
          </a>

          <Button onClick={loadData} variant="dark" size="sm" className="gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {actionMsg && (
        <div className="p-4 rounded-xl bg-[#39ff14]/10 border border-[#39ff14]/30 text-[#39ff14] text-xs font-mono flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="p-4 rounded-2xl bg-[#0f0f0f] border border-white/5 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
        <div className="relative w-full lg:w-96">
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, Reg Ref, college, phone, UTR..."
            className="w-full bg-[#141414] border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-gray-500 focus:border-[#39ff14] outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          {(['ALL', 'PENDING', 'APPROVED', 'FLAGGED', 'REJECTED'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                statusFilter === st ? 'bg-[#39ff14]/20 text-[#39ff14] font-semibold' : 'bg-[#141414] text-gray-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}

          <span className="text-gray-600 px-1">|</span>

          {(['all', 'internal', 'external'] as const).map((tp) => (
            <button
              key={tp}
              onClick={() => setTypeFilter(tp)}
              className={`px-3 py-1.5 rounded-lg uppercase cursor-pointer transition-colors ${
                typeFilter === tp ? 'bg-white/15 text-white font-semibold' : 'bg-[#141414] text-gray-400 hover:text-white'
              }`}
            >
              {tp}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="p-6 rounded-3xl bg-[#0f0f0f] border border-white/5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-gray-400 font-mono uppercase text-[10px]">
              <th className="pb-3 px-3">Ref ID</th>
              <th className="pb-3 px-3">Participant</th>
              <th className="pb-3 px-3">Type / College</th>
              <th className="pb-3 px-3">Events &amp; Fee</th>
              <th className="pb-3 px-3">UTR Reference</th>
              <th className="pb-3 px-3">Status</th>
              <th className="pb-3 px-3 text-right">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {registrations.map((reg) => (
              <tr key={reg.id} className="hover:bg-white/[0.02]">
                <td className="py-3.5 px-3 font-mono font-bold text-white whitespace-nowrap">{reg.registrationRef}</td>
                <td className="py-3.5 px-3">
                  <div className="font-medium text-white">{reg.fullName}</div>
                  <div className="text-[11px] text-gray-400 font-mono">{reg.googleEmail}</div>
                  <div className="text-[11px] text-gray-500 font-mono">{reg.phone}</div>
                </td>
                <td className="py-3.5 px-3">
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-white/5 text-gray-300">
                    {reg.participantType}
                  </span>
                  <div className="text-gray-300 mt-1 truncate max-w-[180px]">{reg.collegeName}</div>
                  {reg.internalRegNo && (
                    <div className="text-[10px] font-mono text-cyan-400">RegNo: {reg.internalRegNo}</div>
                  )}
                </td>
                <td className="py-3.5 px-3">
                  <div className="text-white font-semibold">₹{reg.totalAmount}</div>
                  <div className="text-[11px] text-gray-400">{reg.events.length} event(s)</div>
                </td>
                <td className="py-3.5 px-3 font-mono text-cyan-400">
                  {reg.utr || <span className="text-gray-500">N/A (Waived)</span>}
                </td>
                <td className="py-3.5 px-3">
                  <span className={`text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full border ${statusBadge(reg.status)}`}>
                    {reg.status}
                  </span>
                </td>
                <td className="py-3.5 px-3 text-right">
                  <button
                    onClick={() => {
                      setSelected(reg);
                      setReasonInput(reg.statusReason || '');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white font-mono text-[11px] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#39ff14]" />
                    <span>Review</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && registrations.length === 0 && (
          <div className="text-center py-12 text-gray-500 text-xs font-mono">
            No registrations found in the database matching current filters.
          </div>
        )}
      </div>

      {/* Inspection & Verification Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="p-6 sm:p-8 rounded-3xl bg-[#0f0f0f] border border-white/10 max-w-2xl w-full relative space-y-6 my-8 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelected(null)}
              className="absolute top-6 right-6 text-gray-400 hover:text-white cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#39ff14]">
                {selected.registrationRef} • {selected.participantType}
              </span>
              <h2 className="font-heading text-2xl font-bold text-white mt-0.5">{selected.fullName}</h2>
              <p className="text-xs text-gray-400 font-mono">
                {selected.googleEmail} • {selected.phone}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono p-4 rounded-2xl bg-[#141414] border border-white/5">
              <div>
                <span className="text-gray-500 block text-[10px] uppercase">College</span>
                <span className="text-white">{selected.collegeName}</span>
              </div>
              {selected.internalRegNo && (
                <div>
                  <span className="text-gray-500 block text-[10px] uppercase">Internal Reg No</span>
                  <span className="text-cyan-400">{selected.internalRegNo}</span>
                </div>
              )}
              <div>
                <span className="text-gray-500 block text-[10px] uppercase">UTR / Transaction Ref</span>
                <span className="text-cyan-400 font-bold">{selected.utr || 'N/A (Waived)'}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-[10px] uppercase">Total Fee</span>
                <span className="text-[#39ff14] font-bold">₹{selected.totalAmount}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-[10px] uppercase">Submitted</span>
                <span className="text-gray-300">{new Date(selected.createdAt).toLocaleString('en-IN')}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-[10px] uppercase">Status</span>
                <span className="text-amber-300 font-bold">{selected.status}</span>
              </div>
            </div>

            {/* Events & Team Roster */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-gray-400 block">
                Selected Events ({selected.events.length})
              </span>
              <div className="space-y-2">
                {selected.events.map((ev, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-[#141414] border border-white/5 text-xs">
                    <div className="flex justify-between font-medium text-white">
                      <span>{ev.itemTitle}</span>
                      <span className="font-mono text-[#39ff14]">₹{ev.feeAmount}</span>
                    </div>
                    {ev.teamName && (
                      <div className="mt-1.5 text-[11px] font-mono text-gray-400">
                        Team: <strong className="text-white">{ev.teamName}</strong>
                        {ev.teamMembers.length > 0 && (
                          <div className="mt-1 pl-2 border-l border-white/10 space-y-0.5">
                            {ev.teamMembers.map((m, mi) => (
                              <div key={mi}>
                                • {m.name} {m.phone ? `(${m.phone})` : ''} {m.email ? `— ${m.email}` : ''}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Secure Payment Screenshot */}
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-gray-400 block mb-2">
                Uploaded Payment Screenshot
              </span>
              {selected.hasScreenshot ? (
                <div className="rounded-2xl border border-white/10 bg-black p-2 flex justify-center">
                  <img
                    src={`/api/admin/screenshot?regId=${selected.id}`}
                    alt="Payment proof"
                    className="max-h-72 object-contain rounded-lg"
                  />
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-white/5 text-xs font-mono text-gray-500 text-center">
                  No screenshot attached.
                </div>
              )}
            </div>

            {/* Organizer Review Info & Audit History */}
            {selected.reviewedBy && (
              <div className="text-[11px] font-mono text-gray-400">
                Last reviewed by <strong className="text-white">{selected.reviewedBy}</strong> at{' '}
                {selected.reviewedAt ? new Date(selected.reviewedAt).toLocaleString('en-IN') : '-'}
              </div>
            )}

            {selected.auditLogs && selected.auditLogs.length > 0 && (
              <div className="space-y-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-gray-400 block">
                  Verification Audit Trail ({selected.auditLogs.length})
                </span>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {selected.auditLogs.map((log, li) => (
                    <div key={li} className="p-2.5 rounded-xl bg-[#141414] border border-white/5 text-[11px] font-mono flex flex-col gap-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#39ff14] font-semibold">{log.action}</span>
                        <span className="text-gray-500">{new Date(log.createdAt).toLocaleString('en-IN')}</span>
                      </div>
                      <span className="text-gray-400">By: {log.adminEmail}</span>
                      {log.reason && <span className="text-gray-300">Note: {log.reason}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reason Input */}
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-gray-400 mb-1.5">
                Reviewer Note / Rejection or Flag Reason
              </label>
              <input
                type="text"
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder="Required when rejecting or flagging for review"
                className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white text-xs font-mono focus:border-[#39ff14] outline-none"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <div>
                {selected.sheetsSynced ? (
                  <span className="text-[11px] font-mono text-[#39ff14]">✓ Synced to Google Sheets</span>
                ) : (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleAction(selected.id, 'SYNC_SHEET')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 text-[11px] font-mono cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry Sheet Sync</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => handleAction(selected.id, 'REJECTED')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-mono font-semibold cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reject</span>
              </button>

              <button
                type="button"
                disabled={actionBusy}
                onClick={() => handleAction(selected.id, 'FLAGGED')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/40 text-orange-300 text-xs font-mono font-semibold cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Mark for Review</span>
              </button>

              <Button
                type="button"
                loading={actionBusy}
                onClick={() => handleAction(selected.id, 'APPROVED')}
                variant="primary"
                size="sm"
                className="gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Approve Registration</span>
              </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
