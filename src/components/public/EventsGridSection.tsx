import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useConfigStore } from '../../store';
import { useEventSelectionStore } from '../../store/eventSelectionStore';
import { ArrowUpRight, Search, Plus, Check, Clock, Users, User } from 'lucide-react';
import EventFlipCardModal from './EventFlipCardModal';
import InteractiveTiltCard from '../ui/InteractiveTiltCard';
import { resolveItemFee } from '../../data/pricingData';
import { formatEventScheduleLabel } from '../../lib/dateUtils';
import type { GenovateEvent } from '../../types';

export default function EventsGridSection() {
  const { events } = useConfigStore();
  const { selectedEventIds, toggleEvent, participantType } = useEventSelectionStore();
  const [selectedCategory, setSelectedCategory] = useState<'All' | 'Technical' | 'Non-Technical'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeModalEvent, setActiveModalEvent] = useState<GenovateEvent | null>(null);

  const categories: Array<'All' | 'Technical' | 'Non-Technical'> = ['All', 'Technical', 'Non-Technical'];
  const isInternal = participantType === 'internal';

  const filteredEvents = events.filter((ev) => {
    const classification =
      ev.classification ||
      (ev.category.toLowerCase().includes('non-technical') || ev.category.toLowerCase().includes('non_technical')
        ? 'non_technical'
        : 'technical');
    const matchesCategory =
      selectedCategory === 'All' ||
      (selectedCategory === 'Technical' && classification === 'technical') ||
      (selectedCategory === 'Non-Technical' && classification === 'non_technical');
    const matchesSearch =
      ev.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ev.shortDescription.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ev.timing || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(ev.number).includes(searchQuery);
    return matchesCategory && matchesSearch;
  });

  return (
    <section id="events" className="py-20 sm:py-24 relative border-t border-[var(--color-card-border)]">
      <div className="page-container">
        {/* Section Header */}
        <div className="mb-10 pb-6 border-b border-[var(--color-card-border)] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-lime)]" />
            <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
              Symposium Roster
            </span>
          </div>
          <h2 className="font-editorial text-4xl sm:text-5xl text-[var(--color-text-title)] tracking-tight">
            {events.length} Official Event Slots
          </h2>
        </div>

        <p className="text-xs sm:text-sm text-[var(--color-text-muted)] max-w-md font-light leading-relaxed">
          Select any card to view event schedule and details, or click <strong className="text-[var(--color-text-title)]">Add to My Events</strong> to build your multi-event checklist.
        </p>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 sm:pb-0 custom-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[var(--color-accent-lime)] text-[#060907] font-semibold shadow-sm'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] bg-[var(--color-badge-bg)] border border-[var(--color-card-border)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72 shrink-0">
          <Search className="w-3.5 h-3.5 text-[var(--color-text-dim)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${events.length} events...`}
            className="w-full bg-[var(--color-card)] border border-[var(--color-card-border)] rounded-full pl-9 pr-4 py-2 text-xs text-[var(--color-text-title)] placeholder-[var(--color-text-dim)] focus:border-[var(--color-accent-lime)] transition-colors font-mono outline-none"
          />
        </div>
      </div>

      {/* Official Event Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredEvents.map((ev, idx) => {
          const isEnabled = ev.registrationEnabled !== false;
          const isSelected = isEnabled && selectedEventIds.includes(ev.id);
          const feeInfo = resolveItemFee(ev.id, isInternal, ev);
          const isTeam = ev.participation === 'Team' || Boolean(ev.teamSize && ev.teamSize.includes('Team'));
          const scheduleLabel = formatEventScheduleLabel(ev.eventDate, ev.timing, ev.schedule);

          return (
            <motion.div
              key={ev.id}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-20px' }}
              transition={{ duration: 0.35, delay: (idx % 3) * 0.05 }}
              className="flex"
            >
              <div
                onClick={() => setActiveModalEvent(ev)}
                className={`group w-full rounded-3xl p-6 bg-[var(--color-card)] border transition-all duration-300 flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'border-[var(--color-accent-lime)] ring-1 ring-[var(--color-accent-lime)]/30 shadow-md'
                    : 'border-[var(--color-card-border)] hover:border-[var(--color-accent-lime)]/60'
                }`}
              >
                {/* Controlled Aspect Ratio Image ONLY if an image exists */}
                {ev.imageUrl && (
                  <div className="w-full h-40 rounded-2xl overflow-hidden mb-4 border border-[var(--color-card-border)]/60 bg-[var(--color-badge-bg)]">
                    <img
                      src={ev.imageUrl}
                      alt={ev.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                )}

                {/* Top Strip: Slot number, category, and fee badge */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-[var(--color-accent-lime)] font-semibold">
                        #{String(ev.number).padStart(2, '0')}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-[var(--color-text-muted)] uppercase">
                        {ev.category}
                      </span>
                    </div>

                    {/* Official Registration Fee Badge */}
                    <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-[var(--color-accent-lime)]/15 border border-[var(--color-accent-lime)]/30 text-[var(--color-accent-lime)] shrink-0">
                      {feeInfo.feeFormatted}
                    </span>
                  </div>

                  {/* Event Title */}
                  <h3 className="font-editorial text-2xl text-[var(--color-text-title)] group-hover:text-[var(--color-accent-lime)] leading-tight mb-2 transition-colors">
                    {ev.title}
                  </h3>

                  {/* Short description (only when configured) */}
                  {ev.shortDescription && (
                    <p className="text-xs text-[var(--color-text-muted)] font-light leading-relaxed line-clamp-2 mb-4">
                      {ev.shortDescription}
                    </p>
                  )}

                  {/* Format & Schedule Info Pills */}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[var(--color-text-dim)] mb-4">
                    {scheduleLabel && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-500 shrink-0" />
                        <span>{scheduleLabel}</span>
                      </span>
                    )}
                    {ev.teamSize && (
                      <span className="flex items-center gap-1">
                        {isTeam ? <Users className="w-3 h-3 text-[var(--color-accent-lime)]" /> : <User className="w-3 h-3 text-sky-400" />}
                        <span>{ev.teamSize}</span>
                      </span>
                    )}
                    {ev.duration && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[var(--color-accent-lime)]" />
                        <span>{ev.duration}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Bottom: "Add to my events" CTA button + Direct Details link */}
                <div className="pt-4 border-t border-[var(--color-card-border)] flex items-center justify-between gap-3">
                  {/* Add to my events toggle button */}
                  {isEnabled ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleEvent(ev.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-mono font-medium transition-all duration-200 cursor-pointer active:scale-95 ${
                        isSelected
                          ? 'bg-[var(--color-accent-lime)] text-[#060907] font-semibold shadow-sm'
                          : 'bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] hover:border-[var(--color-accent-lime)]'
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
                    <span className="inline-flex items-center px-3.5 py-1.5 rounded-full text-[11px] font-mono bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-[var(--color-text-dim)]">
                      Registration Disabled
                    </span>
                  )}

                  <Link
                    to={`/events/${ev.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-xs font-mono text-[var(--color-text-muted)] hover:text-[var(--color-accent-lime)] transition-colors p-1"
                  >
                    <span>Details</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[var(--color-accent-lime)]" />
                  </Link>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {filteredEvents.length === 0 && (
        <div className="p-12 text-center rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] text-xs text-[var(--color-text-muted)] font-mono">
          No events match the current filter query.
        </div>
      )}

      {/* 3D Flip Card Modal */}
      <AnimatePresence>
        {activeModalEvent && (
          <EventFlipCardModal
            event={activeModalEvent}
            onClose={() => setActiveModalEvent(null)}
          />
        )}
      </AnimatePresence>
      </div>
    </section>
  );
}
