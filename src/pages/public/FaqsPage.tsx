import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Search, HelpCircle, Phone, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { useConfigStore } from '../../store';
import { useEventSelectionStore } from '../../store/eventSelectionStore';
import Button from '../../components/ui/Button';

interface FaqItem {
  id: string;
  category: 'Registration & Fees' | 'Technical & Hackathons' | 'OD & Certificates' | 'Campus Logistics';
  q: string;
  a: string;
}

const detailedFaqs: FaqItem[] = [
  {
    id: '1',
    category: 'Registration & Fees',
    q: 'How does the multi-event checklist and cart work?',
    a: 'You can explore any of the technical and non-technical event slots and click "Add to My Events". Your selections accumulate in the floating dock at the bottom of the screen with instant fee tallying. Clicking "Review Registration" opens the unified checkout flow where you can review, enter affiliation details, and submit.',
  },
  {
    id: '2',
    category: 'Registration & Fees',
    q: 'Are symposium registration fees charged for SIMATS internal students?',
    a: 'No. All currently enrolled students from SIMATS Engineering receive a 100% departmental waiver (Free). Simply toggle the "SIMATS Internal" switch in the checklist or registration fees section, and your registration will be validated at zero cost upon verifying your institutional affiliation.',
  },
  {
    id: '3',
    category: 'Registration & Fees',
    q: 'What are the exact official registration fees for external collegiate participants?',
    a: 'Official default fees are: Hackathon is ₹150; Other Technical Events (Poster Wars, Debugging, Bioforensics, Bio Battlefield, Build, Pitch, Defend, Bio Chaos, Protein Playground) are ₹100; Cultural showcase events (Group Dance, Solo Dance, Ramp Walk, Solo Singing) are ₹99; and Other Non-Technical Events (Mobile Gaming, Adaptune, Connections, Treasure Hunt, Chess, Carrom) are ₹80.',
  },
  {
    id: '4',
    category: 'Registration & Fees',
    q: 'How does payment verification and UPI QR work for external participants?',
    a: 'During checkout, the system generates a dynamic UPI QR code containing your exact calculated total amount and unique order reference. You can scan it using Google Pay, PhonePe, Paytm, or BHIM. After making the transfer, input the 12-digit UPI reference (UTR number) into the verification field to finalize your registration.',
  },
  {
    id: '5',
    category: 'Technical & Hackathons',
    q: 'Can a team include students from different colleges or departments?',
    a: 'Yes. Inter-collegiate and inter-departmental collaborations are welcomed for the Flagship Hackathon and collaborative technical challenges. The registering team lead should submit the squad name and coordinate team attendance.',
  },
  {
    id: '6',
    category: 'Technical & Hackathons',
    q: 'What compute environment or hardware is provided on campus?',
    a: 'SIMATS Computational Biology laboratories are equipped with high-speed internet, workstation setups, and GPU nodes for heavy deep learning workflows. Participants in the Hackathon are encouraged to bring their personal laptops and chargers. Wi-Fi credentials are provided upon desk check-in.',
  },
  {
    id: '7',
    category: 'OD & Certificates',
    q: 'How and when will On-Duty (OD) attendance requisition letters be provided?',
    a: 'Official digital OD letters will be made available directly inside your Participant Portal immediately upon automated QR check-in at the symposium entrance. The OD letter includes your official registration number and the seal of the Department of Computational Biology, SIMATS Engineering.',
  },
  {
    id: '8',
    category: 'OD & Certificates',
    q: 'Will all registered participants receive certificates of participation?',
    a: 'Yes. All registered attendees who check in and participate in their respective challenge slots will receive verified e-certificates of participation. In addition, winners and runners-up will receive physical merit certificates, trophies, and cash citations during the Valedictory Ceremony.',
  },
  {
    id: '9',
    category: 'Campus Logistics',
    q: 'Is accommodation available for outstation collegiate contingents?',
    a: 'Limited campus hostel accommodation can be arranged for outstation collegiate delegations travelling from outside Chennai upon prior request. Please contact the Faculty Convenor Dr. M. Kannan (+91 9940874029) or Student Convenor Kristen (+91 7550262727) at least 5 days in advance.',
  },
];

