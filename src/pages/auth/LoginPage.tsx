import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogIn, AlertCircle, Shield } from 'lucide-react';
import { adminLoginRequest } from '../../lib/api';
import Button from '../../components/ui/Button';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Please enter your organizer email and password.');
      return;
    }

    setLoading(true);
    try {
      await adminLoginRequest(email.trim(), password);
      navigate('/admin/registrations');
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Access denied.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-text-body)] flex items-center justify-center p-6 relative overflow-hidden transition-colors duration-300">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-3 group mb-4">
            <img
              src="/genovate-logo.jpg"
              alt="GENOVATE 2027"
              className="h-10 w-auto object-contain rounded border border-[var(--color-card-border)] bg-black"
            />
            <div className="text-left">
              <span className="font-editorial text-2xl text-[var(--color-text-title)] tracking-tight block">
                GENOVATE <span className="font-editorial-italic text-[var(--color-accent-lime)]">2027</span>
              </span>
              <span className="text-[9px] font-mono text-[var(--color-text-muted)] tracking-widest uppercase block">
                SIMATS Computational Biology
              </span>
            </div>
          </Link>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-[var(--color-accent-lime)] mb-1">
            <Shield className="w-3.5 h-3.5" />
            <span>Protected Access</span>
          </div>
          <h1 className="font-editorial text-3xl text-[var(--color-text-title)]">Organizer Sign In</h1>
        </div>

        {/* Form Card */}
        <div className="p-8 sm:p-10 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] shadow-xl">
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-3 text-red-400 text-xs font-mono">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[var(--color-text-dim)] mb-1.5">
                Organizer Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Authorized admin email"
                className="w-full px-4 py-3 rounded-xl bg-[var(--color-input-bg)] border border-[var(--color-input-border)] text-[var(--color-text-title)] placeholder-[var(--color-text-dim)] text-xs font-mono focus:border-[var(--color-accent-lime)] outline-none transition-colors"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[var(--color-text-dim)] mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-[var(--color-input-bg)] border border-[var(--color-input-border)] text-[var(--color-text-title)] placeholder-[var(--color-text-dim)] text-xs font-mono focus:border-[var(--color-accent-lime)] outline-none transition-colors"
                required
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full justify-center mt-2 gap-2"
              loading={loading}
            >
              <span>Authenticate Organizer</span>
              <LogIn className="w-4 h-4" />
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-[var(--color-card-border)] text-center space-y-2 text-xs font-mono">
            <p className="text-[var(--color-text-dim)]">
              Student / External Participant?
            </p>
            <Link to="/register" className="text-[var(--color-accent-lime)] hover:underline inline-block">
              Sign in with Google via Registration →
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
