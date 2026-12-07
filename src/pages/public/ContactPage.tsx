import { useState } from 'react';
import { Phone, MapPin, Mail, Send, CheckCircle2, AlertCircle, ArrowUpRight, Navigation, ShieldCheck } from 'lucide-react';
import { useConfigStore } from '../../store';
import Button from '../../components/ui/Button';
import InteractiveTiltCard from '../../components/ui/InteractiveTiltCard';

export default function ContactPage() {
  const { config } = useConfigStore();

  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      setError('Please complete all required fields.');
      return;
    }
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit inquiry.');
      }
      setSubmitted(true);
    } catch (err: any) {
      setError(err?.message || 'Unable to submit message at this time.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="pt-28 pb-24 page-container transition-colors duration-300">
      {/* Header */}
      <div className="mb-14 pb-6 border-b border-[var(--color-card-border)] max-w-4xl">
        <div className="flex items-center gap-2 mb-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-lime)]" />
          <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
            Host Campus & Convenor Liaison
          </span>
        </div>
        <h1 className="font-editorial text-4xl sm:text-6xl text-[var(--color-text-title)] tracking-tight">
          Venue Coordinates & Contact
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] font-light leading-relaxed mt-2">
          Explore the official interactive campus map for SIMATS Engineering and connect directly with the organizing convenors for collegiate delegations, logistics, and arrival protocol.
        </p>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          BALANCED TWO-COLUMN DESKTOP LAYOUT (Vertical Stack on Mobile)
          Left: Responsive Interactive Google Map
          Right: 7-Row Conclave Dossier
          ══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-stretch mb-14">
        {/* Left Column: Interactive SIMATS Engineering Live Google Map */}
        <div className="flex flex-col justify-between space-y-4">
          <div className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] shadow-sm overflow-hidden p-2 sm:p-3 flex-1 flex flex-col justify-between">
            <div className="relative w-full h-[360px] sm:h-[440px] rounded-2xl overflow-hidden border border-[var(--color-card-border)]/60 bg-[var(--color-badge-bg)]">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3755.555920600059!2d80.01389277499531!3d13.025962287293897!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a528bac1ae5a3bb%3A0xe16a7b4e839e6daf!2sSIMATS%20ENGINEERING!5e1!3m2!1sen!2sin!4v1795101667742!5m2!1sen!2sin"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen={true}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                title="SIMATS Engineering Official Google Maps Location"
                className="w-full h-full"
              />
            </div>

            {/* Map Action Strip with "Get Directions" */}
            <div className="pt-3 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono">
              <div className="flex items-center gap-2 text-[var(--color-text-muted)]">
                <MapPin className="w-4 h-4 text-[var(--color-accent-lime)] shrink-0" />
                <span className="truncate">Saveetha Nagar, Thandalam, Chennai 602105</span>
              </div>

              <a
                href="https://maps.google.com/?q=SIMATS+ENGINEERING"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-accent-lime)] text-[#060907] font-semibold hover:bg-[var(--color-accent-hover)] transition-all cursor-pointer shrink-0 shadow-sm"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Get Directions on Google Maps</span>
              </a>
            </div>
          </div>
        </div>

        {/* Right Column: Exact 7-Row Conclave Dossier Card */}
        <div className="flex flex-col justify-between">
          <InteractiveTiltCard className="p-7 sm:p-8 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] shadow-xl flex-1 flex flex-col justify-between space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-[var(--color-card-border)]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[var(--color-accent-lime)] animate-ping" />
                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[var(--color-text-title)] font-semibold">
                  Conclave Dossier
                </span>
              </div>
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-[var(--color-badge-bg)] text-[var(--color-accent-lime)] border border-[var(--color-card-border)]">
                Confirmed Details
              </span>
            </div>

            {/* 7 Rows in Order */}
            <div className="space-y-3.5 text-xs font-mono flex-1 justify-center flex flex-col">
              {/* 1. Institution */}
              <div className="flex justify-between items-baseline py-2 border-b border-[var(--color-card-border)]">
                <span className="text-[var(--color-text-dim)] uppercase tracking-wider">Institution</span>
                <span className="text-[var(--color-text-title)] text-right font-medium">SIMATS Engineering</span>
              </div>

              {/* 2. Department */}
              <div className="flex justify-between items-baseline py-2 border-b border-[var(--color-card-border)]">
                <span className="text-[var(--color-text-dim)] uppercase tracking-wider">Department</span>
                <span className="text-[var(--color-text-title)] text-right font-medium">Computational Biology</span>
              </div>

              {/* 3. Symposium Date */}
              <div className="flex justify-between items-baseline py-2 border-b border-[var(--color-card-border)]">
                <span className="text-[var(--color-text-dim)] uppercase tracking-wider">Symposium Date</span>
                <span className="text-[var(--color-text-title)] text-right font-medium">{config.dateDisplay}</span>
              </div>

              {/* 4. Technical Events */}
              <div className="flex justify-between items-baseline py-2 border-b border-[var(--color-card-border)]">
                <span className="text-[var(--color-text-dim)] uppercase tracking-wider">Symposium Events</span>
                <span className="text-[var(--color-text-title)] text-right font-medium">Technical &amp; Non-Technical</span>
              </div>

              {/* 5. Faculty Convenor */}
              <div className="flex justify-between items-baseline py-2 border-b border-[var(--color-card-border)]">
                <span className="text-[var(--color-text-dim)] uppercase tracking-wider">Faculty Convenor</span>
                <span className="text-[var(--color-text-title)] text-right font-medium">
                  {config.facultyConvenor.name}{' '}
                  <a href={`tel:${config.facultyConvenor.phone}`} className="text-[var(--color-accent-lime)] ml-1 hover:underline">
                    (+91 {config.facultyConvenor.phone})
                  </a>
                </span>
              </div>

              {/* 7. Student Convenor */}
              <div className="flex justify-between items-baseline py-2">
                <span className="text-[var(--color-text-dim)] uppercase tracking-wider">Student Convenor</span>
                <span className="text-[var(--color-text-title)] text-right font-medium">
                  {config.studentConvenor.name}{' '}
                  <a href={`tel:${config.studentConvenor.phone}`} className="text-[var(--color-accent-lime)] ml-1 hover:underline">
                    (+91 {config.studentConvenor.phone})
                  </a>
                </span>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-[var(--color-card-border)] flex items-center justify-between text-[11px] font-mono text-[var(--color-text-dim)]">
              <span>Organizing Secretariat</span>
              <span className="text-[var(--color-accent-lime)]">Official Source of Truth</span>
            </div>
          </InteractiveTiltCard>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          LOWER SECTION: CONVENOR DIRECT LINES & DISPATCH INQUIRY FORM
          ══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Column: Convenor Desks */}
        <div className="lg:col-span-6 space-y-6">
          <InteractiveTiltCard className="p-8 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] space-y-4">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--color-accent-lime)] font-semibold">
              Faculty Leadership Desk
            </span>
            <h3 className="font-editorial text-3xl text-[var(--color-text-title)]">
              {config.facultyConvenor.name}
            </h3>
            <p className="text-xs text-[var(--color-text-muted)] font-light">
              Faculty Convenor, Department of Computational Biology, SIMATS Engineering
            </p>

            <div className="pt-4 border-t border-[var(--color-card-border)] flex items-center justify-between">
              <span className="text-xs font-mono text-[var(--color-text-dim)]">Direct Telephone</span>
              <a
                href={`tel:${config.facultyConvenor.phone}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-badge-bg)] hover:bg-[var(--color-accent-lime)] hover:text-[#060907] text-[var(--color-accent-lime)] font-mono text-xs transition-colors border border-[var(--color-card-border)]"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>+91 {config.facultyConvenor.phone}</span>
              </a>
            </div>
          </InteractiveTiltCard>

          <InteractiveTiltCard className="p-8 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] space-y-4">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--color-accent-lime)] font-semibold">
              Student Convenor Operations
            </span>
            <h3 className="font-editorial text-3xl text-[var(--color-text-title)]">
              {config.studentConvenor.name}
            </h3>
            <p className="text-xs text-[var(--color-text-muted)] font-light">
              Student Organizing Lead, GENOVATE 2027 Secretariat
            </p>

            <div className="pt-4 border-t border-[var(--color-card-border)] flex items-center justify-between">
              <span className="text-xs font-mono text-[var(--color-text-dim)]">Direct Telephone</span>
              <a
                href={`tel:${config.studentConvenor.phone}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-badge-bg)] hover:bg-[var(--color-accent-lime)] hover:text-[#060907] text-[var(--color-accent-lime)] font-mono text-xs transition-colors border border-[var(--color-card-border)]"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>+91 {config.studentConvenor.phone}</span>
              </a>
            </div>
          </InteractiveTiltCard>
        </div>

        {/* Right Column: Dispatch Inquiry Form */}
        <div className="lg:col-span-6">
          <div className="p-8 sm:p-10 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] space-y-6">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--color-accent-lime)] font-semibold">
                Direct Dispatch
              </span>
              <h3 className="font-editorial text-3xl text-[var(--color-text-title)] mt-1">
                Send a Message to Convenors
              </h3>
              <p className="text-xs text-[var(--color-text-muted)] mt-1 font-light">
                For collegiate contingent bulk registrations, outstation accommodation queries, or sponsorship inquiries.
              </p>
            </div>

            {submitted ? (
              <div className="p-6 rounded-2xl bg-[var(--color-badge-bg)] border border-[var(--color-accent-lime)]/40 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[var(--color-accent-lime)] mx-auto" />
                <h4 className="font-editorial text-2xl text-[var(--color-text-title)]">Dispatch Received</h4>
                <p className="text-xs font-mono text-[var(--color-text-muted)] leading-relaxed">
                  Your inquiry has been routed to the GENOVATE 2027 secretariat. A convenor will respond shortly.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setForm({ name: '', email: '', subject: '', message: '' });
                  }}
                  className="mt-4 px-4 py-2 rounded-xl bg-[var(--color-badge-bg)] text-xs font-mono text-[var(--color-accent-lime)] cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs font-mono">
                {error && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label className="block text-[var(--color-text-dim)] uppercase tracking-wider mb-1.5">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Participant or Institution Lead"
                    className="w-full bg-[var(--color-canvas)] border border-[var(--color-card-border)] rounded-xl px-4 py-3 text-[var(--color-text-title)] placeholder-[var(--color-text-dim)] focus:border-[var(--color-accent-lime)] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[var(--color-text-dim)] uppercase tracking-wider mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="official.email@institution.edu"
                    className="w-full bg-[var(--color-canvas)] border border-[var(--color-card-border)] rounded-xl px-4 py-3 text-[var(--color-text-title)] placeholder-[var(--color-text-dim)] focus:border-[var(--color-accent-lime)] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[var(--color-text-dim)] uppercase tracking-wider mb-1.5">
                    Subject / Concern
                  </label>
                  <input
                    type="text"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="e.g. Bulk Contingent Registration"
                    className="w-full bg-[var(--color-canvas)] border border-[var(--color-card-border)] rounded-xl px-4 py-3 text-[var(--color-text-title)] placeholder-[var(--color-text-dim)] focus:border-[var(--color-accent-lime)] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[var(--color-text-dim)] uppercase tracking-wider mb-1.5">
                    Message *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Detail your inquiry or specific accommodation queries..."
                    className="w-full bg-[var(--color-canvas)] border border-[var(--color-card-border)] rounded-xl px-4 py-3 text-[var(--color-text-title)] placeholder-[var(--color-text-dim)] focus:border-[var(--color-accent-lime)] outline-none resize-none"
                  />
                </div>

                <Button type="submit" variant="primary" size="md" loading={sending} className="w-full gap-2 mt-2">
                  <Send className="w-3.5 h-3.5" />
                  <span>Transmit Inquiry to Convenors</span>
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
