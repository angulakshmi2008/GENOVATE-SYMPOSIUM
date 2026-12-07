import { useRef } from 'react';
import { motion } from 'framer-motion';
import { Printer, Download, FileText, AlertCircle, CheckCircle2, Shield } from 'lucide-react';
import { useAuthStore, useRegistrationStore, useConfigStore } from '../../store';
import Button from '../../components/ui/Button';

export default function ParticipantODLetter() {
  const { user } = useAuthStore();
  const { participants } = useRegistrationStore();
  const { config } = useConfigStore();
  const printRef = useRef<HTMLDivElement>(null);

  const participant = participants.find((p) => p.userId === user?.id) || participants[0];

  if (!participant) {
    return <div className="p-8 text-center text-gray-400">Participant record not found.</div>;
  }

  const isApproved = participant.registrationStatus === 'approved';
  const isInternal = participant.type === 'internal';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-white">On-Duty (OD) Attendance Letter</h1>
          <p className="text-xs text-gray-400 mt-1">
            Official requisition letter for external collegiate faculty approval and academic exemption
          </p>
        </div>

        {isApproved && (
          <Button onClick={handlePrint} variant="primary" size="sm" className="gap-2">
            <Printer className="w-4 h-4" /> Print / Save as PDF
          </Button>
        )}
      </div>

      {!isApproved ? (
        <div className="p-8 rounded-3xl bg-[#0f0f0f] border border-amber-500/30 text-center">
          <AlertCircle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
          <h3 className="font-heading text-xl font-bold text-white mb-2">OD Letter Generation Unavailable</h3>
          <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
            Official OD letters are issued following administrative registration approval and fee settlement verification.
          </p>
        </div>
      ) : (
        /* Printable Letter Document */
        <div className="space-y-6">
          <div
            id="printable-od-letter"
            className="p-8 sm:p-12 rounded-3xl bg-white text-black shadow-2xl space-y-8 font-serif leading-relaxed relative print:p-0 print:shadow-none print:m-0"
          >
            {/* Header / Letterhead */}
            <div className="flex items-start justify-between border-b-2 border-black/80 pb-6">
              <div className="flex items-center gap-4">
                <img src="/logo.jpg" alt="Logo" className="w-16 h-16 rounded-full border border-black" />
                <div>
                  <h2 className="text-xl font-bold tracking-tight uppercase font-sans">
                    SAVEETHA INSTITUTE OF MEDICAL AND TECHNICAL SCIENCES
                  </h2>
                  <p className="text-xs uppercase tracking-wider text-gray-700 font-sans font-semibold">
                    SIMATS ENGINEERING • DEPARTMENT OF COMPUTATIONAL BIOLOGY
                  </p>
                  <p className="text-[11px] text-gray-600 font-sans">
                    National Level Technical Symposium — GENOVATE 2027
                  </p>
                </div>
              </div>
            </div>

            {/* Reference & Date */}
            <div className="flex justify-between text-xs font-sans text-gray-700">
              <div>
                <span className="font-bold">Ref No:</span> SIMATS/CB/GENOVATE27/{participant.registrationId}
              </div>
              <div>
                <span className="font-bold">Date of Issuance:</span> {new Date().toLocaleDateString('en-IN')}
              </div>
            </div>

            {/* To Address */}
            <div className="text-sm font-sans space-y-1">
              <p className="font-bold">TO WHOMSOEVER IT MAY CONCERN</p>
              <p className="text-gray-700">The Principal / Head of Department,</p>
              <p className="font-semibold">{participant.college || 'Parent Institution'}</p>
            </div>

            {/* Subject */}
            <div className="text-sm font-sans font-bold py-1 border-y border-gray-300">
              SUBJECT: Requisition for On-Duty (OD) Attendance Sanction for GENOVATE 2027
            </div>

            {/* Letter Body */}
            <div className="text-sm text-justify space-y-4 leading-relaxed font-sans text-gray-900">
              <p>Respected Sir / Madam,</p>
              <p>
                This is to officially certify that <span className="font-bold">{participant.name}</span> (Participant ID: <span className="font-mono font-bold">{participant.registrationId}</span>), a bona fide student of your esteemed institution enrolled in <span className="font-semibold">{participant.department} ({participant.year})</span>, has successfully registered and qualified to participate in the National Level Technical Symposium <span className="font-bold">GENOVATE 2027</span>.
              </p>
              <p>
                The symposium is organized by the <span className="font-semibold">Department of Computational Biology, SIMATS Engineering</span>, scheduled to be held in the <span className="font-semibold">{config.dateDisplay}</span> at the SIMATS Engineering campus.
              </p>
              <p>
                In order to facilitate active academic engagement and inter-collegiate technical competition, we kindly request your good offices to grant <span className="font-semibold">On-Duty (OD) attendance</span> to the above student for their travel and participation period.
              </p>
              <p>
                Their verified attendance records and check-in logs will be available via the central coordinator portal upon conclusion of the events.
              </p>
            </div>

            {/* Convenor Signatures & Contact */}
            <div className="pt-10 flex justify-between items-end text-xs font-sans border-t border-gray-200">
              <div>
                <div className="h-10 text-gray-400 italic text-[11px] mb-2 flex items-center">
                  [Official Convenor Desk]
                </div>
                <p className="font-bold">{config.facultyConvenor.name}</p>
                <p className="text-gray-600">Faculty Convenor</p>
                <p className="text-gray-500 font-mono">Ph: {config.facultyConvenor.phone}</p>
              </div>

              <div className="text-right">
                <div className="h-10 text-gray-400 italic text-[11px] mb-2 flex items-center justify-end">
                  [Student Organizing Council]
                </div>
                <p className="font-bold">{config.studentConvenor.name}</p>
                <p className="text-gray-600">Student Convenor</p>
                <p className="text-gray-500 font-mono">Ph: {config.studentConvenor.phone}</p>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/5 text-xs text-gray-400 flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#39ff14] shrink-0" />
            <span>
              This digital OD requisition contains valid verification codes linked to the SIMATS central attendance roster.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
