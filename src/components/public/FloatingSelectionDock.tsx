import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, ArrowRight, X, Sparkles } from 'lucide-react';
import { useEventSelectionStore } from '../../store/eventSelectionStore';

export default function FloatingSelectionDock() {
  const {
    selectedEventIds,
    participantType,
    clearSelection,
    openReviewModal,
    getTotalAmount,
  } = useEventSelectionStore();

  const totalCount = selectedEventIds.length;
  if (totalCount === 0) return null;

  const totalFee = getTotalAmount();
  const isInternal = participantType === 'internal';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 80, opacity: 0, scale: 0.95 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 80, opacity: 0, scale: 0.95 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="fixed bottom-6 inset-x-4 sm:inset-x-auto sm:right-8 sm:left-auto z-40 max-w-xl mx-auto sm:mx-0"
      >
        <div className="p-3 sm:p-3.5 rounded-full bg-[var(--color-card)]/95 backdrop-blur-xl border border-[var(--color-card-border-hover)] shadow-2xl flex items-center justify-between gap-3 text-xs font-mono">
          {/* Badge & Count */}
          <div className="flex items-center gap-3 pl-2 sm:pl-3">
            <div className="w-8 h-8 rounded-full bg-[var(--color-accent-lime)] text-[#060907] font-bold flex items-center justify-center shrink-0">
              {totalCount}
            </div>

            <div className="flex flex-col">
              <span className="font-semibold text-[var(--color-text-title)] uppercase tracking-wider text-[11px] sm:text-xs">
                {totalCount} {totalCount === 1 ? 'Slot Selected' : 'Slots Selected'}
              </span>
              <span className="text-[10px] text-[var(--color-text-muted)]">
                {isInternal ? (
                  <span className="text-[var(--color-accent-lime)]">SIMATS Internal Pass (Free)</span>
                ) : (
                  <>
                    Total Tariff:{' '}
                    <strong className="text-[var(--color-accent-lime)] font-bold text-xs">
                      ₹{totalFee}
                    </strong>
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex items-center gap-2">
            <button
              onClick={clearSelection}
              className="p-2 rounded-full text-[var(--color-text-dim)] hover:text-red-400 hover:bg-white/5 transition-colors cursor-pointer"
              title="Clear all selections"
              aria-label="Clear all selections"
            >
              <X className="w-4 h-4" />
            </button>

            <button
              onClick={openReviewModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--color-accent-lime)] hover:bg-[var(--color-accent-hover)] text-[#060907] font-semibold text-xs uppercase tracking-wider transition-all duration-200 cursor-pointer shadow-sm active:scale-95"
            >
              <span>Review Registration</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
