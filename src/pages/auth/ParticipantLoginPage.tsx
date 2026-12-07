import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, AlertCircle, CheckCircle2, Mail, KeyRound, ArrowRight } from 'lucide-react';
import {
  fetchCurrentSession,
  fetchPublicConfig,
  requestParticipantOtp,
  verifyParticipantOtp,
  type PublicConfigResponse,
} from '../../lib/api';
import Button from '../../components/ui/Button';

function formatParticipantAuthError(code: string): string {
  switch (code) {
    case 'access_denied':
      return 'Google verification was cancelled. Please click Continue with Google to try again.';
    case 'INVALID_CLIENT_SECRET':
      return 'Server Google OAuth client secret mismatch. Please contact the organizer or verify GOOGLE_CLIENT_SECRET.';
    case 'INVALID_GRANT':
      return 'Authorization session expired. Please click Continue with Google again.';
    case 'REDIRECT_URI_MISMATCH':
      return 'Google OAuth redirect URI mismatch in server configuration.';
    case 'INVALID_STATE':
      return 'Google Sign-In session expired or mismatched. Please click Continue with Google to try again.';
    default:
      return 'Unable to verify your Google account right now. Please try again.';
  }
}

export default function ParticipantLoginPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [publicConfig, setPublicConfig] = useState<PublicConfigResponse | null>(null);
  const [emailOtpConfigured, setEmailOtpConfigured] = useState(false);

  const [email, setEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleRedirecting, setGoogleRedirecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const authErr = params.get('authError');
    if (authErr) {
      window.history.replaceState({}, '', window.location.pathname);
      setError(formatParticipantAuthError(authErr));
    }

    (async () => {
      try {
        const [cfg, sess] = await Promise.all([fetchPublicConfig(), fetchCurrentSession()]);
        if (!active) return;
        setPublicConfig(cfg);
        setEmailOtpConfigured(Boolean(sess.emailOtpConfigured));
        if (sess.authenticated && sess.user?.role === 'participant') {
          navigate('/participant', { replace: true });
          return;
        }
      } catch {
        // Non-fatal fallback
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [navigate]);

  const handleGoogleLogin = () => {
    setError(null);
    setNotice(null);
    setGoogleRedirecting(true);
    window.location.assign('/api/auth/google?next=/participant');
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const res = await requestParticipantOtp(email.trim());
      setOtpSent(true);
      setNotice(res.message);
    } catch (err: any) {
      setError(err?.message || 'Could not send email verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await verifyParticipantOtp(email.trim(), otpCode.trim());
      navigate('/participant', { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const googleReady = Boolean(
    publicConfig?.googleClientId &&
      publicConfig.readiness.authSecretConfigured &&
      publicConfig.readiness.googleOAuthRedirectConfigured
  );

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-text-body)] flex flex-col justify-between p-6 transition-colors duration-300">
      <div className="max-w-lg w-full mx-auto pt-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-mono text-[var(--color-text-muted)] hover:text-[var(--color-accent-lime)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to GENOVATE Website</span>
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg mx-auto my-auto py-8"
      >
        {/* Minimal Brand Header */}
        <div className="text-center mb-8 space-y-2">
          <Link to="/" className="inline-flex items-center gap-3 mb-2">
            <img
              src="/genovate-logo.jpg"
              alt="GENOVATE 2027"
              className="h-10 w-auto object-contain rounded border border-[var(--color-card-border)] bg-black"
            />
            <span className="font-editorial text-2xl text-[var(--color-text-title)] tracking-tight">
              GENOVATE <span className="font-editorial-italic text-[var(--color-accent-lime)]">2027</span>
            </span>
          </Link>
          <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-accent-lime)] block">
            Participant Portal
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[var(--color-text-title)]">
            Participant Login
          </h1>
          <p className="text-xs sm:text-sm text-[var(--color-text-muted)] font-light">
            Verify ownership of your registered email to view your registration status, events, and updates. No password required.
          </p>
        </div>

        <div className="p-6 sm:p-8 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] shadow-xl space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-3 text-red-400 text-xs font-mono">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="p-4 rounded-xl bg-[var(--color-accent-lime)]/10 border border-[var(--color-accent-lime)]/30 flex items-start gap-3 text-[var(--color-accent-lime)] text-xs font-mono">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {loading ? (
            <p className="text-center text-xs font-mono text-[var(--color-text-muted)] py-6">
              Checking verification options...
            </p>
          ) : (
            <>
              {/* Registered Google Account Verification */}
              <div className="space-y-3">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-text-muted)] block">
                  Verify with Registered Google Account
                </span>

                {googleReady ? (
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={googleRedirecting || submitting}
                    className="w-full inline-flex items-center justify-center gap-3 px-6 py-3 rounded-full bg-white text-[#1f1f1f] hover:bg-gray-100 border border-gray-200 font-sans font-medium text-sm shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                      />
                    </svg>
                    <span>{googleRedirecting ? 'Redirecting to Google...' : 'Continue with Google'}</span>
                  </button>
                ) : (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono">
                    Google OAuth is not configured on the server yet.
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 text-[11px] font-mono text-[var(--color-text-dim)]">
                <div className="flex-1 h-px bg-[var(--color-card-border)]" />
                <span>OR EMAIL VERIFICATION CODE</span>
                <div className="flex-1 h-px bg-[var(--color-card-border)]" />
              </div>

              {/* Passwordless Email OTP Flow */}
              {!otpSent ? (
                <form onSubmit={handleRequestOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-[var(--color-text-dim)] mb-1.5">
                      Registered Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[var(--color-text-dim)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-[var(--color-input-bg)] border border-[var(--color-input-border)] text-[var(--color-text-title)] placeholder-[var(--color-text-dim)] text-xs font-mono focus:border-[var(--color-accent-lime)] outline-none"
                        required
                      />
                    </div>
                  </div>

                  {!emailOtpConfigured && (
                    <p className="text-[11px] font-mono text-[var(--color-text-dim)] leading-relaxed">
                      Email OTP delivery requires <code>RESEND_API_KEY</code> on the server. Use <strong>Continue with Google</strong> above with your registered Google email for instant verified access.
                    </p>
                  )}

                  <Button
                    type="submit"
                    variant="dark"
                    size="md"
                    className="w-full justify-center gap-2"
                    loading={submitting}
                    disabled={!emailOtpConfigured}
                  >
                    <span>Send 6-Digit Verification Code</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-[var(--color-text-dim)] mb-1.5">
                      6-Digit Code Sent to {email}
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[var(--color-text-dim)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="\d{6}"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-[var(--color-input-bg)] border border-[var(--color-input-border)] text-[var(--color-text-title)] tracking-widest text-sm font-mono focus:border-[var(--color-accent-lime)] outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setOtpSent(false);
                        setOtpCode('');
                        setError(null);
                      }}
                    >
                      Change Email
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      className="flex-1 justify-center gap-2"
                      loading={submitting}
                    >
                      <span>Verify &amp; Open Portal</span>
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </form>
              )}
            </>
          )}

          <div className="pt-4 border-t border-[var(--color-card-border)] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-mono">
            <span className="text-[var(--color-text-dim)]">Not registered yet?</span>
            <Link to="/register" className="text-[var(--color-accent-lime)] hover:underline">
              Register for GENOVATE 2027 →
            </Link>
          </div>
        </div>
      </motion.div>

      <div className="text-center text-[11px] font-mono text-[var(--color-text-dim)] pb-2">
        GENOVATE 2027 • SIMATS Engineering • Department of Computational Biology
      </div>
    </div>
  );
}
