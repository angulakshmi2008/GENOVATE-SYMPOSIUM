import { Link } from 'react-router-dom';
import { useConfigStore } from '../../store';

export default function Footer() {
  const { config } = useConfigStore();

  return (
    <footer className="bg-[var(--color-canvas)] border-t border-[var(--color-card-border)] text-[var(--color-text-muted)] py-16 text-xs font-mono transition-colors duration-300">
      <div className="page-container space-y-12">
        {/* Top Strip: Brand & Mission */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-8 pb-12 border-b border-[var(--color-card-border)]">
          <div className="space-y-3 max-w-lg">
            <div className="flex items-center gap-3">
              <img
                src="/genovate-logo.jpg"
                alt="GENOVATE 2027 Logo"
                className="h-10 w-auto max-w-[120px] object-contain rounded border border-[var(--color-card-border)] bg-black"
              />
              <span className="font-editorial text-2xl text-[var(--color-text-title)]">
                GENOVATE <span className="font-editorial-italic text-[var(--color-accent-lime)]">2027</span>
              </span>
            </div>
            <p className="text-[var(--color-text-muted)] font-sans font-light leading-relaxed text-xs">
              National Symposium on Computational Biology & Bioinformatics. Organized by the Department of Computational Biology, SIMATS Engineering, Saveetha Institute of Medical and Technical Sciences.
            </p>
          </div>

          {/* Convenors Desk */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 text-[11px]">
            <div>
              <span className="text-[var(--color-text-dim)] uppercase tracking-wider block mb-1">
                Faculty Convenor
              </span>
              <p className="text-[var(--color-text-title)] font-medium">{config.facultyConvenor.name}</p>
              <a
                href={`tel:${config.facultyConvenor.phone}`}
                className="text-[var(--color-accent-lime)] hover:underline inline-block mt-0.5"
              >
                +91 {config.facultyConvenor.phone}
              </a>
            </div>

            <div>
              <span className="text-[var(--color-text-dim)] uppercase tracking-wider block mb-1">
                Student Convenor
              </span>
              <p className="text-[var(--color-text-title)] font-medium">{config.studentConvenor.name}</p>
              <a
                href={`tel:${config.studentConvenor.phone}`}
                className="text-[var(--color-accent-lime)] hover:underline inline-block mt-0.5"
              >
                +91 {config.studentConvenor.phone}
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Strip: Navigation & Legal */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[var(--color-text-dim)]">
          <div className="flex flex-wrap gap-5 text-[var(--color-text-muted)]">
            <Link to="/" className="hover:text-[var(--color-text-title)] transition-colors">Overview</Link>
            <Link to="/events" className="hover:text-[var(--color-text-title)] transition-colors">Symposium Events</Link>
            <Link to="/schedule" className="hover:text-[var(--color-text-title)] transition-colors">Schedule</Link>
            <Link to="/rules" className="hover:text-[var(--color-text-title)] transition-colors">Rules</Link>
            <Link to="/faqs" className="hover:text-[var(--color-text-title)] transition-colors">FAQs</Link>
            <Link to="/contact" className="hover:text-[var(--color-text-title)] transition-colors">Venue & Map</Link>
            <Link to="/register" className="text-[var(--color-accent-lime)] hover:underline">Participant Registration</Link>
            <Link to="/participant-login" className="hover:text-[var(--color-text-title)] transition-colors">Participant Login</Link>
            <Link to="/login" className="hover:text-[var(--color-text-title)] transition-colors">Organizer Login</Link>
            <Link to="/privacy" className="hover:text-[var(--color-text-title)] transition-colors">Privacy</Link>
          </div>

          <div className="text-[var(--color-text-dim)]">
            © {config.year} SIMATS Engineering • Computational Biology.
          </div>
        </div>
      </div>
    </footer>
  );
}
