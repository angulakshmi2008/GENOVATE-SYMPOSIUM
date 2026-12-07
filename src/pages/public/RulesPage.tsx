import { Link } from 'react-router-dom';
import { ShieldCheck, Terminal, Palette, ArrowUpRight } from 'lucide-react';
import { SYMPOSIUM_RULES } from '../../data/rulesData';
import Button from '../../components/ui/Button';

export default function RulesPage() {
  const iconMap = {
    technical: Terminal,
    non_technical: Palette,
    general: ShieldCheck,
  };

  return (
    <div className="pt-28 pb-24 page-container transition-colors duration-300">
      {/* Header */}
      <div className="mb-12 pb-6 border-b border-[var(--color-card-border)] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-lime)]" />
            <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
              Symposium Protocol
            </span>
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[var(--color-text-title)] tracking-tight">
            Rules &amp; Regulations
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] font-light leading-relaxed mt-2 max-w-xl">
            Official rules separated by Technical Events, Non-Technical Events, and General Symposium Guidelines.
          </p>
        </div>

        <Button as={Link} to="/register" variant="primary" size="md" className="gap-2">
          <span>Proceed to Registration</span>
          <ArrowUpRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Three Structured Rule Categories Ready for Official Content */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
        {SYMPOSIUM_RULES.map((group, idx) => {
          const Icon = iconMap[group.id];
          return (
            <div
              key={group.id}
              className="p-8 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] flex flex-col justify-between space-y-6"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-[var(--color-card-border)]">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-[var(--color-accent-lime)]/15 text-[var(--color-accent-lime)]">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-accent-lime)]">
                      Section 0{idx + 1}
                    </span>
                  </div>
                </div>

                <div>
                  <h2 className="font-editorial text-2xl sm:text-3xl text-[var(--color-text-title)]">
                    {group.title}
                  </h2>
                  <p className="text-xs text-[var(--color-text-muted)] font-light mt-1">
                    {group.subtitle}
                  </p>
                </div>

                <ul className="space-y-3 text-xs font-mono text-[var(--color-text-body)] pt-2">
                  {group.items.map((item, itemIdx) => (
                    <li key={itemIdx} className="leading-relaxed text-[var(--color-text-muted)]">
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[var(--color-card-border)] text-[11px] font-mono text-[var(--color-text-dim)]">
                SIMATS Engineering • Computational Biology
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
