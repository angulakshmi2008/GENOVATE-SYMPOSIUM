import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  Plus,
  Check,
  ArrowRight
} from 'lucide-react';
import { useConfigStore } from '../../store';
import { useEventSelectionStore } from '../../store/eventSelectionStore';
import { resolveItemFee } from '../../data/pricingData';
import { formatEventScheduleLabel, formatOfficialDate } from '../../lib/dateUtils';
import Button from '../../components/ui/Button';

export default function EventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { events } = useConfigStore();
  const { selectedEventIds, toggleEvent, participantType, openReviewModal } = useEventSelectionStore();

  const event = events.find((e) => e.id === eventId);

  if (!event) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
        <h2 className="font-editorial text-4xl text-[var(--color-text-title)] mb-2">Event Not Found</h2>
        <p className="text-xs font-mono text-[var(--color-text-muted)] mb-6">The requested event slot does not exist in the official roster.</p>
        <Button as={Link} to="/#events" variant="primary">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to {events.length} Event Roster
        </Button>
      </div>
    );
  }

  const isEnabled = event.registrationEnabled !== false;
  const isSelected = isEnabled && selectedEventIds.includes(event.id);
  const isInternal = participantType === 'internal';
  const feeInfo = resolveItemFee(event.id, isInternal, event);
  const scheduleLabel = formatEventScheduleLabel(event.eventDate, event.timing, event.schedule);
  const formattedDate = formatOfficialDate(event.eventDate);

  const handleRegisterDirect = () => {
    if (!isEnabled) return;
    if (!isSelected) {
      toggleEvent(event.id);
    }
    openReviewModal();
  };

  return (
    <div className="pt-28 pb-24 page-container transition-colors duration-300">
      <Link
        to="/#events"
        className="inline-flex items-center gap-2 text-xs font-mono text-[var(--color-text-muted)] hover:text-[var(--color-accent-lime)] transition-colors mb-8"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to {events.length} Event Roster
      </Link>

      {/* Main Header Banner */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-8 sm:p-12 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] relative overflow-hidden mb-10 shadow-lg"
      >
        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[10px] font-mono px-3 py-1 rounded-full bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-[var(--color-text-muted)] uppercase tracking-wider">
              {event.category}
            </span>
            <span className="text-[10px] font-mono px-3 py-1 rounded-full bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-[var(--color-accent-lime)]">
              Slot #{String(event.number).padStart(2, '0')}
            </span>
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-[var(--color-accent-lime)]/15 border border-[var(--color-accent-lime)]/30 text-[var(--color-accent-lime)]">
              Fee: {feeInfo.feeFormatted}
            </span>
            {scheduleLabel && (
              <span className="text-xs font-mono text-[var(--color-text-muted)] flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-amber-500" /> {scheduleLabel}
              </span>
            )}
          </div>

          <h1 className="font-editorial text-4xl sm:text-6xl text-[var(--color-text-title)] leading-tight tracking-tight">
            {event.title}
          </h1>

          {(event.fullDescription || event.shortDescription) && (
            <p className="text-base sm:text-lg text-[var(--color-text-muted)] font-light leading-relaxed max-w-2xl font-sans">
              {event.fullDescription || event.shortDescription}
            </p>
          )}

          <div className="pt-4 flex flex-wrap items-center gap-4 text-xs font-mono">
            {isEnabled ? (
              <>
                <button
                  type="button"
                  onClick={() => toggleEvent(event.id)}
                  className={`inline-flex items-center gap-2 px-5 py-3 rounded-full font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--color-accent-lime)] text-[#060907] font-semibold'
                      : 'bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-[var(--color-text-title)] hover:border-[var(--color-accent-lime)]'
                  }`}
                >
                  {isSelected ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>{isSelected ? 'Added to My Events ✓' : 'Add to My Events'}</span>
                </button>

                <Button onClick={handleRegisterDirect} variant="primary" size="md" className="gap-2 cursor-pointer">
                  <span>Register for {event.title} ({feeInfo.feeFormatted})</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </>
            ) : (
              <span className="inline-flex items-center px-5 py-3 rounded-full bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-[var(--color-text-muted)]">
                Registration currently disabled for this event
              </span>
            )}
          </div>
        </div>
      </motion.div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Rounds & Rules */}
        <div className="lg:col-span-8 space-y-8">
          {/* Format & Rounds */}
          {event.rounds && event.rounds.length > 0 && (
            <div className="p-8 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] space-y-4">
              <h3 className="font-editorial text-2xl text-[var(--color-text-title)]">
                Format & Competition Progression
              </h3>
              <div className="space-y-3">
                {event.rounds.map((round) => (
                  <div key={round.number} className="p-4 rounded-xl bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] flex gap-4 text-xs font-mono">
                    <span className="text-[var(--color-accent-lime)] font-bold">R0{round.number}</span>
                    <div>
                      <span className="text-[var(--color-text-title)] font-medium block">{round.name}</span>
                      <span className="text-xs text-[var(--color-text-muted)] font-light font-sans">{round.description}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rules */}
          {event.rules && event.rules.length > 0 ? (
            <div className="p-8 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] space-y-4">
              <h3 className="font-editorial text-2xl text-[var(--color-text-title)]">
                Rules & Eligibility
              </h3>
              <ul className="space-y-2 text-xs">
                {event.rules.map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-[var(--color-text-body)] leading-relaxed font-sans font-light">
                    <CheckCircle2 className="w-4 h-4 text-[var(--color-accent-lime)] shrink-0 mt-0.5" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="p-8 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] space-y-2">
              <h3 className="font-editorial text-2xl text-[var(--color-text-title)]">
                Rules & Format Details
              </h3>
              <p className="text-xs font-sans text-[var(--color-text-muted)] leading-relaxed">
                Event-specific guidelines and rules will be updated here by the organizing committee.
              </p>
            </div>
          )}
        </div>

        {/* Right Column: Event Snapshot */}
        <div className="lg:col-span-4 space-y-6">
          <div className="p-6 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] space-y-4 text-xs font-mono">
            <span className="text-[10px] uppercase tracking-wider text-[var(--color-accent-lime)] block">
              Event Metadata
            </span>

            <div className="space-y-3">
              <div className="flex justify-between py-2 border-b border-[var(--color-card-border)] gap-4">
                <span className="text-[var(--color-text-dim)]">Classification</span>
                <span className="text-[var(--color-text-title)] font-medium text-right">
                  {event.classification === 'non_technical' ? 'Non-Technical' : 'Technical'}
                </span>
              </div>

              {formattedDate && (
                <div className="flex justify-between py-2 border-b border-[var(--color-card-border)] gap-4">
                  <span className="text-[var(--color-text-dim)]">Date</span>
                  <span className="text-[var(--color-text-title)] font-medium text-right">{formattedDate}</span>
                </div>
              )}

              {event.timing && (
                <div className="flex justify-between py-2 border-b border-[var(--color-card-border)] gap-4">
                  <span className="text-[var(--color-text-dim)]">Timing</span>
                  <span className="text-[var(--color-text-title)] font-medium text-right">{event.timing}</span>
                </div>
              )}

              {event.teamSize && (
                <div className="flex justify-between py-2 border-b border-[var(--color-card-border)] gap-4">
                  <span className="text-[var(--color-text-dim)]">Team Size</span>
                  <span className="text-[var(--color-text-title)] font-medium text-right">{event.teamSize}</span>
                </div>
              )}

              {event.venue && (
                <div className="flex justify-between py-2 border-b border-[var(--color-card-border)] gap-4">
                  <span className="text-[var(--color-text-dim)]">Venue</span>
                  <span className="text-[var(--color-text-title)] font-medium text-right">{event.venue}</span>
                </div>
              )}

              <div className="flex justify-between py-2">
                <span className="text-[var(--color-text-dim)]">Official Fee</span>
                <span className="text-[var(--color-accent-lime)] font-bold text-sm">{feeInfo.feeFormatted}</span>
              </div>
            </div>

            {event.coordinatorName && (
              <div className="pt-4 border-t border-[var(--color-card-border)]">
                <span className="text-[10px] text-[var(--color-text-dim)] uppercase block mb-1">Lead Coordinator</span>
                <p className="text-[var(--color-text-title)] font-medium">{event.coordinatorName}</p>
                {event.coordinatorPhone && (
                  <a href={`tel:${event.coordinatorPhone}`} className="text-[var(--color-accent-lime)] hover:underline block mt-1">
                    +91 {event.coordinatorPhone}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
