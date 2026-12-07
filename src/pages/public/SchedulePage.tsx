import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ArrowUpRight, Calendar } from 'lucide-react';
import { useConfigStore } from '../../store';
import { useEventSelectionStore } from '../../store/eventSelectionStore';
import { formatDisplayTime, formatOfficialDate } from '../../lib/dateUtils';
import Button from '../../components/ui/Button';
import InteractiveTiltCard from '../../components/ui/InteractiveTiltCard';

function ConclaveCountdown() {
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
        ? `${config.eventDate}T${config.eventTime || '08:00'}:00+05:30`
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
    <div className="p-8 sm:p-10 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] mb-12 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-[var(--color-card-border)]">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[var(--color-accent-lime)] font-semibold">
            Conclave Synchronization • IST
          </span>
          <h3 className="font-editorial text-2xl sm:text-3xl text-[var(--color-text-title)] mt-1">
            {timeLeft.isActive ? 'Live Countdown to Conclave' : 'Symposium Conclave Status'}
          </h3>
        </div>

        <div className="text-xs font-mono text-[var(--color-text-muted)] text-left sm:text-right">
          <div>
            Scheduled Dates: <strong className="text-[var(--color-text-title)]">{config.dateDisplay}</strong>
          </div>
          <div className="text-[11px] text-[var(--color-text-dim)] mt-0.5">
            Commencement: {formatDisplayTime(config.eventTime)}
          </div>
        </div>
      </div>

      {timeLeft.isActive ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8">
          {[
            { label: 'Days', val: String(timeLeft.days).padStart(2, '0') },
            { label: 'Hours', val: String(timeLeft.hours).padStart(2, '0') },
            { label: 'Minutes', val: String(timeLeft.minutes).padStart(2, '0') },
            { label: 'Seconds', val: String(timeLeft.seconds).padStart(2, '0') },
          ].map((item, idx) => (
            <div key={idx} className="p-6 rounded-2xl bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-center">
              <span className="font-editorial text-4xl sm:text-5xl text-[var(--color-text-title)] block">{item.val}</span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--color-text-muted)] mt-1 block">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[var(--color-badge-bg)] border border-dashed border-[var(--color-card-border)] text-xs font-mono text-[var(--color-text-muted)]">
          <span>Official event timings are listed below by date and event category.</span>
          <span className="text-[var(--color-accent-lime)] shrink-0 font-medium">01 – 02 February 2027</span>
        </div>
      )}
    </div>
  );
}

type ScheduleFilter = 'all' | '2027-02-01' | '2027-02-02' | 'technical' | 'non_technical';

