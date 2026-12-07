import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calendar,
  MapPin,
  ArrowUpRight,
  ChevronRight,
  ShieldCheck,
  Award,
  Sparkles,
  Phone,
  Navigation,
} from 'lucide-react';
import { useConfigStore } from '../../store';
import { useEventSelectionStore } from '../../store/eventSelectionStore';
import { formatDisplayTime } from '../../lib/dateUtils';
import Button from '../../components/ui/Button';
import EventsGridSection from '../../components/public/EventsGridSection';
import RegistrationFeesSection from '../../components/public/RegistrationFeesSection';
import RulesSection from '../../components/public/RulesSection';
import FaqSection from '../../components/public/FaqSection';
import TeamSection from '../../components/public/TeamSection';
import HeroMolecularVisual from '../../components/public/HeroMolecularVisual';
import InteractiveTiltCard from '../../components/ui/InteractiveTiltCard';

// Minimalist IST Countdown Component
function EditorialCountdown() {
  const { config } = useConfigStore();
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isActive: false,
  });

  useEffect(() => {
    const targetIso =
      config.exactDate ||
      (config.eventDate
        ? `${config.eventDate}T${config.eventTime || '00:00'}:00+05:30`
        : null);

    if (!targetIso) {
      setTimeLeft((prev) => ({ ...prev, isActive: false }));
      return;
    }

    const target = new Date(targetIso).getTime();
    const updateClock = () => {
      const now = new Date().getTime();
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isActive: true });
        return false;
      } else {
        setTimeLeft({
          days: Math.floor(diff / (1000 * 60 * 60 * 24)),
          hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((diff % (1000 * 60)) / 1000),
          isActive: true,
        });
        return true;
      }
    };

    const shouldTick = updateClock();
    if (!shouldTick) return;
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, [config.exactDate, config.eventDate, config.eventTime]);

  return (
    <div className="p-6 sm:p-8 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--color-card-border)]">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[var(--color-accent-lime)] font-semibold">
            Symposium Countdown • IST
          </span>
          <h3 className="font-editorial text-2xl sm:text-3xl text-[var(--color-text-title)] mt-0.5">
            {timeLeft.isActive ? 'Live Countdown to Conclave' : 'Symposium Conclave Status'}
          </h3>
        </div>

        <div className="text-xs font-mono text-[var(--color-text-muted)] text-left sm:text-right">
          <div>
            Date: <strong className="text-[var(--color-text-title)]">{config.dateDisplay}</strong>
          </div>
          <div className="text-[11px] text-[var(--color-text-dim)] mt-0.5">
            Time: {formatDisplayTime(config.eventTime)}
          </div>
        </div>
      </div>

      {timeLeft.isActive ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
          {[
            { label: 'Days', val: String(timeLeft.days).padStart(2, '0') },
            { label: 'Hours', val: String(timeLeft.hours).padStart(2, '0') },
            { label: 'Minutes', val: String(timeLeft.minutes).padStart(2, '0') },
            { label: 'Seconds', val: String(timeLeft.seconds).padStart(2, '0') },
          ].map((item, idx) => (
            <div key={idx} className="p-5 rounded-2xl bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-center">
              <span className="font-editorial text-3xl sm:text-4xl text-[var(--color-text-title)] block">{item.val}</span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--color-text-muted)] mt-1 block">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[var(--color-badge-bg)] border border-dashed border-[var(--color-card-border)] text-xs font-mono text-[var(--color-text-muted)]">
          <span>Inaugural schedule and lab session timings will synchronize upon administrative notification.</span>
          <span className="text-[var(--color-accent-lime)] shrink-0 font-medium">Scheduled: February 2027</span>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  const { config, events } = useConfigStore();
  const { openReviewModal } = useEventSelectionStore();

  return (
    <div className="relative bg-[var(--color-canvas)] text-[var(--color-text-body)] transition-colors duration-300">
      {/* ══════════════════════════════════════════════════════════════
          01 — HERO SECTION (Symmetrically Centered Editorial Focus)
          ══════════════════════════════════════════════════════════════ */}
      <section id="home" className="relative min-h-[92vh] flex flex-col justify-between gap-8 sm:gap-10 pt-28 pb-14 sm:pb-16 overflow-hidden border-b border-[var(--color-card-border)]">
        {/* Generative Interactive DNA Double-Helix Visual */}
        <HeroMolecularVisual />

        {/* Ambient forest radiance */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[650px] h-[350px] bg-[var(--color-accent-glow)] rounded-full blur-[160px] pointer-events-none" />

        {/* Top Eyebrow Metadata Strip */}
        <div className="page-container w-full relative z-10 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[var(--color-text-muted)]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--color-accent-lime)] animate-pulse" />
            <span className="uppercase tracking-[0.2em] text-[var(--color-text-title)] font-medium">
              {config.college}
            </span>
            <span className="opacity-30">•</span>
            <span className="uppercase tracking-wider">{config.department}</span>
          </div>

          <div className="hidden sm:flex items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-[var(--color-badge-bg)] border border-[var(--color-card-border)]">
              Technical &amp; Non-Technical Events
            </span>
          </div>
        </div>

        {/* Center: Perfectly Centered & Balanced Editorial Hero with Official Insignia */}
        <div className="max-w-[960px] mx-auto w-full pt-4 sm:pt-8 pb-2 relative z-10 text-center flex flex-col items-center px-4">
          {/* Official GENOVATE 2027 Insignia Emblem */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="relative mb-6 flex justify-center w-full"
          >
            <div className="relative group max-w-xs sm:max-w-md md:max-w-lg">
              <div className="absolute inset-0 bg-[var(--color-accent-lime)]/20 blur-3xl rounded-full transform -translate-y-2 pointer-events-none" />
              <img
                src="/genovate-logo.jpg"
                alt="SIMATS GENOVATE 2027 Official Emblem"
                className="relative z-10 w-full h-auto max-h-[160px] sm:max-h-[210px] md:max-h-[250px] object-contain mx-auto filter drop-shadow-[0_20px_35px_rgba(0,0,0,0.85)] transition-transform duration-500 hover:scale-[1.02]"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="space-y-3"
          >
            <span className="font-editorial-italic text-2xl sm:text-3xl text-[var(--color-accent-lime)] block">
              The National Technical Symposium
            </span>
            <h1 className="font-editorial text-5xl sm:text-7xl lg:text-8xl text-[var(--color-text-title)] leading-[0.95] tracking-tight">
              Computational Biology <span className="opacity-40 font-light">&amp; AI</span>
            </h1>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="text-base sm:text-lg text-[var(--color-text-muted)] font-light max-w-xl leading-relaxed mt-5 mx-auto"
          >
            An editorial academic symposium examining molecular computation, algorithmic genetics, and cellular intelligence. Hosted at SIMATS Engineering.
          </motion.p>

          {/* Centered Primary CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            className="pt-8 flex flex-wrap items-center justify-center gap-4 text-xs font-mono"
          >
            <Button onClick={openReviewModal} variant="primary" size="lg" className="gap-2 cursor-pointer shadow-lg">
              <span>Register for Symposium</span>
              <ArrowUpRight className="w-4 h-4" />
            </Button>

            <Link
              to="/events"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[var(--color-badge-bg)] hover:bg-[var(--color-card-hover)] text-[var(--color-text-title)] font-mono text-xs uppercase tracking-wider transition-colors border border-[var(--color-card-border)]"
            >
              <span>Explore {events.length} Events</span>
              <ChevronRight className="w-4 h-4 text-[var(--color-accent-lime)]" />
            </Link>
          </motion.div>
        </div>

        {/* Countdown Timer within Hero */}
        <div className="page-container w-full relative z-10">
          <div className="max-w-4xl mx-auto">
            <EditorialCountdown />
          </div>
        </div>

        {/* Hero Bottom Meta Strip */}
        <div className="page-container w-full relative z-10 pt-6 border-t border-[var(--color-card-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono text-[var(--color-text-muted)]">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-[var(--color-accent-lime)]" />
            <span>{config.dateDisplay}</span>
          </div>

          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[var(--color-accent-lime)]" />
            <span>{config.venue}</span>
          </div>

          <div className="text-[11px] text-[var(--color-text-dim)]">
            Department of Computational Biology • SIMATS Engineering
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          02 — ABOUT THE SYMPOSIUM (Editorial Statement)
          ══════════════════════════════════════════════════════════════ */}
      <section id="about" className="py-20 sm:py-24 border-b border-[var(--color-card-border)]">
        <div className="page-container">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            {/* Left Column: Scaled-down Editorial Statement */}
            <div className="space-y-5">
              <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
                About the Symposium
              </span>

              <h2 className="font-editorial text-3xl sm:text-4xl lg:text-[2.6rem] text-[var(--color-text-title)] leading-snug tracking-tight">
                Biology is no longer merely descriptive. It is computational, programmatic, and generative.
              </h2>

              <p className="text-sm sm:text-base text-[var(--color-text-muted)] font-light leading-relaxed">
                GENOVATE 2027 convenes collegiate researchers, algorithmic innovators, and bioinformatics scholars to explore molecular computation across technical challenges and non-technical showcases.
              </p>

              <div className="pt-2">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--color-accent-lime)] hover:underline"
                >
                  <span>Read Full Symposium Background &amp; Vision</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Right Column: Balanced Metric Panels */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
              <InteractiveTiltCard className="p-6 rounded-2xl bg-[var(--color-card)] border border-[var(--color-card-border)] flex items-center justify-between">
                <div>
                  <span className="font-editorial text-3xl sm:text-4xl text-[var(--color-text-title)] block">{String(events.length).padStart(2, '0')}</span>
                  <span className="text-xs font-mono text-[var(--color-text-muted)] mt-1 block uppercase tracking-wider">
                    Official Symposium Events
                  </span>
                </div>
                <Sparkles className="w-5 h-5 text-[var(--color-accent-lime)] opacity-60" />
              </InteractiveTiltCard>

              <InteractiveTiltCard className="p-6 rounded-2xl bg-[var(--color-card)] border border-[var(--color-card-border)] flex items-center justify-between">
                <div>
                  <span className="font-editorial text-3xl sm:text-4xl text-[var(--color-text-title)] block">01</span>
                  <span className="text-xs font-mono text-[var(--color-text-muted)] mt-1 block uppercase tracking-wider">
                    Grand Inaugural Conclave
                  </span>
                </div>
                <Award className="w-5 h-5 text-[var(--color-accent-lime)] opacity-60" />
              </InteractiveTiltCard>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          03 — EVENTS (Multi-Event Selection + Clean Cards — No Oversized Blocks)
          ══════════════════════════════════════════════════════════════ */}
      <EventsGridSection />

      {/* ══════════════════════════════════════════════════════════════
          04 — REGISTRATION FEES (Official Tariff Schedule Preview)
          ══════════════════════════════════════════════════════════════ */}
      <RegistrationFeesSection />

      {/* ══════════════════════════════════════════════════════════════
          05 — SCHEDULE & IMPORTANT DATES (Concise Preview)
          ══════════════════════════════════════════════════════════════ */}
      <section id="schedule" className="py-20 sm:py-24 border-t border-[var(--color-card-border)]">
        <div className="page-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-6 pb-6 border-b border-[var(--color-card-border)]">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
                Symposium Chronology
              </span>
              <h2 className="font-editorial text-4xl sm:text-5xl text-[var(--color-text-title)] mt-1">
                Schedule &amp; Important Dates
              </h2>
            </div>

            <Link
              to="/schedule"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--color-accent-lime)] hover:underline"
            >
              <span>View Full Chronology &amp; Phases</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Timeline Sequence Preview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 text-xs font-mono">
            <InteractiveTiltCard className="p-6 rounded-2xl bg-[var(--color-card)] border border-[var(--color-card-border)] space-y-1.5">
              <span className="text-[var(--color-accent-lime)] font-semibold block mb-1">01 • Early Registration</span>
              <p className="text-[var(--color-text-title)] font-medium text-sm">Participant Portal Active</p>
              <p className="text-[var(--color-text-muted)] font-light leading-relaxed">
                Internal SIMATS registration and external collegiate enrollment are now accepted.
              </p>
            </InteractiveTiltCard>

            <InteractiveTiltCard className="p-6 rounded-2xl bg-[var(--color-card)] border border-[var(--color-card-border)] space-y-1.5">
              <span className="text-[var(--color-accent-lime)] font-semibold block mb-1">02 • Abstract Submission</span>
              <p className="text-[var(--color-text-title)] font-medium text-sm">Paper &amp; Project Uploads</p>
              <p className="text-[var(--color-text-muted)] font-light leading-relaxed">
                Submissions open for oral research presentations and project exhibitions.
              </p>
            </InteractiveTiltCard>

            <InteractiveTiltCard className="p-6 rounded-2xl bg-[var(--color-card)] border border-[var(--color-card-border)] space-y-1.5">
              <span className="text-[var(--color-accent-lime)] font-semibold block mb-1">03 • Inaugural Conclave</span>
              <p className="text-[var(--color-text-title)] font-medium text-sm">February 2027 (First Week)</p>
              <p className="text-[var(--color-text-muted)] font-light leading-relaxed">
                On-campus check-in and automated QR check-in desks open at SIMATS Engineering.
              </p>
            </InteractiveTiltCard>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          07 — RULES & GUIDELINES (Concise Preview Linking to /rules)
          ══════════════════════════════════════════════════════════════ */}
      <RulesSection />

      {/* ══════════════════════════════════════════════════════════════
          08 — FAQS (Concise Preview Linking to /faqs)
          ══════════════════════════════════════════════════════════════ */}
      <FaqSection />

      {/* ══════════════════════════════════════════════════════════════
          09 — ORGANIZING TEAM
          ══════════════════════════════════════════════════════════════ */}
      <TeamSection />

      {/* ══════════════════════════════════════════════════════════════
          10 — VENUE & CONTACT
          Balanced Two-Column Desktop Layout:
          Left: Responsive Interactive Live Google Map (50%)
          Right: Neatly Stacked 7-Row Conclave Dossier Card (50%)
          ══════════════════════════════════════════════════════════════ */}
      <section id="contact" className="py-20 sm:py-24 border-t border-[var(--color-card-border)]">
        <div className="page-container">
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10 pb-6 border-b border-[var(--color-card-border)]">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-lime)]" />
                <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
                  Host Campus &amp; Liaison
                </span>
              </div>
              <h2 className="font-editorial text-4xl sm:text-5xl text-[var(--color-text-title)] tracking-tight">
                Venue &amp; Contact
              </h2>
            </div>

            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--color-accent-lime)] hover:underline"
            >
              <span>Open Convenor Dispatch Desk</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Symmetrically Balanced Two-Column Layout (50% / 50% on Desktop) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-stretch">
            {/* Left Column: Responsive Interactive Live Google Map */}
            <div className="flex flex-col justify-between">
              <div className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] shadow-sm overflow-hidden p-3 flex-1 flex flex-col justify-between">
                {/* Embedded Official Map Iframe */}
                <div className="relative w-full h-[340px] sm:h-[420px] rounded-2xl overflow-hidden border border-[var(--color-card-border)]/60 bg-[var(--color-badge-bg)]">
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

                {/* Map Footer Strip with "Get Directions" */}
                <div className="pt-3 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono">
                  <div className="flex items-center gap-2 text-[var(--color-text-muted)]">
                    <MapPin className="w-4 h-4 text-[var(--color-accent-lime)] shrink-0" />
                    <span className="truncate">SIMATS Engineering, Saveetha Nagar, Thandalam, Chennai</span>
                  </div>

                  <a
                    href="https://maps.google.com/?q=SIMATS+ENGINEERING"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-accent-lime)] text-[#060907] font-semibold hover:bg-[var(--color-accent-hover)] transition-all cursor-pointer shrink-0 shadow-sm"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Directions</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Right Column: Neatly Stacked 7-Row Conclave Dossier Card */}
            <div className="flex flex-col justify-between">
              <InteractiveTiltCard className="p-6 sm:p-7 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] shadow-xl flex-1 flex flex-col justify-between space-y-5">
                {/* Card Header */}
                <div className="flex items-center justify-between pb-3.5 border-b border-[var(--color-card-border)]">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[var(--color-accent-lime)] animate-ping" />
                    <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[var(--color-text-title)] font-semibold">
                      Conclave Dossier
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[var(--color-badge-bg)] text-[var(--color-accent-lime)] border border-[var(--color-card-border)]">
                    Confirmed Details
                  </span>
                </div>

                {/* Stacked information layout (Exact 7 rows in order) */}
                <div className="space-y-3 text-xs font-mono flex-1 justify-center flex flex-col">
                  {/* 1. Institution */}
                  <div className="flex justify-between items-baseline py-1.5 border-b border-[var(--color-card-border)]">
                    <span className="text-[var(--color-text-dim)] uppercase tracking-wider text-[11px]">Institution</span>
                    <span className="text-[var(--color-text-title)] text-right font-medium">SIMATS Engineering</span>
                  </div>

                  {/* 2. Department */}
                  <div className="flex justify-between items-baseline py-1.5 border-b border-[var(--color-card-border)]">
                    <span className="text-[var(--color-text-dim)] uppercase tracking-wider text-[11px]">Department</span>
                    <span className="text-[var(--color-text-title)] text-right font-medium">Computational Biology</span>
                  </div>

                  {/* 3. Symposium Date */}
                  <div className="flex justify-between items-baseline py-1.5 border-b border-[var(--color-card-border)]">
                    <span className="text-[var(--color-text-dim)] uppercase tracking-wider text-[11px]">Symposium Date</span>
                    <span className="text-[var(--color-text-title)] text-right font-medium">{config.dateDisplay}</span>
                  </div>

                  {/* 4. Symposium Events */}
                  <div className="flex justify-between items-baseline py-1.5 border-b border-[var(--color-card-border)]">
                    <span className="text-[var(--color-text-dim)] uppercase tracking-wider text-[11px]">Symposium Events</span>
                    <span className="text-[var(--color-text-title)] text-right font-medium">Technical &amp; Non-Technical</span>
                  </div>

                  {/* 5. Faculty Convenor */}
                  <div className="flex justify-between items-baseline py-1.5 border-b border-[var(--color-card-border)]">
                    <span className="text-[var(--color-text-dim)] uppercase tracking-wider text-[11px]">Faculty Convenor</span>
                    <span className="text-[var(--color-text-title)] text-right font-medium">
                      {config.facultyConvenor.name}{' '}
                      <a href={`tel:${config.facultyConvenor.phone}`} className="text-[var(--color-accent-lime)] ml-1 hover:underline">
                        (+91 {config.facultyConvenor.phone})
                      </a>
                    </span>
                  </div>

                  {/* 7. Student Convenor */}
                  <div className="flex justify-between items-baseline py-1.5">
                    <span className="text-[var(--color-text-dim)] uppercase tracking-wider text-[11px]">Student Convenor</span>
                    <span className="text-[var(--color-text-title)] text-right font-medium">
                      {config.studentConvenor.name}{' '}
                      <a href={`tel:${config.studentConvenor.phone}`} className="text-[var(--color-accent-lime)] ml-1 hover:underline">
                        (+91 {config.studentConvenor.phone})
                      </a>
                    </span>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="pt-3.5 border-t border-[var(--color-card-border)] flex items-center justify-between text-[11px] font-mono text-[var(--color-text-dim)]">
                  <span>SIMATS Organizing Secretariat</span>
                  <span className="text-[var(--color-accent-lime)]">Official Source of Truth</span>
                </div>
              </InteractiveTiltCard>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          11 — FINAL REGISTRATION CTA
          ══════════════════════════════════════════════════════════════ */}
      <section id="register" className="py-20 sm:py-24 border-t border-[var(--color-card-border)] text-center">
        <div className="page-container flex justify-center">
          <div className="max-w-[700px] mx-auto space-y-5">
            <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-accent-lime)] font-semibold">
              Participation Portal
            </span>

            <h2 className="font-editorial text-4xl sm:text-6xl text-[var(--color-text-title)] tracking-tight">
              Be Part of GENOVATE 2027
            </h2>

            <p className="text-sm sm:text-base text-[var(--color-text-muted)] font-light leading-relaxed max-w-lg mx-auto">
              Internal SIMATS scholars and external collegiate contingents are invited to take part in GENOVATE 2027 technical and non-technical events.
            </p>

            <div className="pt-3 flex flex-wrap items-center justify-center gap-4 text-xs font-mono">
              <Button onClick={openReviewModal} variant="primary" size="lg" className="gap-2 cursor-pointer shadow-lg">
                <span>Begin Registration</span>
                <ArrowUpRight className="w-4 h-4" />
              </Button>
              <Button as={Link} to="/participant-login" variant="dark" size="lg">
                Participant Login
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
