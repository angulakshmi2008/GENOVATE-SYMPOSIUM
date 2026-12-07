import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, HelpCircle, ArrowUpRight } from 'lucide-react';

interface FAQ {
  q: string;
  a: string;
}

const faqs: FAQ[] = [
  {
    q: 'How does multi-event selection work on the portal?',
    a: 'You can browse any of the technical and non-technical event slots and click "Add to My Events". Your selections accumulate in the floating checklist with instant total recalculation. You can review and complete your registration in a single submission.',
  },
  {
    q: 'Are registration fees applicable for SIMATS internal students?',
    a: 'No. Internal students from SIMATS Engineering receive a full departmental waiver (Free). Simply select "Internal Participant", pick your events, and your verified attendance QR will be issued immediately upon account registration.',
  },
  {
    q: 'How are fees calculated for external collegiate participants?',
    a: 'Official fees are ₹150 for the Hackathon, ₹100 for Technical Challenges, ₹80 for Individual Masterclasses, ₹99 for Ramp Walk / Singing / Dance, and ₹80 for Cultural/Quizzes. Your total is dynamically calculated in the checklist and reflected on your payment UPI QR.',
  },
  {
    q: 'When and how will On-Duty (OD) certificates be provided?',
    a: 'Official OD attendance requisition letters will be accessible in the Participant Portal upon check-in on symposium day. They carry the official digital seal of the Department of Computational Biology.',
  },
  {
    q: 'Can members of a team be from different colleges?',
    a: 'Yes. Inter-collegiate team collaborations are allowed for Hackathons and Technical Challenges. The registering team lead should submit the delegation details.',
  },
  {
    q: 'Where do I find the final schedule and room allotments?',
    a: 'The inaugural conclave is scheduled for the first week of February 2027. Exact room coordinates, judge rosters, and slot timings will synchronize directly onto the public schedule and into your participant portal.',
  },
];

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <section id="faqs" className="py-20 sm:py-24 border-t border-[var(--color-card-border)]">
      <div className="page-container">
        <div className="mb-12 pb-6 border-b border-[var(--color-card-border)] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-lime)]" />
            <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
              Delegation Inquiries
            </span>
          </div>
          <h2 className="font-editorial text-4xl sm:text-6xl text-[var(--color-text-title)] tracking-tight">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="flex flex-col md:items-end gap-3">
          <p className="text-sm text-[var(--color-text-muted)] max-w-md font-light leading-relaxed">
            Common inquiries regarding event eligibility, external fee payments, and attendance protocols.
          </p>
          <Link
            to="/faqs"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--color-accent-lime)] hover:underline"
          >
            <span>Explore All Delegation FAQs</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <div className="max-w-4xl mx-auto space-y-4">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              className="rounded-2xl border border-[var(--color-card-border)] bg-[var(--color-card)] overflow-hidden transition-colors"
            >
              <button
                onClick={() => toggle(idx)}
                className="w-full p-6 text-left flex items-center justify-between gap-4 cursor-pointer"
                aria-expanded={isOpen}
              >
                <span className="font-editorial text-xl sm:text-2xl text-[var(--color-text-title)]">
                  {faq.q}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[var(--color-accent-lime)] shrink-0 transition-transform duration-300 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                  >
                    <div className="px-6 pb-6 pt-1 border-t border-[var(--color-card-border)] text-xs font-mono text-[var(--color-text-muted)] leading-relaxed font-light">
                      {faq.a}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
      </div>
    </section>
  );
}
