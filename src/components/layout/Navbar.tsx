import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ArrowUpRight, Sun, Moon } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import { useEventSelectionStore } from '../../store/eventSelectionStore';
import { fetchCurrentSession } from '../../lib/api';

// Simple, clean navigation structure strictly per specification (No Tracks)
const navItems = [
  { id: 'home', label: 'Home', path: '/' },
  { id: 'about', label: 'About', path: '/about' },
  { id: 'events', label: 'Events', path: '/events' },
  { id: 'schedule', label: 'Schedule', path: '/schedule' },
  { id: 'pricing', label: 'Pricing', path: '/pricing' },
  { id: 'rules', label: 'Rules', path: '/rules' },
  { id: 'faqs', label: 'FAQs', path: '/faqs' },
  { id: 'team', label: 'Team', path: '/#team' },
  { id: 'contact', label: 'Venue & Contact', path: '/contact' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const location = useLocation();
  const navigate = useNavigate();

  const [participantSessionActive, setParticipantSessionActive] = useState(false);
  const { theme, toggleTheme } = useThemeStore();
  const { openReviewModal, selectedEventIds } = useEventSelectionStore();

  useEffect(() => {
    let active = true;
    fetchCurrentSession()
      .then((res) => {
        if (active) {
          setParticipantSessionActive(Boolean(res.authenticated && res.user?.role === 'participant'));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20);

      // Section spy on homepage
      if (location.pathname === '/') {
        const scrollPosition = window.scrollY + 200;
        for (const item of navItems) {
          if (item.path.startsWith('/#')) {
            const anchor = item.path.substring(2);
            const el = document.getElementById(anchor);
            if (el) {
              const top = el.offsetTop;
              const height = el.offsetHeight;
              if (scrollPosition >= top && scrollPosition < top + height) {
                setActiveSection(anchor);
                break;
              }
            }
          }
        }
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  const handleNavClick = (item: typeof navItems[0]) => {
    setMobileOpen(false);
    if (item.path.startsWith('/#')) {
      const anchor = item.path.substring(2);
      if (location.pathname !== '/') {
        navigate(`/#${anchor}`);
        setTimeout(() => {
          const el = document.getElementById(anchor);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      } else {
        const el = document.getElementById(anchor);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          setActiveSection(anchor);
        }
      }
    } else {
      navigate(item.path);
    }
  };

  const isParticipantLoggedIn = participantSessionActive;
  const totalCartCount = selectedEventIds.length;

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'h-16 bg-[var(--color-nav-bg)] backdrop-blur-md border-b border-[var(--color-nav-border)] shadow-sm'
            : 'h-20 bg-transparent'
        }`}
      >
        <nav className="page-container h-full flex items-center justify-between gap-4">
          {/* Brand Identity */}
          <Link to="/" className="flex items-center gap-3 group shrink-0">
            <img
              src="/genovate-logo.jpg"
              alt="GENOVATE 2027 Logo"
              className="h-8 sm:h-9 w-auto max-w-[80px] sm:max-w-[110px] object-contain rounded border border-[var(--color-card-border)] group-hover:border-[var(--color-accent-lime)] transition-colors bg-black"
            />
            <div className="flex flex-col">
              <span className="font-editorial text-xl sm:text-2xl text-[var(--color-text-title)] tracking-tight group-hover:opacity-90 transition-opacity leading-none">
                GENOVATE <span className="font-editorial-italic text-[var(--color-accent-lime)]">2027</span>
              </span>
              <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-[var(--color-text-muted)] hidden xl:block mt-1">
                SIMATS Computational Biology
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-[11px] font-mono tracking-wider">
            {navItems.map((item) => {
              const isPageActive = location.pathname === item.path;
              const isSectionActive = location.pathname === '/' && activeSection === item.id;
              const isActive = isPageActive || isSectionActive;

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item)}
                  className={`transition-colors uppercase py-1 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'text-[var(--color-accent-lime)] font-semibold border-b border-[var(--color-accent-lime)]'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Desktop Right CTAs + Theme Toggle + Primary Register CTA */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="p-2 rounded-full border border-[var(--color-card-border)] bg-[var(--color-badge-bg)] text-[var(--color-text-body)] hover:text-[var(--color-accent-lime)] hover:border-[var(--color-accent-lime)] transition-all cursor-pointer"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              <AnimatePresence mode="wait" initial={false}>
                {theme === 'dark' ? (
                  <motion.div
                    key="sun"
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Sun className="w-4 h-4 text-amber-300" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="moon"
                    initial={{ rotate: 90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Moon className="w-4 h-4 text-emerald-800" />
                  </motion.div>
                )}
              </AnimatePresence>
            </button>

            {isParticipantLoggedIn ? (
              <Link
                to="/participant"
                className="px-4 py-2 rounded-full bg-[var(--color-badge-bg)] hover:bg-[var(--color-card-hover)] border border-[var(--color-card-border)] text-xs font-mono text-[var(--color-text-title)] transition-colors"
              >
                Participant Portal →
              </Link>
            ) : (
              <>
                <Link
                  to="/participant-login"
                  className="px-2.5 py-1.5 text-xs font-mono uppercase text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] transition-colors whitespace-nowrap"
                >
                  Participant Login
                </Link>
                {/* Prominent Register CTA */}
                <button
                  type="button"
                  onClick={openReviewModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--color-accent-lime)] hover:bg-[var(--color-accent-hover)] text-[#060907] text-xs font-mono font-semibold uppercase tracking-wider transition-all duration-300 shadow-sm cursor-pointer active:scale-95"
                >
                  <span>Register</span>
                  {totalCartCount > 0 ? (
                    <span className="px-1.5 py-0.2 rounded-full bg-[#060907] text-[var(--color-accent-lime)] text-[10px]">
                      {totalCartCount}
                    </span>
                  ) : (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  )}
                </button>
              </>
            )}
          </div>

          {/* Mobile Right Controls: Theme Toggle + Menu */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="p-2 rounded-lg border border-[var(--color-card-border)] bg-[var(--color-badge-bg)] text-[var(--color-text-body)] cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-emerald-800" />
              )}
            </button>

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 rounded-lg border border-[var(--color-card-border)] bg-[var(--color-badge-bg)] text-[var(--color-text-title)] cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="fixed inset-x-0 top-16 z-30 bg-[var(--color-canvas)] border-b border-[var(--color-card-border)] p-6 shadow-2xl lg:hidden max-h-[85vh] overflow-y-auto custom-scrollbar"
          >
            <div className="flex flex-col gap-3 text-xs font-mono uppercase tracking-wider">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item)}
                  className="py-2.5 text-left text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] border-b border-[var(--color-card-border)] cursor-pointer"
                >
                  {item.label}
                </button>
              ))}

              <div className="pt-3 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openReviewModal();
                  }}
                  className="w-full py-3 rounded-xl bg-[var(--color-accent-lime)] text-[#060907] font-semibold text-center text-xs tracking-wider uppercase shadow-sm cursor-pointer"
                >
                  Register for Symposium {totalCartCount > 0 ? `(${totalCartCount})` : ''}
                </button>
                <Link
                  to={isParticipantLoggedIn ? '/participant' : '/participant-login'}
                  onClick={() => setMobileOpen(false)}
                  className="w-full py-2.5 rounded-xl border border-[var(--color-card-border)] bg-[var(--color-badge-bg)] text-[var(--color-text-title)] text-center text-xs"
                >
                  {isParticipantLoggedIn ? 'Participant Portal' : 'Participant Login'}
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
