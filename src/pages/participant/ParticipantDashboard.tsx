import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  ExternalLink,
  RefreshCw,
  Calendar,
  LogOut,
  Users,
  ArrowRight,
  Globe,
} from 'lucide-react';
import {
  fetchCurrentSession,
  logoutRequest,
  type AuthenticatedUser,
  type ExistingRegistrationSummary,
  type PublicEventRecord,
  type SessionResponse,
} from '../../lib/api';
import { formatEventScheduleLabel } from '../../lib/dateUtils';
import Button from '../../components/ui/Button';

function getStatusDisplay(status: ExistingRegistrationSummary['status']) {
  switch (status) {
    case 'APPROVED':
      return {
        label: 'Verified / Approved',
        description: 'Your payment and registration have been verified by the organizing desk.',
        badgeClass: 'bg-[#39ff14]/10 border-[#39ff14]/40 text-[#39ff14]',
        Icon: CheckCircle2,
      };
    case 'REJECTED':
      return {
        label: 'Payment Rejected',
        description: 'Your submitted payment or registration could not be approved. Review the organizer note below.',
        badgeClass: 'bg-rose-500/10 border-rose-500/40 text-rose-400',
        Icon: XCircle,
      };
    case 'FLAGGED':
      return {
        label: 'Requires Attention / Review',
        description: 'Your registration has been flagged for organizer review. Check the note below or contact the convenors.',
        badgeClass: 'bg-amber-500/10 border-amber-500/40 text-amber-300',
        Icon: AlertCircle,
      };
    default:
      return {
        label: 'Payment Verification Pending',
        description: 'Registration submitted. Your payment and details are awaiting organizer verification.',
        badgeClass: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
        Icon: Clock,
      };
  }
}

