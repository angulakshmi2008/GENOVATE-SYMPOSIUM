import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  RotateCw,
  Users,
  User,
  Clock,
  MapPin,
  CheckCircle2,
  Plus,
  Check,
  ArrowRight,
  Award,
} from 'lucide-react';
import type { GenovateEvent } from '../../types';
import { useEventSelectionStore } from '../../store/eventSelectionStore';
import { resolveItemFee } from '../../data/pricingData';
import { formatEventScheduleLabel } from '../../lib/dateUtils';
import Button from '../ui/Button';

interface EventFlipCardModalProps {
  event: GenovateEvent | null;
  onClose: () => void;
}

export default function EventFlipCardModal({ event, onClose }: EventFlipCardModalProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const { selectedEventIds, toggleEvent, participantType, openReviewModal } = useEventSelectionStore();

  useEffect(() => {
    if (!event) return;
    setIsFlipped(false);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [event, onClose]);

  if (!event) return null;

  const isEnabled = event.registrationEnabled !== false;
  const isSelected = isEnabled && selectedEventIds.includes(event.id);
  const isInternal = participantType === 'internal';
  const feeInfo = resolveItemFee(event.id, isInternal, event);
  const isTeam = event.participation === 'Team' || Boolean(event.teamSize && event.teamSize.includes('Team'));
  const scheduleLabel = formatEventScheduleLabel(event.eventDate, event.timing, event.schedule);

  const handleCheckoutDirect = () => {
    if (!isEnabled) return;
    if (!isSelected) {
      toggleEvent(event.id);
    }
    onClose();
    openReviewModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity"
      />

      {/* 3D Flip Stage Container with Natural Controlled Height */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-xl h-[520px] sm:h-[540px] perspective-1200"
      >
        {/* Card Flipper Inner Box */}
        <div
          className={`relative w-full h-full preserve-3d transition-transform duration-700 ease-in-out ${
            isFlipped ? 'rotate-y-180' : ''
          }`}
        >
          {/* ══════════════════════════════════════════════════════════════
              1. FRONT FACE (Editorial Event Cover — Balanced, No Huge Blank Area)
              ══════════════════════════════════════════════════════════════ */}
          <div
            className="absolute inset-0 backface-hidden rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] p-6 sm:p-8 flex flex-col justify-between shadow-2xl overflow-hidden"
          >
            {/* Top Bar: Event Category, Fee Badge & Close Button */}
            <div className="flex items-center justify-between relative z-10 shrink-0 pb-4 border-b border-[var(--color-card-border)]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-[var(--color-accent-lime)]">
                  Slot #{String(event.number).padStart(2, '0')}
                </span>
                <span className="opacity-30">•</span>
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-text-muted)]">
                  {event.category}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-[var(--color-accent-lime)]/15 border border-[var(--color-accent-lime)]/30 text-[var(--color-accent-lime)]">
                  {feeInfo.feeFormatted}
                </span>

                <button
                  onClick={onClose}
                  className="p-1.5 rounded-full bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] transition-colors cursor-pointer"
                  aria-label="Close dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Middle: Title, Description & Metadata */}
            <div className="my-auto py-4 space-y-4 relative z-10">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--color-accent-lime)] block mb-1">
                  GENOVATE 2027 Challenge
                </span>
                <h2 className="font-editorial text-3xl sm:text-4xl text-[var(--color-text-title)] leading-tight tracking-tight">
                  {event.title}
                </h2>
              </div>

              {(event.shortDescription || event.fullDescription) && (
                <p className="text-xs sm:text-sm text-[var(--color-text-muted)] font-light leading-relaxed">
                  {event.shortDescription || event.fullDescription}
                </p>
              )}

              {/* Format Snapshot Badges */}
              <div className="flex flex-wrap gap-2 pt-2">
                {scheduleLabel && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-xs font-mono text-[var(--color-text-body)]">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    <span>{scheduleLabel}</span>
                  </div>
                )}

                {event.teamSize && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-xs font-mono text-[var(--color-text-body)]">
                    {isTeam ? <Users className="w-3.5 h-3.5 text-[var(--color-accent-lime)]" /> : <User className="w-3.5 h-3.5 text-sky-400" />}
                    <span>{event.teamSize}</span>
                  </div>
                )}

                {event.duration && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-xs font-mono text-[var(--color-text-body)]">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    <span>{event.duration}</span>
                  </div>
                )}

                {event.venue && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-xs font-mono text-[var(--color-text-body)]">
                    <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{event.venue}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Bar: Selection Toggle + Flip Affordance CTA */}
            <div className="pt-4 border-t border-[var(--color-card-border)] flex items-center justify-between gap-3 relative z-10 shrink-0">
              {isEnabled ? (
                <button
                  type="button"
                  onClick={() => toggleEvent(event.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-mono font-medium transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--color-accent-lime)] text-[#060907] font-semibold shadow-sm'
                      : 'bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                  }`}
                >
                  {isSelected ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Added ✓</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add to My Events</span>
                    </>
                  )}
                </button>
              ) : (
                <span className="inline-flex items-center px-4 py-2 rounded-full text-xs font-mono bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-[var(--color-text-dim)]">
                  Registration Disabled
                </span>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsFlipped(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--color-badge-bg)] hover:bg-[var(--color-card-hover)] text-[var(--color-text-title)] border border-[var(--color-card-border)] font-mono text-xs uppercase tracking-wider transition-all duration-300 cursor-pointer"
                >
                  <span>Rules</span>
                  <RotateCw className="w-3 h-3 text-[var(--color-accent-lime)]" />
                </button>

                <Button
                  onClick={handleCheckoutDirect}
                  variant="primary"
                  size="sm"
                  className="gap-1 cursor-pointer"
                >
                  <span>Register</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════
              2. BACK FACE (Structured Event Briefing & Rules)
              ══════════════════════════════════════════════════════════════ */}
          <div
            className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] p-6 sm:p-8 flex flex-col justify-between shadow-2xl overflow-hidden"
          >
            {/* Top Bar: Title & Flip Back Button */}
            <div className="flex items-center justify-between pb-4 border-b border-[var(--color-card-border)] shrink-0">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--color-accent-lime)]">
                  Event Dossier & Rules
                </span>
                <h3 className="font-editorial text-2xl text-[var(--color-text-title)] leading-tight">
                  {event.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsFlipped(false)}
                  className="px-3 py-1.5 rounded-full bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-xs font-mono text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" /> Cover
                </button>
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-full bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Structured Briefing Content */}
            <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1 custom-scrollbar text-xs font-mono">
              {/* Schedule & Fee Specs */}
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-[var(--color-badge-bg)] border border-[var(--color-card-border)]">
                <div>
                  <span className="text-[10px] text-[var(--color-text-dim)] uppercase block">Schedule</span>
                  <span className="text-[var(--color-text-title)] font-medium">{scheduleLabel || 'To be announced'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--color-text-dim)] uppercase block">Official Fee</span>
                  <span className="text-[var(--color-accent-lime)] font-mono font-bold">{feeInfo.feeFormatted}</span>
                </div>
              </div>

              {/* About Overview */}
              {event.fullDescription && (
                <div>
                  <h4 className="text-[11px] uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                    Description
                  </h4>
                  <p className="text-[var(--color-text-body)] leading-relaxed font-light font-sans text-xs">
                    {event.fullDescription}
                  </p>
                </div>
              )}

              {/* Rules List */}
              {event.rules && event.rules.length > 0 ? (
                <div>
                  <h4 className="text-[11px] uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
                    Guidelines & Protocols
                  </h4>
                  <ul className="space-y-1.5">
                    {event.rules.map((rule, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-[var(--color-text-body)] leading-relaxed font-sans font-light text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--color-accent-lime)] shrink-0 mt-0.5" />
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-xs font-sans text-[var(--color-text-muted)]">
                  Official rules and format details will be published by the organizing committee.
                </p>
              )}
            </div>

            {/* Bottom Register CTA Strip */}
            <div className="pt-4 border-t border-[var(--color-card-border)] flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => toggleEvent(event.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-mono font-medium transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--color-accent-lime)] text-[#060907] font-semibold'
                    : 'bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                }`}
              >
                {isSelected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{isSelected ? 'Added ✓' : 'Add to Checklist'}</span>
              </button>

              <Button
                onClick={handleCheckoutDirect}
                variant="primary"
                size="sm"
                className="gap-1 cursor-pointer"
              >
                <span>Register Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
