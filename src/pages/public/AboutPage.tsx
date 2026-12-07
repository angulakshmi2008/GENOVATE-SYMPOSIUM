import { Link } from 'react-router-dom';
import { ArrowUpRight, Sparkles, Award, Building, Users } from 'lucide-react';
import { useConfigStore } from '../../store';
import Button from '../../components/ui/Button';

export default function AboutPage() {
  const { config, events } = useConfigStore();

  return (
    <div className="pt-28 pb-24 transition-colors duration-300">
      <div className="page-container">
        {/* Header */}
        <div className="mb-12 pb-6 border-b border-[var(--color-card-border)] flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-lime)]" />
              <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
                Symposium Profile
              </span>
            </div>
            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl text-[var(--color-text-title)] tracking-tight">
              About GENOVATE 2027
            </h1>
            <p className="text-sm sm:text-base text-[var(--color-text-muted)] font-light leading-relaxed mt-2 max-w-2xl font-sans">
              National Technical Symposium organized by the Department of Computational Biology, SIMATS Engineering.
            </p>
          </div>

          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[var(--color-accent-lime)] text-[#060907] text-xs font-mono font-semibold transition-all shadow-sm"
          >
            <span>Browse {events.length} Events</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Editorial Vision & Pillars Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center mb-14">
          <div className="space-y-6">
            <h2 className="font-editorial text-3xl sm:text-4xl text-[var(--color-text-title)] leading-snug">
              Bridging Molecular Biology with Computational & Machine Intelligence
            </h2>

            <p className="text-sm sm:text-base text-[var(--color-text-muted)] font-light leading-relaxed font-sans">
              GENOVATE 2027 serves as an academic convergence for undergraduate scholars, postgraduate researchers, and inter-collegiate teams to examine biomolecular simulations, algorithmic genomics, and digital diagnostics.
            </p>

            <p className="text-sm sm:text-base text-[var(--color-text-muted)] font-light leading-relaxed font-sans">
              Hosted at SIMATS Engineering, Saveetha Institute of Medical and Technical Sciences, the symposium brings together technical challenges, workshops, and non-technical competitions across computational life sciences.
            </p>
          </div>

          {/* Key Facts Cards */}
          <div className="space-y-4">
            <div className="p-6 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] flex items-center justify-between">
              <div>
                <span className="font-editorial text-3xl text-[var(--color-text-title)] block">{events.length} Events</span>
                <span className="text-xs font-mono text-[var(--color-text-muted)] mt-1 block uppercase">
                  Technical &amp; Non-Technical Events
                </span>
              </div>
              <Sparkles className="w-5 h-5 text-[var(--color-accent-lime)] opacity-60" />
            </div>

            <div className="p-6 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] flex items-center justify-between">
              <div>
                <span className="font-editorial text-3xl text-[var(--color-text-title)] block">Feb 2027</span>
                <span className="text-xs font-mono text-[var(--color-text-muted)] mt-1 block uppercase">
                  First Week • SIMATS Engineering
                </span>
              </div>
              <Building className="w-5 h-5 text-[var(--color-accent-lime)] opacity-60" />
            </div>
          </div>
        </div>

        {/* Convenor Desk Strip */}
        <div className="p-8 sm:p-10 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--color-accent-lime)] font-semibold block">
              Leadership & Coordination
            </span>
            <h3 className="font-editorial text-2xl sm:text-3xl text-[var(--color-text-title)]">
              Organizing Secretariat
            </h3>
            <p className="text-xs text-[var(--color-text-muted)] font-light font-sans max-w-xl">
              Faculty Convenor {config.facultyConvenor.name} (+91 {config.facultyConvenor.phone}) & Student Convenor {config.studentConvenor.name} (+91 {config.studentConvenor.phone}).
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Button as={Link} to="/contact" variant="primary" size="md">
              Venue & Contact Desk →
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
