import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Code2, Palette, CheckCircle2, ArrowUpRight, ShieldCheck, QrCode } from 'lucide-react';
import InteractiveTiltCard from '../../components/ui/InteractiveTiltCard';
import Button from '../../components/ui/Button';
import { useConfigStore } from '../../store';
import { useEventSelectionStore } from '../../store/eventSelectionStore';

export default function PricingPage() {
  const { events } = useConfigStore();
  const { participantType, setParticipantType, openReviewModal, getTotalAmount, selectedEventIds } = useEventSelectionStore();

  const isInternal = participantType === 'internal';
  const totalCount = selectedEventIds.length;
  const totalAmount = getTotalAmount();

  const pricingTiers = [
    {
      category: 'Technical Events',
      icon: Code2,
      accent: 'var(--color-accent-lime)',
      items: [
        { name: 'Hackathon', fee: '₹150', note: '01 February 2027 • 8:00 AM–8:00 PM' },
        { name: 'Technical Events', fee: '₹100', note: 'Poster Wars, Debugging, Bioforensics, Bio Battlefield, Build, Pitch, Defend, Bio Chaos & Protein Playground' },
      ],
    },
    {
      category: 'Non-Technical Events',
      icon: Palette,
      accent: '#38bdf8',
      items: [
        { name: 'Ramp Walk', fee: '₹99', note: 'Runway showcase entry' },
        { name: 'Solo Singing', fee: '₹99', note: 'Vocal performance' },
        { name: 'Group & Solo Dance', fee: '₹99', note: 'Group Dance & Solo Dance' },
        { name: 'Other Non-Technical Events', fee: '₹80', note: 'Mobile Gaming, Adaptune, Connections, Treasure Hunt, Chess & Carrom' },
      ],
    },
  ];

  return (
    <div className="pt-28 pb-24 page-container transition-colors duration-300">
      {/* Header */}
      <div className="mb-12 pb-6 border-b border-[var(--color-card-border)] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-lime)]" />
            <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
              Official Tariff Schedule
            </span>
          </div>
          <h1 className="font-editorial text-4xl sm:text-6xl text-[var(--color-text-title)] tracking-tight">
            Registration Fees
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] font-light leading-relaxed mt-2 max-w-xl">
            Official per-event tariffs for external collegiate participants and departmental waivers for SIMATS Engineering scholars.
          </p>
        </div>

        {/* Delegation Switcher */}
        <div className="flex items-center gap-2 p-1 rounded-full bg-[var(--color-card)] border border-[var(--color-card-border)] text-xs font-mono shrink-0">
          <button
            onClick={() => setParticipantType('external')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${
              !isInternal
                ? 'bg-[var(--color-accent-lime)] text-[#060907] font-semibold shadow-sm'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            External Delegation
          </button>
          <button
            onClick={() => setParticipantType('internal')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${
              isInternal
                ? 'bg-[var(--color-accent-lime)] text-[#060907] font-semibold shadow-sm'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            SIMATS Internal (Free)
          </button>
        </div>
      </div>

      {/* Internal Participant Notice Banner */}
      {isInternal && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 p-5 rounded-2xl bg-[var(--color-card)] border border-[var(--color-accent-lime)]/40 flex items-center justify-between gap-4 text-xs font-mono"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-[var(--color-accent-lime)] shrink-0" />
            <span className="text-[var(--color-text-title)]">
              SIMATS Engineering scholars receive a 100% departmental waiver. All events are <strong className="text-[var(--color-accent-lime)] font-semibold">Free</strong> with a valid student identity card.
            </span>
          </div>
          <span className="text-[10px] text-[var(--color-accent-lime)] uppercase tracking-wider shrink-0 hidden sm:inline font-semibold">
            Internal Exemption Active
          </span>
        </motion.div>
      )}

      {/* 2 Balanced Fee Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
        {pricingTiers.map((tier, idx) => {
          const Icon = tier.icon;
          return (
            <InteractiveTiltCard
              key={idx}
              className="p-6 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-2.5 pb-4 border-b border-[var(--color-card-border)] mb-5">
                  <div className="p-2 rounded-xl bg-[var(--color-badge-bg)] text-[var(--color-accent-lime)] border border-[var(--color-card-border)]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="font-editorial text-2xl text-[var(--color-text-title)]">
                    {tier.category}
                  </h3>
                </div>

                <div className="space-y-4">
                  {tier.items.map((item, itemIdx) => (
                    <div
                      key={itemIdx}
                      className="flex items-baseline justify-between py-2 border-b border-[var(--color-card-border)] last:border-b-0 text-xs font-mono"
                    >
                      <div>
                        <span className="text-[var(--color-text-title)] block font-medium">
                          {item.name}
                        </span>
                        <span className="text-[11px] text-[var(--color-text-dim)] font-light">
                          {item.note}
                        </span>
                      </div>
                      <div className="text-right shrink-0 ml-4">
                        <span className="text-base font-semibold text-[var(--color-accent-lime)]">
                          {isInternal ? '₹0' : item.fee}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-5 border-t border-[var(--color-card-border)] mt-5 flex items-center justify-between text-[11px] font-mono text-[var(--color-text-dim)]">
                <span>Standard Official Tariff</span>
                <span className="text-[var(--color-accent-lime)]">No Hidden Charges</span>
              </div>
            </InteractiveTiltCard>
          );
        })}
      </div>

      {/* Dynamic Payment & Multi-Event Checklist Callout */}
      <div className="p-8 sm:p-10 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--color-accent-lime)]">
            <QrCode className="w-4 h-4" />
            <span className="uppercase tracking-wider font-semibold">Dynamic UPI Payment System</span>
          </div>
          <h3 className="font-editorial text-3xl text-[var(--color-text-title)]">
            Multi-Event Selection & Unified Checkout
          </h3>
          <p className="text-xs text-[var(--color-text-muted)] font-light leading-relaxed max-w-xl">
            Add multiple technical and non-technical event slots to your personal checklist. Your total fee calculates automatically with a single UPI QR scan.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full md:w-auto">
          <Button
            onClick={openReviewModal}
            variant="primary"
            size="lg"
            className="gap-2 cursor-pointer shadow-lg justify-center"
          >
            <span>Review Selection {totalCount > 0 ? `(${totalCount} Slots — ₹${totalAmount})` : ''}</span>
            <ArrowUpRight className="w-4 h-4" />
          </Button>

          <Button as={Link} to="/events" variant="dark" size="lg" className="justify-center">
            Browse {events.length} Events
          </Button>
        </div>
      </div>
    </div>
  );
}
