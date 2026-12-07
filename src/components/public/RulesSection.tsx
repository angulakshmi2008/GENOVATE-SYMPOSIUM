import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowUpRight } from 'lucide-react';
import { SYMPOSIUM_RULES } from '../../data/rulesData';

export default function RulesSection() {
  return (
    <section id="rules" className="py-20 sm:py-24 border-t border-[var(--color-card-border)]">
      <div className="page-container">
        <div className="mb-12 pb-6 border-b border-[var(--color-card-border)] flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-lime)]" />
              <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
                Symposium Protocol
              </span>
            </div>
            <h2 className="font-editorial text-4xl sm:text-5xl text-[var(--color-text-title)] tracking-tight">
              Rules &amp; Regulations
            </h2>
          </div>

          <Link
            to="/rules"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--color-accent-lime)] hover:underline"
          >
            <span>Open Rules Page</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {SYMPOSIUM_RULES.map((group, idx) => (
            <div
              key={group.id}
              className="p-7 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] space-y-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-[var(--color-accent-lime)] uppercase tracking-wider mb-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>0{idx + 1}</span>
                </div>
                <h3 className="font-editorial text-2xl text-[var(--color-text-title)] mb-2">
                  {group.title}
                </h3>
                <p className="text-xs text-[var(--color-text-muted)] font-light leading-relaxed mb-4">
                  {group.subtitle}
                </p>
                <ul className="space-y-2.5 text-xs font-mono text-[var(--color-text-dim)]">
                  {group.items.map((pt, pidx) => (
                    <li key={pidx} className="leading-relaxed">
                      • {pt}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
