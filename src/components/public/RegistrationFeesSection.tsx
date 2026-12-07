import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Code2, Palette, CheckCircle2, ArrowUpRight } from 'lucide-react';
import InteractiveTiltCard from '../ui/InteractiveTiltCard';
import { useEventSelectionStore } from '../../store/eventSelectionStore';

export default function RegistrationFeesSection() {
  const { participantType, setParticipantType } = useEventSelectionStore();

  const pricingTiers = [
    {
      category: 'Technical Events',
      icon: Code2,
      accent: '#84cc16',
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
    <section id="pricing" className="py-20 sm:py-24 border-t border-[var(--color-card-border)]">
      <div className="page-container">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 pb-6 border-b border-[var(--color-card-border)]">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-lime)]" />
            <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
              Official Tariff Schedule
            </span>
          </div>
          <h2 className="font-editorial text-4xl sm:text-5xl text-[var(--color-text-title)] tracking-tight">
            Registration Fees
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <Link
            to="/pricing"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--color-accent-lime)] hover:underline shrink-0"
          >
            <span>View Full Tariff Guidelines</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>

          {/* Minimal Participant Category Switcher */}
          <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--color-card)] border border-[var(--color-card-border)] text-xs font-mono shrink-0">
            <button
              onClick={() => setParticipantType('external')}
              className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer ${
                participantType === 'external'
                  ? 'bg-[var(--color-accent-lime)] text-[#060907] font-semibold shadow-sm'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
              }`}
            >
              External
            </button>
            <button
              onClick={() => setParticipantType('internal')}
              className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer ${
                participantType === 'internal'
                  ? 'bg-[var(--color-accent-lime)] text-[#060907] font-semibold shadow-sm'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
              }`}
            >
              SIMATS (Free)
            </button>
          </div>
        </div>
      </div>

      {/* Internal Participant Notice Banner */}
      {participantType === 'internal' && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-accent-lime)]/40 flex items-center justify-between gap-4 text-xs font-mono"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-4 h-4 text-[var(--color-accent-lime)] shrink-0" />
            <span className="text-[var(--color-text-title)]">
              SIMATS Engineering scholars receive a full departmental waiver. All confirmed events are <strong className="text-[var(--color-accent-lime)] font-semibold">Free</strong> with valid college enrollment.
            </span>
          </div>
          <span className="text-[10px] text-[var(--color-accent-lime)] uppercase tracking-wider shrink-0 hidden sm:inline font-semibold">
            Internal Pass Active
          </span>
        </motion.div>
      )}

      {/* 2 Balanced Fee Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {pricingTiers.map((tier, idx) => {
          const Icon = tier.icon;
          return (
            <InteractiveTiltCard
              key={idx}
              className="p-6 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-[var(--color-card-border)] mb-5">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="p-2 rounded-xl"
                      style={{ backgroundColor: `${tier.accent}15`, color: tier.accent }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-editorial text-2xl text-[var(--color-text-title)]">
                      {tier.category}
                    </h3>
                  </div>
                </div>

                <div className="space-y-3.5">
                  {tier.items.map((item, itemIdx) => (
                    <div
                      key={itemIdx}
                      className="flex items-baseline justify-between py-1.5 border-b border-[var(--color-card-border)] last:border-b-0 text-xs font-mono"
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
                        <span className="text-sm font-semibold text-[var(--color-accent-lime)]">
                          {participantType === 'internal' ? '₹0' : item.fee}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--color-card-border)] mt-4 flex items-center justify-between text-[11px] font-mono text-[var(--color-text-dim)]">
                <span>Direct Enrollment</span>
                <span className="text-[var(--color-accent-lime)]">Official Tariff</span>
              </div>
            </InteractiveTiltCard>
          );
        })}
      </div>
      </div>
    </section>
  );
}
