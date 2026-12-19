import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import Button from '../../components/ui/Button';

export default function PrivacyPage() {
  return (
    <div className="pt-28 pb-24 page-container transition-colors duration-300">
      <div className="mb-12 pb-6 border-b border-[var(--color-card-border)] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-lime)]" />
            <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
              Symposium Policy
            </span>
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[var(--color-text-title)] tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] font-light leading-relaxed mt-2 max-w-xl">
            How GENOVATE 2027 collects and uses participant registration and Google Sign-In information.
          </p>
        </div>

        <Button as={Link} to="/" variant="outline" size="md" className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Button>
      </div>

      <div className="max-w-3xl p-8 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] space-y-6">
        <div className="flex items-center gap-2.5 pb-4 border-b border-[var(--color-card-border)]">
          <div className="p-2 rounded-xl bg-[var(--color-accent-lime)]/15 text-[var(--color-accent-lime)]">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-accent-lime)]">
            GENOVATE 2027 • SIMATS Engineering
          </span>
        </div>

        <div className="space-y-4 text-sm text-[var(--color-text-muted)] font-light leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="font-editorial text-xl text-[var(--color-text-title)]">1. Information We Collect</h2>
            <p>
              When you sign in with Google, GENOVATE 2027 receives only your name and email address to verify your identity during registration and grant access to your Participant Dashboard. When you submit a registration, we store your participant details, selected events, team members (if applicable), UTR reference, and uploaded payment screenshot.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-editorial text-xl text-[var(--color-text-title)]">2. How Information Is Used</h2>
            <p>
              Your data is used strictly by symposium organizers to verify registration fees, confirm event participation, coordinate attendance, and display your registration status in the Participant Portal. We do not sell, rent, or share participant data for advertising.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-editorial text-xl text-[var(--color-text-title)]">3. Session &amp; Data Protection</h2>
            <p>
              Authentication sessions are stored in HTTP-only signed cookies. Registration access is restricted strictly to the authenticated participant&apos;s verified email address and authorized symposium administrators.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-editorial text-xl text-[var(--color-text-title)]">4. Contact</h2>
            <p>
              For questions regarding your registration records or data privacy, contact the GENOVATE 2027 organizing team through the{' '}
              <Link to="/contact" className="text-[var(--color-accent-lime)] hover:underline">
                Venue &amp; Contact
              </Link>{' '}
              page.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
