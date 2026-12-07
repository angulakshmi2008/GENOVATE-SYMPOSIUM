import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CreditCard,
  UploadCloud,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  QrCode,
  Info,
  ShieldCheck,
  FileCheck
} from 'lucide-react';
import { useAuthStore, useRegistrationStore, useConfigStore } from '../../store';
import Button from '../../components/ui/Button';

export default function ParticipantPayment() {
  const { user } = useAuthStore();
  const { participants, updateParticipant } = useRegistrationStore();
  const { config } = useConfigStore();

  const participant = participants.find((p) => p.userId === user?.id) || participants[0];

  const [transactionId, setTransactionId] = useState('');
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!participant) {
    return <div className="p-8 text-center text-gray-400">Participant record not found.</div>;
  }

  const isInternal = participant.type === 'internal';

  // Handle file upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrorMsg('File size exceeds 5MB limit.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setProofPreview(reader.result as string);
        setErrorMsg(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionId.trim()) {
      setErrorMsg('Please enter a valid Bank / UPI Transaction Reference ID.');
      return;
    }
    if (!proofPreview && !participant.paymentProofUrl) {
      setErrorMsg('Please upload a screenshot or receipt of the completed transaction.');
      return;
    }

    setSubmitting(true);
    setTimeout(() => {
      updateParticipant(participant.id, {
        transactionId: transactionId.trim(),
        paymentProofUrl: proofPreview || participant.paymentProofUrl,
        paymentStatus: 'submitted',
        paymentRejectionReason: null,
      });
      setSubmitting(false);
      setSuccessMsg('Payment proof successfully submitted for admin verification.');
    }, 600);
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div>
        <h1 className="font-heading text-3xl font-bold text-white">Payment Verification Desk</h1>
        <p className="text-xs text-gray-400 mt-1">
          Symposium fee settlement and transaction audit for external collegiate delegates
        </p>
      </div>

      {/* Internal Exemption Banner */}
      {isInternal ? (
        <div className="p-8 rounded-3xl bg-[#0f0f0f] border border-[#39ff14]/30 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#39ff14]/10 border border-[#39ff14]/20 flex items-center justify-center text-[#39ff14] mx-auto mb-4">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h3 className="font-heading text-2xl font-bold text-white mb-2">SIMATS Student Exemption Active</h3>
          <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
            As an internal student of Saveetha Institute of Medical and Technical Sciences, registration fees are waived. Your attendance QR code and 5-digit verification pass are already active.
          </p>
          <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#39ff14]/10 border border-[#39ff14]/20 text-[#39ff14] text-xs font-mono">
            <CheckCircle2 className="w-4 h-4" /> Fee Status: Not Required
          </div>
        </div>
      ) : (
        /* External Student Payment Flow */
        <div className="space-y-6">
          {/* Status Indicator */}
          <div className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  participant.paymentStatus === 'approved'
                    ? 'bg-[#39ff14]/10 text-[#39ff14] border border-[#39ff14]/30'
                    : participant.paymentStatus === 'submitted'
                    ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                    : participant.paymentStatus === 'rejected'
                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                }`}
              >
                {participant.paymentStatus === 'approved' ? (
                  <CheckCircle2 className="w-6 h-6" />
                ) : participant.paymentStatus === 'submitted' ? (
                  <Clock className="w-6 h-6" />
                ) : participant.paymentStatus === 'rejected' ? (
                  <XCircle className="w-6 h-6" />
                ) : (
                  <CreditCard className="w-6 h-6" />
                )}
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-gray-500">
                  Current Payment State
                </span>
                <h3 className="font-heading text-xl font-bold text-white uppercase">
                  {participant.paymentStatus.replace('_', ' ')}
                </h3>
              </div>
            </div>

            <div className="text-right">
              <span className="text-xs font-mono text-gray-400 block">Registration Fee</span>
              <span className="text-lg font-mono font-bold text-white">
                {config.registrationFee || 'To Be Announced'}
              </span>
            </div>
          </div>

          {/* Rejection notice if rejected */}
          {participant.paymentStatus === 'rejected' && (
            <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
              <div className="flex items-center gap-2 font-semibold text-sm mb-1">
                <AlertCircle className="w-4 h-4" /> Verification Declined by Admin
              </div>
              <p className="text-xs text-rose-300">
                Reason: {participant.paymentRejectionReason || 'Uploaded screenshot was blurry or transaction ID was invalid.'}
              </p>
              <p className="text-xs text-gray-400 mt-2">
                Please review the college payment instructions below and re-submit a valid screenshot.
              </p>
            </div>
          )}

          {successMsg && (
            <div className="p-4 rounded-xl bg-[#39ff14]/10 border border-[#39ff14]/30 text-[#39ff14] text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {successMsg}
            </div>
          )}

          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4" /> {errorMsg}
            </div>
          )}

          {/* Payment Instructions & Official College QR */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 space-y-4">
              <h3 className="font-heading text-lg font-bold text-white flex items-center gap-2">
                <Info className="w-4 h-4 text-[#39ff14]" /> Official Payment Instructions
              </h3>
              <p className="text-xs text-gray-300 leading-relaxed">
                {config.paymentInstructions}
              </p>
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2 text-xs font-mono text-gray-400">
                <div>• Pay to SIMATS Official Account / UPI QR</div>
                <div>• Capture the complete transaction receipt / screenshot</div>
                <div>• Ensure the UPI Ref / UTR / Transaction ID is clearly legible</div>
                <div>• Admin approval takes 12-24 hours prior to event</div>
              </div>
            </div>

            {/* College QR Box */}
            <div className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 flex flex-col items-center justify-center text-center">
              <span className="text-xs font-mono text-gray-400 uppercase tracking-wider mb-3">
                Official College Payment QR
              </span>
              {config.paymentQrImageUrl ? (
                <img
                  src={config.paymentQrImageUrl}
                  alt="College Payment QR"
                  className="w-48 h-48 rounded-xl border border-white/10 p-2 bg-white"
                />
              ) : (
                <div className="w-48 h-48 rounded-xl bg-white/5 border border-dashed border-white/10 flex flex-col items-center justify-center p-4">
                  <QrCode className="w-10 h-10 text-gray-600 mb-2" />
                  <span className="text-[11px] text-gray-400 font-mono">
                    Official College QR will be uploaded by admin
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Submission Form (Shown if pending, rejected, or re-uploading) */}
          {participant.paymentStatus !== 'approved' && (
            <form onSubmit={handlePaymentSubmit} className="p-8 rounded-3xl bg-[#0f0f0f] border border-white/5 space-y-6">
              <h3 className="font-heading text-xl font-bold text-white">
                Submit Payment Reference & Proof
              </h3>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5">
                  Bank / UPI Transaction ID (UTR Ref)
                </label>
                <input
                  type="text"
                  value={transactionId || participant.transactionId || ''}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="e.g. 402819283749"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white placeholder-gray-600 text-sm focus:border-[#39ff14]/50 transition-colors font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5">
                  Upload Payment Screenshot / Receipt (PNG/JPG)
                </label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-white/10 border-dashed rounded-2xl hover:border-[#39ff14]/50 transition-colors">
                  <div className="space-y-2 text-center">
                    <UploadCloud className="mx-auto h-10 w-10 text-gray-400" />
                    <div className="flex text-xs text-gray-400">
                      <label className="relative cursor-pointer rounded-md font-mono text-[#39ff14] hover:underline">
                        <span>Upload a file</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="sr-only"
                        />
                      </label>
                      <p className="pl-1">or drag and drop</p>
                    </div>
                    <p className="text-[10px] text-gray-500 font-mono">PNG, JPG, JPEG up to 5MB</p>
                  </div>
                </div>

                {(proofPreview || participant.paymentProofUrl) && (
                  <div className="mt-4 p-3 rounded-xl bg-[#141414] border border-white/5 flex items-center justify-between">
                    <span className="text-xs text-gray-300 font-mono truncate">Screenshot Attached</span>
                    <img
                      src={proofPreview || participant.paymentProofUrl || ''}
                      alt="Proof preview"
                      className="w-12 h-12 object-cover rounded-lg border border-white/10"
                    />
                  </div>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full justify-center"
                loading={submitting}
              >
                Submit Payment for Audit
              </Button>
            </form>
          )}

          {participant.paymentStatus === 'approved' && (
            <div className="p-8 rounded-3xl bg-[#0f0f0f] border border-[#39ff14]/40 text-center">
              <CheckCircle2 className="w-12 h-12 text-[#39ff14] mx-auto mb-3" />
              <h3 className="font-heading text-2xl font-bold text-white mb-2">Payment Verified</h3>
              <p className="text-xs text-gray-400 max-w-md mx-auto">
                Transaction ID <span className="font-mono text-white">{participant.transactionId}</span> has been confirmed by the accounts desk. Your official attendance QR pass and 5-digit code are active.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