export default function ParticipantDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [registrations, setRegistrations] = useState<ExistingRegistrationSummary[]>([]);
  const [announcements, setAnnouncements] = useState<SessionResponse['announcements']>(null);
  const [liveEvents, setLiveEvents] = useState<PublicEventRecord[]>([]);
  const [databaseConnected, setDatabaseConnected] = useState<boolean>(true);
  const [databaseError, setDatabaseError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const sess = await fetchCurrentSession();
      if (!sess.authenticated || sess.user?.role !== 'participant') {
        navigate('/participant-login', { replace: true });
        return;
      }
      setUser(sess.user);
      setRegistrations(sess.registrations || (sess.existingRegistration ? [sess.existingRegistration] : []));
      setAnnouncements(sess.announcements || null);
      setLiveEvents(sess.events || []);
      setDatabaseConnected(sess.databaseConnected !== false);
      setDatabaseError(sess.databaseError || null);
    } catch {
      setDatabaseConnected(false);
      setDatabaseError('Unable to reach backend session endpoint.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadDashboard(false);
  }, [loadDashboard]);

  const handleLogout = async () => {
    await logoutRequest().catch(() => {});
    navigate('/participant-login', { replace: true });
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-xs font-mono text-gray-400">
        Loading your GENOVATE 2027 participant records...
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Header Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#0f0f0f] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.name} className="w-12 h-12 rounded-full border border-[#39ff14]/40" />
          ) : (
            <div className="w-12 h-12 rounded-full bg-[#39ff14]/15 border border-[#39ff14]/40 text-[#39ff14] flex items-center justify-center font-mono font-bold">
              {(user?.name || 'GP').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#39ff14] block">
              Verified Participant Account
            </span>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-white">
              {user?.name || 'Participant'}
            </h1>
            <p className="text-xs font-mono text-gray-400">{user?.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-gray-200 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#39ff14] ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Status'}</span>
          </button>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-gray-200"
          >
            <Globe className="w-3.5 h-3.5 text-[#39ff14]" />
            <span>Browse Website</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-mono text-rose-300 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </div>

      {/* Database Unavailable Notice (Honest Error — No Raw Diagnostics or Fake Records) */}
      {!databaseConnected && (
        <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono flex items-start gap-3">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold uppercase">Registration Details Temporarily Unavailable</p>
            <p className="text-gray-300 font-sans">
              Registration details are temporarily unavailable. Please try again.
            </p>
          </div>
        </div>
      )}

      {/* No Registration Found State */}
      {databaseConnected && registrations.length === 0 && (
        <div className="p-8 rounded-3xl bg-[#0f0f0f] border border-white/10 text-center space-y-4">
          <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
          <h2 className="font-heading text-2xl font-bold text-white">No Registration Found</h2>
          <p className="text-xs sm:text-sm text-gray-400 max-w-md mx-auto leading-relaxed">
            No GENOVATE 2027 registration record is linked to <span className="text-white font-mono">{user?.email}</span> yet.
            If you registered with a different email, sign in with that account, or complete a new registration below.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button as={Link} to="/register" variant="primary" size="md" className="gap-2">
              <span>Register for GENOVATE 2027</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button as={Link} to="/events" variant="dark" size="md">
              Browse Events
            </Button>
          </div>
        </div>
      )}

      {/* Registered Records from MySQL */}
      {registrations.map((reg) => {
        const statusInfo = getStatusDisplay(reg.status);
        const StatusIcon = statusInfo.Icon;

        return (
          <div
            key={reg.registrationRef}
            className="p-6 sm:p-8 rounded-3xl bg-[#0f0f0f] border border-white/10 space-y-6"
          >
            {/* Top Status & Reference Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-gray-400 block">
                  Registration Reference ID
                </span>
                <div className="text-2xl font-mono font-bold text-[#39ff14] mt-0.5">
                  {reg.registrationRef}
                </div>
                <p className="text-[11px] font-mono text-gray-500 mt-1">
                  Submitted {new Date(reg.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                </p>
              </div>

              <div className="flex flex-col md:items-end gap-1.5">
                <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-mono font-semibold ${statusInfo.badgeClass}`}>
                  <StatusIcon className="w-4 h-4" />
                  <span>{statusInfo.label}</span>
                </div>
                <p className="text-xs text-gray-400 md:text-right max-w-md">{statusInfo.description}</p>
              </div>
            </div>

            {/* Organizer Review Reason / Flag Note */}
            {reg.statusReason && (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs font-mono text-amber-200 space-y-1">
                <span className="uppercase tracking-wider font-semibold block text-amber-400">
                  Organizer Note
                </span>
                <p className="font-sans text-sm text-white">{reg.statusReason}</p>
              </div>
            )}

            {/* Participant & Payment Summary Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
              <div className="p-4 rounded-2xl bg-[#141414] border border-white/5">
                <span className="text-gray-500 block uppercase text-[10px]">Participant</span>
                <span className="text-white font-semibold mt-1 block">{reg.fullName}</span>
                <span className="text-gray-400 block mt-0.5">{reg.phone}</span>
              </div>

              <div className="p-4 rounded-2xl bg-[#141414] border border-white/5">
                <span className="text-gray-500 block uppercase text-[10px]">Affiliation</span>
                <span className="text-white font-semibold mt-1 block">{reg.collegeName}</span>
                <span className="text-gray-400 block mt-0.5 uppercase">
                  {reg.participantType === 'internal'
                    ? `SIMATS Internal${reg.internalRegNo ? ` • ${reg.internalRegNo}` : ''}`
                    : 'External Delegate'}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#141414] border border-white/5">
                <span className="text-gray-500 block uppercase text-[10px]">Total Registration Fee</span>
                <span className="text-[#39ff14] text-lg font-bold mt-1 block">₹{reg.totalAmount}</span>
                <span className="text-gray-400 block mt-0.5">
                  {reg.totalAmount === 0 ? 'SIMATS Waiver Applied' : 'External Tariff'}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#141414] border border-white/5">
                <span className="text-gray-500 block uppercase text-[10px]">Payment Verification</span>
                <span className="text-white font-semibold mt-1 block">{statusInfo.label}</span>
                <span className="text-gray-400 block mt-0.5">
                  {reg.utr ? `UTR: ${reg.utr}` : reg.totalAmount === 0 ? 'No UTR required' : 'UTR pending'}
                </span>
              </div>
            </div>

            {/* Attendance Pass QR & 5-Digit Code (Approved Registrations Only) */}
            {reg.status === 'APPROVED' && reg.attendanceCode && (
              <div className="p-6 rounded-2xl bg-[#141414] border border-[#39ff14]/30 flex flex-col sm:flex-row items-center gap-6">
                <div className="p-3 rounded-xl bg-white shrink-0">
                  <QRCodeSVG
                    value={reg.qrPayload || `GENOVATE27:${reg.registrationRef}:${reg.attendanceCode}`}
                    size={132}
                    level="H"
                    includeMargin={false}
                  />
                </div>
                <div className="space-y-2 text-center sm:text-left font-mono text-xs">
                  <span className="text-[10px] uppercase tracking-widest text-[#39ff14] block">
                    Official Attendance Pass
                  </span>
                  <div className="text-white font-heading text-xl font-bold">
                    5-Digit Check-In Code: <span className="font-mono tracking-[0.25em] text-[#39ff14]">{reg.attendanceCode}</span>
                  </div>
                  <p className="text-gray-400 font-sans text-xs leading-relaxed max-w-md">
                    Present this QR code (also emailed to <strong className="text-white">{reg.googleEmail}</strong>) or the 5-digit code at the symposium check-in desk along with your college ID card.
                  </p>
                </div>
              </div>
            )}

            {/* Registered Events & Team Members */}
            <div className="space-y-3">
              <h3 className="font-heading text-lg font-bold text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#39ff14]" />
                <span>Registered Events ({reg.events.length})</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reg.events.map((ev) => {
                  const catalogEv = liveEvents.find((le) => le.id === ev.item_id);
                  const scheduleLabel = catalogEv
                    ? formatEventScheduleLabel(catalogEv.eventDate, catalogEv.timing)
                    : null;

                  return (
                    <div
                      key={ev.item_id}
                      className="p-4 rounded-2xl bg-[#141414] border border-white/5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-mono">
                        <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-white/5 text-[#39ff14]">
                          {ev.item_type === 'non_technical' ? 'Non-Technical' : 'Technical'}
                        </span>
                        <span className="text-gray-300 font-semibold">₹{ev.fee_amount}</span>
                      </div>

                      <h4 className="font-heading text-base font-bold text-white">
                        {catalogEv?.title || ev.item_title}
                      </h4>

                      {scheduleLabel && (
                        <div className="text-[11px] font-mono text-gray-400 flex items-center gap-1.5">
                          <Clock className="w-3 h-3 text-[#39ff14] shrink-0" />
                          <span>{scheduleLabel}</span>
                        </div>
                      )}

                    {ev.team_name && (
                      <div className="pt-2 border-t border-white/5 text-xs font-mono space-y-1">
                        <div className="flex items-center gap-1.5 text-gray-300">
                          <Users className="w-3.5 h-3.5 text-[#39ff14]" />
                          <span>Team: <strong className="text-white">{ev.team_name}</strong></span>
                        </div>
                        {ev.teamMembers && ev.teamMembers.length > 0 && (
                          <ul className="pl-5 list-disc text-[11px] text-gray-400 space-y-0.5">
                            {ev.teamMembers.map((m, i) => (
                              <li key={i}>
                                {m.name}
                                {m.email ? ` (${m.email})` : ''}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}

      {/* Live Symposium Announcements & Event Updates */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#0f0f0f] border border-white/10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#39ff14] block">
              Live Updates &amp; Announcements
            </span>
            <h2 className="font-heading text-2xl font-bold text-white mt-0.5">
              Schedule, Event Changes &amp; Instructions
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/events"
              className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-white"
            >
              View All Events
            </Link>
            <Link
              to="/rules"
              className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-white"
            >
              Rules &amp; Guidelines
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
          <div className="p-4 rounded-2xl bg-[#141414] border border-white/5 space-y-1">
            <span className="text-gray-500 uppercase text-[10px]">Official Symposium Date</span>
            <div className="text-white text-sm font-semibold">
              {announcements?.dateDisplay || '01 – 02 February 2027'}
            </div>
            {announcements?.eventTime && (
              <div className="text-gray-400">Reporting Time: {announcements.eventTime}</div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-[#141414] border border-white/5 space-y-2">
            <span className="text-gray-500 uppercase text-[10px] block">Official Community Updates</span>
            {announcements?.whatsappGroupLink ? (
              <a
                href={announcements.whatsappGroupLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[#39ff14] hover:underline font-semibold"
              >
                <span>Join GENOVATE WhatsApp Updates Group</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              <p className="text-gray-400 font-sans">
                Check back here and on the public Schedule &amp; Events pages for latest announcements.
              </p>
            )}
          </div>
        </div>

        {liveEvents.length > 0 && (
          <div className="space-y-3">
            <span className="text-[11px] font-mono uppercase tracking-wider text-gray-400 block">
              Published Event Details &amp; Rules ({liveEvents.filter((e) => e.registrationEnabled).length} Active)
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
              {liveEvents.map((ev) => {
                const scheduleLabel = formatEventScheduleLabel(ev.eventDate, ev.timing);
                return (
                  <div
                    key={ev.id}
                    className="p-4 rounded-2xl bg-[#141414] border border-white/5 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="text-[#39ff14] uppercase">
                        #{String(ev.number).padStart(2, '0')} • {ev.classification === 'technical' ? 'Technical' : 'Non-Technical'}
                      </span>
                      <span className={ev.registrationEnabled ? 'text-gray-400' : 'text-amber-400'}>
                        {ev.registrationEnabled ? `₹${ev.feeAmount}` : 'Disabled'}
                      </span>
                    </div>
                    <div className="font-heading font-bold text-white text-sm">{ev.title}</div>
                    {scheduleLabel && (
                      <div className="text-[11px] font-mono text-gray-300 flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-[#39ff14] shrink-0" />
                        <span>{scheduleLabel}</span>
                      </div>
                    )}
                    {ev.shortDescription && (
                      <p className="text-gray-400 line-clamp-2">{ev.shortDescription}</p>
                    )}
                    {ev.rules.length > 0 && (
                      <p className="text-[11px] font-mono text-gray-500">
                        Latest rule: {ev.rules[0]}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
