import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ScanLine,
  Camera,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Clock,
  Search,
  KeyRound,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { useConfigStore, useRegistrationStore, useAttendanceStore, useAuthStore } from '../../store';
import Button from '../../components/ui/Button';

export default function CoordinatorAttendance() {
  const { user } = useAuthStore();
  const { events } = useConfigStore();
  const { participants } = useRegistrationStore();
  const { records, checkIn } = useAttendanceStore();

  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id || 'event-01');
  const [manualCode, setManualCode] = useState('');
  const [scannerActive, setScannerActive] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);

  // Result Feedback State
  const [result, setResult] = useState<{
    type: 'success' | 'error';
    title: string;
    message: string;
    participant?: any;
  } | null>(null);

  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const currentEvent = events.find((e) => e.id === selectedEventId) || events[0];

  // Process a token or code to record attendance
  const processCheckIn = (tokenOrCode: string, method: 'qr' | 'manual') => {
    // 1. Look up participant by qrToken, attendanceCode, or registrationId
    const participant = participants.find(
      (p) =>
        p.qrToken === tokenOrCode ||
        p.attendanceCode === tokenOrCode ||
        p.registrationId === tokenOrCode ||
        tokenOrCode.includes(p.registrationId)
    );

    if (!participant) {
      setResult({
        type: 'error',
        title: 'Participant Not Found',
        message: 'No participant record matches this QR token or 5-digit code.',
      });
      return;
    }

    // 2. Validate Registration Approval (Payment check for external)
    if (participant.registrationStatus !== 'approved') {
      setResult({
        type: 'error',
        title: 'Pass Not Approved',
        message: `Participant registration is pending approval (${participant.paymentStatus}). Check-in denied.`,
        participant,
      });
      return;
    }

    // 3. Verify event enrollment
    if (!participant.registeredEvents.includes(currentEvent.id)) {
      setResult({
        type: 'error',
        title: 'Not Enrolled in this Event',
        message: `${participant.name} is not enrolled in ${currentEvent.title}.`,
        participant,
      });
      return;
    }

    // 4. Record Check-In with duplicate prevention
    const res = checkIn({
      participantId: participant.id,
      participantName: participant.name,
      registrationId: participant.registrationId,
      eventId: currentEvent.id,
      eventTitle: currentEvent.title,
      attendanceCode: participant.attendanceCode || '-----',
      checkedInBy: user?.name || 'Coordinator Desk',
      method,
    });

    if (!res.success) {
      setResult({
        type: 'error',
        title: 'Duplicate Check-In Detected',
        message: res.error || 'Participant has already been checked into this event.',
        participant,
      });
      return;
    }

    // 5. Success
    setResult({
      type: 'success',
      title: 'Check-In Verified',
      message: `${participant.name} successfully verified for ${currentEvent.title}.`,
      participant,
    });
  };

  // Start Camera QR Scanner
  const startScanner = async () => {
    setScannerError(null);
    setResult(null);

    try {
      if (!html5QrCodeRef.current) {
        html5QrCodeRef.current = new Html5Qrcode('qr-reader');
      }

      await html5QrCodeRef.current.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => {
          processCheckIn(decodedText, 'qr');
          stopScanner();
        },
        (errorMessage) => {
          // Ignore transient scan frame failures
        }
      );
      setScannerActive(true);
    } catch (err: any) {
      setScannerError(
        err?.message || 'Unable to access camera. Please verify permissions or use the 5-digit manual fallback code.'
      );
      setScannerActive(false);
    }
  };

  // Stop Camera QR Scanner
  const stopScanner = async () => {
    if (html5QrCodeRef.current && scannerActive) {
      try {
        await html5QrCodeRef.current.stop();
        html5QrCodeRef.current.clear();
      } catch (e) {
        console.error(e);
      }
    }
    setScannerActive(false);
  };

  useEffect(() => {
    return () => {
      if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
        html5QrCodeRef.current.stop().catch(console.error);
      }
    };
  }, []);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    processCheckIn(manualCode.trim(), 'manual');
    setManualCode('');
  };

  const eventCheckIns = records.filter((r) => r.eventId === currentEvent.id);

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div>
        <h1 className="font-heading text-3xl font-bold text-white">Live Attendance Scanner Terminal</h1>
        <p className="text-xs text-gray-400 mt-1">
          Scan participant pass QR codes or enter 5-digit manual fallback codes at the event check-in desk
        </p>
      </div>

      {/* Event Station Selector */}
      <div className="p-4 rounded-2xl bg-[#0f0f0f] border border-white/5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-gray-400 uppercase">Current Station:</span>
          <select
            value={selectedEventId}
            onChange={(e) => {
              setSelectedEventId(e.target.value);
              setResult(null);
            }}
            className="bg-[#141414] border border-white/10 text-white font-heading font-bold text-sm px-3 py-1.5 rounded-xl focus:border-cyan-400"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                Slot #{ev.number}: {ev.title} ({ev.category})
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs font-mono text-gray-400">
          Station Check-Ins: <span className="text-cyan-400 font-bold">{eventCheckIns.length}</span>
        </div>
      </div>

      {/* Result Alert Banner */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`p-6 rounded-3xl border flex items-start gap-4 ${
              result.type === 'success'
                ? 'bg-[#39ff14]/10 border-[#39ff14] text-white shadow-[0_0_30px_rgba(57,255,20,0.15)]'
                : 'bg-rose-500/10 border-rose-500 text-rose-300 shadow-[0_0_30px_rgba(244,63,94,0.15)]'
            }`}
          >
            {result.type === 'success' ? (
              <CheckCircle2 className="w-8 h-8 text-[#39ff14] shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-8 h-8 text-rose-400 shrink-0 mt-0.5" />
            )}

            <div className="flex-1">
              <h3 className="font-heading text-xl font-bold text-white">{result.title}</h3>
              <p className="text-xs mt-1 text-gray-300">{result.message}</p>

              {result.participant && (
                <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap gap-4 text-xs font-mono text-gray-400">
                  <span>ID: <strong className="text-white">{result.participant.registrationId}</strong></span>
                  <span>Name: <strong className="text-white">{result.participant.name}</strong></span>
                  <span>College: <strong className="text-white">{result.participant.college}</strong></span>
                </div>
              )}
            </div>

            <button
              onClick={() => setResult(null)}
              className="text-xs font-mono text-gray-400 hover:text-white px-2 py-1 rounded bg-white/5"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Terminal Split: Camera QR & Manual Code */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Camera QR Scanner Box */}
        <div className="p-6 rounded-3xl bg-[#0f0f0f] border border-white/10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono uppercase tracking-wider text-cyan-400 font-semibold flex items-center gap-1.5">
                <Camera className="w-4 h-4" /> Optical Scanner
              </span>
              <span className="text-[10px] font-mono text-gray-500">HTML5 QR</span>
            </div>

            {/* Video Viewport Container */}
            <div className="relative aspect-square rounded-2xl bg-black border border-white/10 overflow-hidden flex flex-col items-center justify-center mb-4">
              <div id="qr-reader" className="w-full h-full" />

              {!scannerActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-black/80">
                  <ScanLine className="w-12 h-12 text-cyan-400/50 mb-3" />
                  <p className="text-xs text-gray-400 max-w-xs">
                    Optical camera scanner ready for mobile passes and badge tokens.
                  </p>
                </div>
              )}
            </div>

            {scannerError && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs mb-4">
                {scannerError}
              </div>
            )}
          </div>

          <div>
            {!scannerActive ? (
              <Button onClick={startScanner} variant="primary" className="w-full justify-center gap-2">
                <Camera className="w-4 h-4" /> Start Camera Scan
              </Button>
            ) : (
              <Button onClick={stopScanner} variant="dark" className="w-full justify-center gap-2">
                Stop Camera
              </Button>
            )}
          </div>
        </div>

        {/* 5-Digit Manual Fallback Box */}
        <div className="p-6 rounded-3xl bg-[#0f0f0f] border border-white/10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono uppercase tracking-wider text-[#39ff14] font-semibold flex items-center gap-1.5">
                <KeyRound className="w-4 h-4" /> Manual Fallback
              </span>
              <span className="text-[10px] font-mono text-gray-500">5-Digit Entry</span>
            </div>

            <p className="text-xs text-gray-400 mb-6 leading-relaxed">
              If participant camera display is dim, broken, or unreadable, enter their 5-digit verification code or registration ID (e.g. 50281 or GNV27-1049):
            </p>

            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5">
                  Attendance Code or Reg ID
                </label>
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                  placeholder="e.g. 84029 or GNV27-1029"
                  className="w-full px-4 py-3 rounded-xl bg-[#141414] border border-white/10 text-white placeholder-gray-600 text-base font-mono tracking-widest focus:border-[#39ff14]/50 transition-colors text-center font-bold"
                  required
                />
              </div>

              <Button type="submit" variant="primary" className="w-full justify-center">
                Verify & Mark Attendance
              </Button>
            </form>
          </div>

          <div className="mt-6 pt-4 border-t border-white/5 text-[11px] font-mono text-gray-500">
            • Server-side duplicate prevention enabled
            <br />• Timestamp logged immediately upon validation
          </div>
        </div>
      </div>

      {/* Live Check-In Stream Table */}
      <div className="p-6 rounded-3xl bg-[#0f0f0f] border border-white/5 space-y-4">
        <h3 className="font-heading text-lg font-bold text-white flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#39ff14]" /> Recent Check-Ins for {currentEvent.title}
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-gray-400 font-mono uppercase text-[10px]">
                <th className="pb-2">Reg ID</th>
                <th className="pb-2">Participant</th>
                <th className="pb-2">Method</th>
                <th className="pb-2">Time</th>
                <th className="pb-2">Verified By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {eventCheckIns.slice(-8).reverse().map((rec) => (
                <tr key={rec.id} className="text-gray-300">
                  <td className="py-2.5 font-mono text-white font-bold">{rec.registrationId}</td>
                  <td className="py-2.5 font-medium">{rec.participantName}</td>
                  <td className="py-2.5">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-white/5 text-[#39ff14]">
                      {rec.method}
                    </span>
                  </td>
                  <td className="py-2.5 font-mono text-gray-400">
                    {new Date(rec.checkedInAt).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </td>
                  <td className="py-2.5 text-gray-400">{rec.checkedInBy}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {eventCheckIns.length === 0 && (
            <div className="text-center py-6 text-gray-500 text-xs">
              No check-ins recorded yet for this station.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