export default function FaqsPage() {
  const { config } = useConfigStore();
  const { openReviewModal } = useEventSelectionStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [openIndex, setOpenIndex] = useState<string | null>('1');

  const categories = ['All', 'Registration & Fees', 'Technical & Hackathons', 'OD & Certificates', 'Campus Logistics'];

  const filteredFaqs = detailedFaqs.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch =
      item.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.a.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="pt-28 pb-24 page-container transition-colors duration-300">
      {/* Header */}
      <div className="mb-12 pb-6 border-b border-[var(--color-card-border)] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-lime)]" />
            <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
              Support & Knowledge Base
            </span>
          </div>
          <h1 className="font-editorial text-4xl sm:text-6xl text-[var(--color-text-title)] tracking-tight">
            Frequently Asked Questions
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] font-light leading-relaxed mt-2 max-w-xl">
            Everything you need to know about registration tariffs, payment verification, multi-event checklists, On-Duty (OD) letters, and campus logistics.
          </p>
        </div>

        <Button onClick={openReviewModal} variant="primary" size="md" className="gap-2 cursor-pointer">
          <span>Register Now</span>
          <ArrowUpRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-10">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0 custom-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[var(--color-accent-lime)] text-[#060907] font-semibold shadow-sm'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] bg-[var(--color-badge-bg)] border border-[var(--color-card-border)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[var(--color-text-dim)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search FAQs & keywords..."
            className="w-full bg-[var(--color-card)] border border-[var(--color-card-border)] rounded-full pl-10 pr-4 py-2.5 text-xs text-[var(--color-text-title)] placeholder-[var(--color-text-dim)] focus:border-[var(--color-accent-lime)] transition-colors font-mono outline-none"
          />
        </div>
      </div>

      {/* Accordion List */}
      <div className="space-y-4">
        {filteredFaqs.map((faq) => {
          const isOpen = openIndex === faq.id;
          return (
            <div
              key={faq.id}
              className="rounded-3xl border border-[var(--color-card-border)] bg-[var(--color-card)] overflow-hidden transition-all shadow-sm"
            >
              <button
                onClick={() => setOpenIndex(isOpen ? null : faq.id)}
                className="w-full p-6 sm:p-7 text-left flex items-start justify-between gap-4 cursor-pointer hover:bg-[var(--color-badge-bg)]/50 transition-colors"
                aria-expanded={isOpen}
              >
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--color-accent-lime)] block mb-1">
                    {faq.category}
                  </span>
                  <span className="font-editorial text-xl sm:text-2xl text-[var(--color-text-title)]">
                    {faq.q}
                  </span>
                </div>

                <div className="p-2 rounded-full bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] shrink-0 mt-1">
                  <ChevronDown
                    className={`w-4 h-4 text-[var(--color-accent-lime)] transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>

              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                  >
                    <div className="px-6 sm:px-7 pb-6 pt-2 border-t border-[var(--color-card-border)] text-xs sm:text-sm font-mono text-[var(--color-text-muted)] leading-relaxed font-light">
                      {faq.a}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}

        {filteredFaqs.length === 0 && (
          <div className="p-16 text-center rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] text-xs text-[var(--color-text-muted)] font-mono">
            No FAQs found matching &quot;{searchQuery}&quot;. Please contact the convenors directly.
          </div>
        )}
      </div>

      {/* Direct Contact Helpdesk Card */}
      <div className="mt-14 p-8 sm:p-10 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--color-accent-lime)] font-semibold block mb-1">
            Still Have Inquiries?
          </span>
          <h3 className="font-editorial text-2xl sm:text-3xl text-[var(--color-text-title)]">
            Contact the Convenor Liaison Desk
          </h3>
          <p className="text-xs text-[var(--color-text-muted)] font-light mt-1 max-w-xl">
            Our organizing secretariat is available to address collegiate bulk registrations, payment slips, and travel assistance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href={`tel:${config.facultyConvenor.phone}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--color-badge-bg)] hover:bg-[var(--color-card-hover)] border border-[var(--color-card-border)] text-xs font-mono text-[var(--color-text-title)] transition-colors"
          >
            <Phone className="w-3.5 h-3.5 text-[var(--color-accent-lime)]" />
            <span>Faculty (+91 {config.facultyConvenor.phone})</span>
          </a>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--color-accent-lime)] text-[#060907] text-xs font-mono font-semibold transition-colors"
          >
            <span>Campus Map & Form</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
