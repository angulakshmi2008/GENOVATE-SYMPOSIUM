import { useState, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  QrCode,
  Download,
  Maximize2,
  Minimize2,
  Lock,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  Smartphone
} from 'lucide-react';
import { useAuthStore, useRegistrationStore } from '../../store';
import Button from '../../components/ui/Button';

export default function ParticipantQR() {
  const { user } = useAuthStore();
  const { participants } = useRegistrationStore();
  const participant = participants.find((p) => p.userId === user?.id) || participants[0];

  const [fullscreen, setFullscreen] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);

  if (!participant) {
    return <div className="p-8 text-center text-gray-400">Participant profile not found.</div>;
  }

  const isEligible = participant.registrationStatus === 'approved';

  const downloadQR = () => {
    const svg = document.getElementById('participant-qr-svg');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = 400;
      canvas.height = 400;
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 400, 400);
        ctx.drawImage(img, 20, 20, 360, 360);
        const pngFile = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.download = `GENOVATE27-PASS-${participant.registrationId}.png`;
        downloadLink.href = pngFile;
        downloadLink.click();
      }
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <div>
        <h1 className="font-heading text-3xl font-bold text-white">Attendance Pass & QR Code</h1>
        <p className="text-xs text-gray-400 mt-1">
          Present this secure digital pass or 5-digit fallback code to the event coordinator at check-in desks
        </p>
      </div>

      {!isEligible ? (
        /* Locked State */
        <div className="p-10 rounded-3xl bg-[#0f0f0f] border border-amber-500/30 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mx-auto">
            <Lock className="w-8 h-8" />
          </div>
          <h3 className="font-heading text-2xl font-bold text-white">Attendance Pass Locked</h3>
          <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
            Your attendance pass and unique 5-digit security code will be generated once payment verification is approved by the administrative accounts desk.
          </p>
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 inline-block text-xs font-mono text-gray-400">
            Current Status: <span className="text-amber-400 uppercase font-bold">{participant.paymentStatus}</span>
          </div>
        </div>
      ) : (
        /* Active QR Pass Card */
        <div className="space-y-6">
          <div
            ref={qrRef}
            className="p-8 sm:p-10 rounded-3xl bg-gradient-to-b from-[#141414] to-[#0c0c0c] border border-[#39ff14]/30 shadow-[0_0_50px_rgba(57,255,20,0.1)] relative overflow-hidden flex flex-col items-center text-center"
          >
            {/* Top Pass Strip */}
            <div className="w-full flex items-center justify-between pb-6 mb-6 border-b border-white/10">
              <div className="flex items-center gap-3">
                <img src="/logo.jpg" alt="Logo" className="w-8 h-8 rounded-full border border-[#39ff14]" />
                <div className="text-left">
                  <div className="font-display font-bold text-white text-sm tracking-wider">GENOVATE 2027</div>
                  <div className="text-[10px] font-mono text-[#39ff14] uppercase">SIMATS Engineering</div>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] font-mono text-gray-400 uppercase block">Reg ID</span>
                <span className="text-xs font-mono font-bold text-white">{participant.registrationId}</span>
              </div>
            </div>

            {/* QR Code Graphic Frame */}
            <div className="p-5 rounded-2xl bg-white shadow-2xl mb-6 relative group">
              <QRCodeSVG
                id="participant-qr-svg"
                value={participant.qrToken || `GENOVATE27:${participant.registrationId}`}
                size={220}
                level="H"
                includeMargin={false}
              />
            </div>

            {/* Participant Name & Category */}
            <h2 className="font-heading text-2xl font-bold text-white mb-1">{participant.name}</h2>
            <p className="text-xs text-gray-400 mb-6">
              {participant.college} • {participant.department}
            </p>

            {/* 5-Digit Fallback Code Block */}
            <div className="w-full max-w-xs p-4 rounded-2xl bg-black/60 border border-white/10 mb-6">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#39ff14] block mb-1">
                5-Digit Manual Fallback Code
              </span>
              <div className="font-mono text-3xl font-extrabold text-white tracking-[0.35em]">
                {participant.attendanceCode}
              </div>
              <span className="text-[9px] text-gray-500 font-mono mt-1 block">
                Use if camera scanning is obstructed
              </span>
            </div>

            {/* Actions: Download & Fullscreen */}
            <div className="flex flex-wrap gap-3 justify-center">
              <Button onClick={downloadQR} variant="primary" size="sm" className="gap-2">
                <Download className="w-4 h-4" /> Download Pass (PNG)
              </Button>
              <Button onClick={() => setFullscreen(true)} variant="dark" size="sm" className="gap-2">
                <Maximize2 className="w-4 h-4" /> Fullscreen Mode
              </Button>
            </div>
          </div>

          {/* Instructions */}
          <div className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 flex items-start gap-4 text-xs text-gray-400">
            <Smartphone className="w-6 h-6 text-[#39ff14] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Keep this screen bright when presenting to the event desk. Event coordinators use mobile scanner cameras to record instantaneous attendance. If lighting is dim, provide your 5-digit fallback code.
            </p>
          </div>
        </div>
      )}

      {/* Fullscreen Modal View */}
      <AnimatePresence>
        {fullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center p-6 text-center"
          >
            <button
              onClick={() => setFullscreen(false)}
              className="absolute top-6 right-6 p-3 rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <Minimize2 className="w-6 h-6" />
            </button>

            <span className="text-xs font-mono uppercase tracking-widest text-[#39ff14] mb-4">
              GENOVATE 2027 ATTENDANCE CHECK-IN
            </span>

            <div className="p-6 bg-white rounded-3xl shadow-2xl mb-6">
              <QRCodeSVG
                value={participant.qrToken || `GENOVATE27:${participant.registrationId}`}
                size={280}
                level="H"
              />
            </div>

            <div className="font-heading text-3xl font-bold text-white mb-2">{participant.name}</div>
            <div className="font-mono text-4xl font-extrabold text-[#39ff14] tracking-widest mb-2">
              {participant.attendanceCode}
            </div>
            <div className="text-xs font-mono text-gray-500">ID: {participant.registrationId}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