export default function SchedulePage() {
  const { config, events } = useConfigStore();
  const { openReviewModal } = useEventSelectionStore();
  const [filterMode, setFilterMode] = useState<ScheduleFilter>('all');

  const filteredEvents = events.filter((ev) => {
    const classification = ev.classification === 'non_technical' ? 'non_technical' : 'technical';
    if (filterMode === '2027-02-01') return ev.eventDate === '2027-02-01';
    if (filterMode === '2027-02-02') return ev.eventDate === '2027-02-02';
    if (filterMode === 'technical') return classification === 'technical';
    if (filterMode === 'non_technical') return classification === 'non_technical';
    return true;
  });

  // Group events by exact YYYY-MM-DD date string without timezone conversion
  const dateGroups = Array.from(
    filteredEvents.reduce((map, ev) => {
      const key = ev.eventDate || 'unscheduled';
      const existing = map.get(key) || [];
      existing.push(ev);
      map.set(key, existing);
      return map;
    }, new Map<string, typeof events>())
  ).sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className="pt-28 pb-24 page-container transition-colors duration-300">
      {/* Header Strip */}
      <div className="mb-12 pb-6 border-b border-[var(--color-card-border)] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-lime)]" />
            <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
              Symposium Chronology
            </span>
          </div>
          <h1 className="font-editorial text-4xl sm:text-6xl text-[var(--color-text-title)] tracking-tight">
            Schedule &amp; Timeline
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] font-light leading-relaxed mt-2 max-w-xl">
            Official event schedule for GENOVATE 2027 at SIMATS Engineering across 01 February 2027 and 02 February 2027.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={openReviewModal} variant="primary" size="md" className="gap-2 cursor-pointer">
            <span>Register for Events</span>
            <ArrowUpRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Countdown Card */}
      <ConclaveCountdown />

      {/* Filter Buttons */}
      <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2 custom-scrollbar">
        {[
          { id: 'all', label: `All Events (${events.length})` },
          { id: '2027-02-01', label: '01 February 2027' },
          { id: '2027-02-02', label: '02 February 2027' },
          { id: 'technical', label: 'Technical Events' },
          { id: 'non_technical', label: 'Non-Technical Events' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterMode(tab.id as ScheduleFilter)}
            className={`px-4 py-2 rounded-full text-xs font-mono transition-all whitespace-nowrap cursor-pointer ${
              filterMode === tab.id
                ? 'bg-[var(--color-accent-lime)] text-[#060907] font-semibold shadow-sm'
                : 'bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Chronological Day Cards */}
      <div className="space-y-8">
        {dateGroups.map(([dateKey, dayEvents], groupIdx) => {
          const readableDate =
            dateKey === 'unscheduled'
              ? 'Date To Be Announced'
              : formatOfficialDate(dateKey) || dateKey;

          const technicalItems = dayEvents.filter((e) => e.classification !== 'non_technical');
          const nonTechnicalItems = dayEvents.filter((e) => e.classification === 'non_technical');

          const renderEventRow = (ev: (typeof dayEvents)[number]) => (
            <Link
              key={ev.id}
              to={`/events/${ev.id}`}
              className="p-4 rounded-2xl bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] hover:border-[var(--color-accent-lime)]/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-[11px] font-mono font-bold text-[var(--color-accent-lime)] shrink-0">
                  #{String(ev.number).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <div className="font-editorial text-xl text-[var(--color-text-title)] leading-snug">
                    {ev.title}
                  </div>
                  <div className="text-[11px] font-mono text-[var(--color-text-dim)]">
                    {ev.classification === 'non_technical' ? 'Non-Technical' : 'Technical'}
                    {ev.venue ? ` • ${ev.venue}` : ''}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-mono text-[var(--color-text-title)] shrink-0 sm:text-right">
                <Clock className="w-3.5 h-3.5 text-[var(--color-accent-lime)] shrink-0" />
                <span>{ev.timing || 'Timing to be announced'}</span>
              </div>
            </Link>
          );

          return (
            <InteractiveTiltCard
              key={dateKey}
              className="p-8 sm:p-10 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] shadow-sm space-y-6"
            >
              {/* Day Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--color-card-border)]">
                <div className="flex items-center gap-3">
                  <span className="font-editorial text-3xl sm:text-4xl text-[var(--color-accent-lime)] font-bold">
                    {String(groupIdx + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--color-accent-lime)] block">
                      {dateKey === '2027-02-01' ? 'Day 01' : dateKey === '2027-02-02' ? 'Day 02' : 'Symposium Schedule'}
                    </span>
                    <h3 className="font-editorial text-2xl sm:text-3xl text-[var(--color-text-title)]">
                      {readableDate}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono text-[var(--color-text-muted)]">
                  <Calendar className="w-3.5 h-3.5 text-[var(--color-accent-lime)]" />
                  <span>{dayEvents.length} Event{dayEvents.length === 1 ? '' : 's'}</span>
                </div>
              </div>

              {technicalItems.length > 0 && (
                <div className="space-y-3">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-accent-lime)] block font-semibold">
                    Technical Events ({technicalItems.length})
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {technicalItems.map(renderEventRow)}
                  </div>
                </div>
              )}

              {nonTechnicalItems.length > 0 && (
                <div className="space-y-3">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-accent-lime)] block font-semibold">
                    Non-Technical Events ({nonTechnicalItems.length})
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {nonTechnicalItems.map(renderEventRow)}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-[var(--color-card-border)] flex items-center justify-between text-xs font-mono text-[var(--color-text-dim)]">
                <span>Department of Computational Biology, SIMATS</span>
                <span className="text-[var(--color-accent-lime)]">{readableDate}</span>
              </div>
            </InteractiveTiltCard>
          );
        })}
      </div>

      {/* Return & Support CTA */}
      <div className="mt-14 p-8 rounded-3xl bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] flex flex-col sm:flex-row items-center justify-between gap-6 text-xs font-mono">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-[var(--color-accent-lime)] block mb-1">
            Need Detailed Guidance?
          </span>
          <p className="text-[var(--color-text-title)] font-medium text-sm">
            Contact Faculty Convenor {config.facultyConvenor.name} (+91 {config.facultyConvenor.phone}) or Student Convenor {config.studentConvenor.name} (+91 {config.studentConvenor.phone}).
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/rules"
            className="px-5 py-2.5 rounded-full bg-[var(--color-card)] hover:bg-[var(--color-card-hover)] border border-[var(--color-card-border)] text-[var(--color-text-title)] transition-colors"
          >
            Read Rules →
          </Link>
          <Link
            to="/contact"
            className="px-5 py-2.5 rounded-full bg-[var(--color-accent-lime)] text-[#060907] font-semibold transition-colors"
          >
            Venue &amp; Map →
          </Link>
        </div>
      </div>
    </div>
  );
}
