import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Volume2,
  VolumeX,
  ArrowRight,
  ArrowLeft,
  Check,
  Plus,
  Minus,
  ChevronDown,
  ShieldCheck,
  AlertCircle,
  UploadCloud,
  Clock,
  ExternalLink,
  Users,
  User,
  LogOut,
  CheckCircle2,
  FileImage,
} from 'lucide-react';
import { useConfigStore } from '../../store';
import { useEventSelectionStore } from '../../store/eventSelectionStore';
import { getItemMetadata, resolveItemFee } from '../../data/pricingData';
import { SYMPOSIUM_RULES } from '../../data/rulesData';
import { formatEventScheduleLabel } from '../../lib/dateUtils';
import {
  authenticateWithGoogle,
  fetchCurrentSession,
  fetchPublicConfig,
  logoutRequest,
  mapPublicEventsToStore,
  submitRegistrationRequest,
  type AuthenticatedUser,
  type ExistingRegistrationSummary,
  type PublicConfigResponse,
} from '../../lib/api';
import { useAmbientAudio } from '../../hooks/useAmbientAudio';
import Button from '../../components/ui/Button';

type StepKey = 'welcome' | 'auth' | 'events' | 'rules' | 'details' | 'payment' | 'pending';

const STEPS: Array<{ key: StepKey; label: string }> = [
  { key: 'welcome', label: 'Welcome' },
  { key: 'auth', label: 'Google Sign-in' },
  { key: 'events', label: 'Events' },
  { key: 'rules', label: 'Rules' },
  { key: 'details', label: 'Details' },
  { key: 'payment', label: 'Payment' },
  { key: 'pending', label: 'Pending' },
];

interface TeamMemberDraft {
  name: string;
  email: string;
  phone: string;
}

interface TeamEventDraft {
  teamName: string;
  members: TeamMemberDraft[];
}

declare global {
  interface Window {
    google?: any;
  }
}

function formatAuthErrorMessage(code: string): string {
  switch (code) {
    case 'access_denied':
      return 'Google Sign-In was cancelled before completing authorization. Click Continue with Google to try again.';
    case 'INVALID_CLIENT_SECRET':
      return 'Google rejected the server OAuth client configuration (invalid client secret). Please verify GOOGLE_CLIENT_SECRET matches GOOGLE_CLIENT_ID in your server environment.';
    case 'INVALID_GRANT':
      return 'Your Google authorization code expired or was already used. Please click Continue with Google to sign in again.';
    case 'REDIRECT_URI_MISMATCH':
      return 'Google OAuth redirect URI did not match the authorized callback URL configured in Google Cloud Console.';
    case 'INVALID_STATE':
      return 'Google Sign-In session expired or mismatched. Please click Continue with Google to try again.';
    case 'NO_ID_TOKEN':
    case 'INVALID_ID_TOKEN':
      return 'Google did not return a valid verified identity token. Please try signing in again.';
    case 'GOOGLE_CLIENT_SECRET_MISSING':
    case 'OAUTH_NOT_CONFIGURED':
    case 'AUTH_NOT_CONFIGURED':
      return 'Server Google OAuth configuration is incomplete.';
    default:
      return 'Unable to complete Google Sign-In callback. Please try again.';
  }
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { events, setEvents } = useConfigStore();
  const {
    selectedEventIds,
    toggleEvent,
    pruneDisabledEvents,
    clearSelection,
  } = useEventSelectionStore();
  const { isPlaying: musicPlaying, toggleMusic } = useAmbientAudio();

  const [step, setStep] = useState<StepKey>('welcome');
  const [error, setError] = useState<string | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [readingScreenshot, setReadingScreenshot] = useState(false);

  // Server config & session state
  const [publicConfig, setPublicConfig] = useState<PublicConfigResponse | null>(null);
  const [authUser, setAuthUser] = useState<AuthenticatedUser | null>(null);
  const [existingReg, setExistingReg] = useState<ExistingRegistrationSummary | null>(null);
  const googleButtonRef = useRef<HTMLDivElement>(null);

  // Step 3: Events UI state
  const [eventCategoryTab, setEventCategoryTab] = useState<'technical' | 'non_technical'>('technical');
  const [expandedRuleEventId, setExpandedRuleEventId] = useState<string | null>(null);

  // Step 4: Rules acceptance
  const [openRuleGroup, setOpenRuleGroup] = useState<string | null>('technical');
  const [rulesAccepted, setRulesAccepted] = useState(false);

  // Step 5: Details state
  const [participantType, setParticipantType] = useState<'internal' | 'external'>('external');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [internalRegNo, setInternalRegNo] = useState('');
  const [teamDrafts, setTeamDrafts] = useState<Record<string, TeamEventDraft>>({});

  // Step 6: Payment state
  const [utr, setUtr] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<{
    fileName: string;
    mimeType: 'image/png' | 'image/jpeg' | 'image/jpg' | 'image/webp';
    base64Data: string;
  } | null>(null);

  // Step 7: Submitted result + redirect countdown
  const [submittedResult, setSubmittedResult] = useState<{
    registrationRef: string;
    status: string;
    totalAmount: number;
    utr: string | null;
    events: Array<{ itemId: string; itemTitle: string; feeAmount: number }>;
  } | null>(null);
  const [redirectCountdown, setRedirectCountdown] = useState<number>(4);

  useEffect(() => {
    if (step !== 'pending' || !submittedResult) return;
    setRedirectCountdown(4);
    const interval = setInterval(() => {
      setRedirectCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    const timer = setTimeout(() => {
      navigate('/participant', { replace: true });
    }, 4000);
    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [step, submittedResult, navigate]);

  // Load config & current session
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const requestedStep = params.get('step');
    const authErr = params.get('authError');
    if (requestedStep || authErr) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    if (authErr) {
      setError(formatAuthErrorMessage(authErr));
      setStep('auth');
    }

    (async () => {
      try {
        const [cfg, sess] = await Promise.all([fetchPublicConfig(), fetchCurrentSession()]);
        if (!active) return;
        setPublicConfig(cfg);
        if (cfg?.events && cfg.events.length > 0) {
          const mapped = mapPublicEventsToStore(cfg.events, useConfigStore.getState().events);
          setEvents(mapped);
          pruneDisabledEvents(mapped.filter((e) => e.registrationEnabled).map((e) => e.id));
        }
        if (sess.authenticated && sess.user) {
          setAuthUser(sess.user);
          setFullName((prev) => prev || sess.user!.name);
          if (sess.existingRegistration) {
            setExistingReg(sess.existingRegistration);
            setStep('auth');
          } else if (requestedStep === 'events') {
            setStep('events');
          }
        } else if (requestedStep === 'auth') {
          setStep('auth');
        }
      } catch {
        // Handled cleanly via null publicConfig notice
      } finally {
        if (active) setLoadingConfig(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Render Google Identity Services button when redirect secret is absent (fallback mode)
  useEffect(() => {
    if (step !== 'auth' || authUser) return;
    if (
      !publicConfig?.googleClientId ||
      !publicConfig.readiness.authSecretConfigured ||
      publicConfig.readiness.googleOAuthRedirectConfigured
    ) {
      return;
    }

    const clientId = publicConfig.googleClientId;

    const initGoogleButton = () => {
      if (!window.google?.accounts?.id || !googleButtonRef.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response: { credential?: string }) => {
          if (!response.credential) {
            setError('Google sign-in returned no credential token.');
            return;
          }
          setError(null);
          setSubmitting(true);
          try {
            const authRes = await authenticateWithGoogle(response.credential);
            setAuthUser(authRes.user);
            setFullName((prev) => prev || authRes.user.name);
            if (authRes.existingRegistration) {
              setExistingReg(authRes.existingRegistration);
            } else {
              setStep('events');
            }
          } catch (err: any) {
            setError(err?.message || 'Google sign-in failed.');
          } finally {
            setSubmitting(false);
          }
        },
      });
      googleButtonRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: 'filled_black',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: 300,
      });
    };

    if (window.google?.accounts?.id) {
      initGoogleButton();
      return;
    }

    const existingScript = document.getElementById('google-gsi-client') as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener('load', initGoogleButton);
      return () => existingScript.removeEventListener('load', initGoogleButton);
    }

    const script = document.createElement('script');
    script.id = 'google-gsi-client';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.addEventListener('load', initGoogleButton);
    document.head.appendChild(script);
    return () => script.removeEventListener('load', initGoogleButton);
  }, [step, authUser, publicConfig]);

  const handleContinueWithGoogle = () => {
    setError(null);
    if (publicConfig?.readiness.googleOAuthRedirectConfigured) {
      setSubmitting(true);
      window.location.assign('/api/auth/google');
      return;
    }
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
      return;
    }
    setError('Google Sign-In could not initialize. Please refresh or check browser tracking settings.');
  };

  // Synchronize team drafts whenever selected events change
  const enabledEvents = events.filter((e) => e.registrationEnabled !== false);
  const allSelectedIds = selectedEventIds.filter((id) => enabledEvents.some((e) => e.id === id));
  useEffect(() => {
    setTeamDrafts((prev) => {
      const next: Record<string, TeamEventDraft> = {};
      for (const id of allSelectedIds) {
        const ev = events.find((e) => e.id === id) || null;
        const meta = getItemMetadata(id, ev);
        if (meta.isTeam) {
          const minAdditional = Math.max(0, meta.minTeamMembers - 1);
          const existing = prev[id];
          if (existing) {
            const members = [...existing.members];
            while (members.length < minAdditional) {
              members.push({ name: '', email: '', phone: '' });
            }
            next[id] = { teamName: existing.teamName, members };
          } else {
            next[id] = {
              teamName: '',
              members: Array.from({ length: minAdditional }, () => ({ name: '', email: '', phone: '' })),
            };
          }
        }
      }
      return next;
    });
  }, [selectedEventIds, events]);

  const technicalEvents = enabledEvents.filter(
    (e) => getItemMetadata(e.id, e).classification === 'technical'
  );
  const nonTechnicalEvents = enabledEvents.filter(
    (e) => getItemMetadata(e.id, e).classification === 'non_technical'
  );

  // Running total (shows external tariff in Events step; applies Internal waiver if selected in Details)
  const rawEventsTotal = allSelectedIds.reduce(
    (sum, id) => sum + resolveItemFee(id, false, events.find((e) => e.id === id) || null).fee,
    0
  );
  const isInternal = participantType === 'internal';
  const finalPayableAmount = isInternal ? 0 : rawEventsTotal;
  const normalizedUtr = utr.trim().toUpperCase().replace(/\s+/g, '');
  const isUtrValid = /^[A-Z0-9\-_]{6,40}$/.test(normalizedUtr);
  const isPaymentReady =
    finalPayableAmount === 0 || (isUtrValid && Boolean(screenshotFile?.base64Data));

  const stepIndex = STEPS.findIndex((s) => s.key === step);

  const handleGoogleSignOut = async () => {
    await logoutRequest();
    setAuthUser(null);
    setExistingReg(null);
    setError(null);
  };

  const handleNextFromEvents = () => {
    setError(null);
    if (allSelectedIds.length === 0) {
      setError('Please select at least one event to continue.');
      return;
    }
    setStep('rules');
  };

  const handleNextFromRules = () => {
    setError(null);
    if (!rulesAccepted) {
      setError('You must tick the box confirming that you have read and agree to the event rules and regulations.');
      return;
    }
    setStep('details');
  };

  const handleNextFromDetails = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    if (!/^[0-9+\-\s()]{8,20}$/.test(phone.trim())) {
      setError('Please enter a valid phone number.');
      return;
    }

    if (isInternal) {
      const regNo = internalRegNo.trim();
      if (!regNo) {
        setError('Please enter your college registration number.');
        return;
      }
      const pattern = publicConfig?.settings.internalRegnoRegex || '^[A-Za-z0-9\\-\\/]{6,20}$';
      if (!new RegExp(pattern).test(regNo)) {
        setError('College registration number format does not match institutional requirements.');
        return;
      }
    } else {
      if (collegeName.trim().length < 3) {
        setError('Please enter your college / institution name.');
        return;
      }
    }

    // Validate team details for team events
    for (const id of allSelectedIds) {
      const ev = events.find((item) => item.id === id) || null;
      const meta = getItemMetadata(id, ev);
      if (meta.isTeam) {
        const draft = teamDrafts[id];
        const title = ev?.title || id;
        if (!draft || draft.teamName.trim().length < 2) {
          setError(`Please enter a team name for ${title}.`);
          return;
        }
        const filledMembers = draft.members.filter((m) => m.name.trim().length >= 2);
        const totalTeamCount = 1 + filledMembers.length;
        if (totalTeamCount < meta.minTeamMembers || totalTeamCount > meta.maxTeamMembers) {
          setError(`${title} requires ${meta.minTeamMembers} to ${meta.maxTeamMembers} participants (including you as team lead).`);
          return;
        }
      }
    }

    setStep('payment');
  };

  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase();
    const fallbackMime =
      ext === 'png'
        ? 'image/png'
        : ext === 'webp'
        ? 'image/webp'
        : ext === 'jpg' || ext === 'jpeg'
        ? 'image/jpeg'
        : '';
    const resolvedMime = (file.type || fallbackMime).toLowerCase();
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowed.includes(resolvedMime)) {
      setScreenshotFile(null);
      e.target.value = '';
      setError('Unsupported file format. Upload a PNG, JPG, JPEG, or WEBP image.');
      return;
    }

    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      setScreenshotFile(null);
      e.target.value = '';
      setError('Payment screenshot file size must be between 1 byte and 10 MB.');
      return;
    }

    setReadingScreenshot(true);
    const reader = new FileReader();
    reader.onerror = () => {
      setReadingScreenshot(false);
      setScreenshotFile(null);
      setError('Unable to read the selected screenshot file. Please try uploading it again.');
    };
    reader.onload = () => {
      if (typeof reader.result !== 'string' || reader.result.length === 0) {
        setReadingScreenshot(false);
        setScreenshotFile(null);
        setError('Unable to process the selected screenshot image.');
        return;
      }

      const rawDataUrl = reader.result;
      // Keep payloads cleanly under Vercel's 4.5 MB request body ceiling
      if (file.size <= 2.4 * 1024 * 1024) {
        setReadingScreenshot(false);
        setScreenshotFile({
          fileName: file.name,
          mimeType: resolvedMime as 'image/png' | 'image/jpeg' | 'image/jpg' | 'image/webp',
          base64Data: rawDataUrl,
        });
        return;
      }

      const img = new Image();
      img.onerror = () => {
        setReadingScreenshot(false);
        setScreenshotFile(null);
        setError('Unable to decode the selected screenshot image.');
      };
      img.onload = () => {
        try {
          const maxDim = 1800;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas unavailable');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.84);
          const approxBytes = Math.ceil((compressed.split(',')[1]?.length || 0) * 0.75);
          if (approxBytes === 0 || approxBytes > 3 * 1024 * 1024) {
            setReadingScreenshot(false);
            setScreenshotFile(null);
            setError('Screenshot remains too large (> 3 MB) after compression. Please upload a smaller image.');
            return;
          }
          setReadingScreenshot(false);
          setScreenshotFile({
            fileName: file.name.replace(/\.[^.]+$/, '') + '.jpg',
            mimeType: 'image/jpeg',
            base64Data: compressed,
          });
        } catch {
          setReadingScreenshot(false);
          setScreenshotFile(null);
          setError('Screenshot exceeds 3 MB limit. Please upload a smaller image.');
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || submitting || readingScreenshot) return;
    setError(null);

    if (finalPayableAmount > 0) {
      if (!isUtrValid) {
        setError('Please enter a valid UTR / Transaction Reference (6–40 alphanumeric characters).');
        return;
      }
      if (!screenshotFile?.base64Data) {
        setError('Please upload your payment screenshot before submitting.');
        return;
      }
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const selectedItems = allSelectedIds.map((id) => {
        const ev = events.find((item) => item.id === id) || null;
        const meta = getItemMetadata(id, ev);
        const draft = teamDrafts[id];
        return {
          itemId: id,
          teamName: meta.isTeam ? draft?.teamName.trim() : undefined,
          teamMembers: meta.isTeam
            ? (draft?.members || [])
                .filter((m) => m.name.trim().length > 0)
                .map((m) => ({
                  name: m.name.trim(),
                  email: m.email.trim() || undefined,
                  phone: m.phone.trim() || undefined,
                }))
            : undefined,
        };
      });

      const response = await submitRegistrationRequest({
        fullName: fullName.trim(),
        phone: phone.trim(),
        participantType,
        collegeName: isInternal ? 'SIMATS Engineering' : collegeName.trim(),
        internalRegNo: isInternal ? internalRegNo.trim().toUpperCase() : undefined,
        rulesAccepted: true,
        selectedItems,
        utr: finalPayableAmount > 0 ? utr.trim().toUpperCase().replace(/\s+/g, '') : null,
        screenshot: finalPayableAmount > 0 ? screenshotFile : null,
      });

      setSubmittedResult({
        registrationRef: response.registrationRef,
        status: response.status,
        totalAmount: response.totalAmount,
        utr: response.utr,
        events: response.events,
      });
      clearSelection();
      setStep('pending');
    } catch (err: any) {
      setError(err?.message || 'Registration could not be saved. Please try again.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const renderEventList = (list: typeof events) => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {list.map((ev) => {
        const isSelected = selectedEventIds.includes(ev.id);
        const meta = getItemMetadata(ev.id, ev);
        const isExpanded = expandedRuleEventId === ev.id;
        const scheduleLabel = formatEventScheduleLabel(ev.eventDate, ev.timing, ev.schedule);
        const hasExpandableDetails = Boolean(
          ev.fullDescription || (ev.rules && ev.rules.length > 0) || (ev.instructions && ev.instructions.length > 0)
        );

        return (
          <div
            key={ev.id}
            className={`p-5 rounded-2xl border transition-colors flex flex-col justify-between gap-4 ${
              isSelected
                ? 'bg-[var(--color-card-hover)] border-[var(--color-accent-lime)]'
                : 'bg-[var(--color-card)] border-[var(--color-card-border)]'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[11px] font-mono text-[var(--color-accent-lime)]">
                  #{String(ev.number).padStart(2, '0')} • {ev.category}
                </span>
                <span className="text-xs font-mono font-semibold text-[var(--color-text-title)]">
                  {meta.feeFormatted}
                </span>
              </div>

              <h3 className="font-editorial text-2xl text-[var(--color-text-title)] leading-snug mb-1.5">
                {ev.title}
              </h3>

              {ev.shortDescription && (
                <p className="text-xs text-[var(--color-text-muted)] font-light leading-relaxed mb-3">
                  {ev.shortDescription}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[var(--color-text-dim)]">
                {scheduleLabel && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    <span>{scheduleLabel}</span>
                  </span>
                )}
                {ev.teamSize && (
                  <span className="inline-flex items-center gap-1">
                    {meta.isTeam ? (
                      <Users className="w-3.5 h-3.5 text-[var(--color-accent-lime)]" />
                    ) : (
                      <User className="w-3.5 h-3.5 text-[var(--color-accent-lime)]" />
                    )}
                    <span>{ev.teamSize}</span>
                  </span>
                )}
              </div>

              {isExpanded && hasExpandableDetails && (
                <div className="mt-4 pt-3 border-t border-[var(--color-card-border)] space-y-2 text-xs text-[var(--color-text-muted)]">
                  {ev.fullDescription && <p className="font-light">{ev.fullDescription}</p>}
                  {ev.rules.length > 0 && (
                    <ul className="list-disc pl-4 space-y-1 text-[11px] font-mono text-[var(--color-text-dim)]">
                      {ev.rules.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  )}
                  {ev.instructions && ev.instructions.length > 0 && (
                    <div className="pt-1">
                      <span className="text-[10px] font-mono uppercase text-[var(--color-accent-lime)] block mb-1">
                        Instructions
                      </span>
                      <ul className="list-disc pl-4 space-y-1 text-[11px] font-mono text-[var(--color-text-dim)]">
                        {ev.instructions.map((inst, i) => (
                          <li key={i}>{inst}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[var(--color-card-border)] flex items-center justify-between gap-3 text-xs font-mono">
              {hasExpandableDetails ? (
                <button
                  type="button"
                  onClick={() => setExpandedRuleEventId(isExpanded ? null : ev.id)}
                  className="text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] transition-colors cursor-pointer"
                >
                  {isExpanded ? 'Hide Details' : 'Event Info & Rules'}
                </button>
              ) : (
                <span className="text-[11px] text-[var(--color-text-dim)]">
                  {ev.classification === 'non_technical' ? 'Non-Technical' : 'Technical'}
                </span>
              )}

              <button
                type="button"
                onClick={() => toggleEvent(ev.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--color-accent-lime)] text-[#060907] font-semibold'
                    : 'bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-[var(--color-text-title)] hover:border-[var(--color-accent-lime)]'
                }`}
              >
                {isSelected ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Selected</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5 text-[var(--color-accent-lime)]" />
                    <span>Add</span>
                  </>
                )}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-text-body)] flex flex-col justify-between transition-colors duration-300">
      {/* Top Minimal Header */}
      <header className="border-b border-[var(--color-card-border)] py-4">
        <div className="page-container flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 group">
            <img
              src="/genovate-logo.jpg"
              alt="GENOVATE 2027"
              className="h-8 w-auto object-contain rounded border border-[var(--color-card-border)] bg-black"
            />
            <span className="font-editorial text-xl text-[var(--color-text-title)]">
              GENOVATE <span className="font-editorial-italic text-[var(--color-accent-lime)]">2027</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleMusic}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-mono transition-colors cursor-pointer ${
                musicPlaying
                  ? 'border-[var(--color-accent-lime)] text-[var(--color-accent-lime)] bg-[var(--color-accent-lime)]/10'
                  : 'border-[var(--color-card-border)] text-[var(--color-text-muted)] bg-[var(--color-badge-bg)]'
              }`}
            >
              {musicPlaying ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{musicPlaying ? 'Music On' : 'Music Off'}</span>
            </button>

            <Link
              to="/"
              className="text-xs font-mono text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] transition-colors"
            >
              Home
            </Link>
          </div>
        </div>
      </header>

      {/* Progress Stepper (Hidden on Welcome screen for clarity) */}
      {step !== 'welcome' && (
        <div className="border-b border-[var(--color-card-border)] py-4 bg-[var(--color-canvas-depth)]/40">
          <div className="page-container overflow-x-auto custom-scrollbar">
            <div className="flex items-center justify-between min-w-[600px] gap-2">
              {STEPS.map((s, idx) => {
                const isDone = idx < stepIndex;
                const isCurrent = idx === stepIndex;
                return (
                  <div key={s.key} className="flex items-center gap-2 flex-1 last:flex-none">
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`w-6 h-6 rounded-full text-[11px] font-mono flex items-center justify-center border transition-colors ${
                          isCurrent
                            ? 'bg-[var(--color-accent-lime)] text-[#060907] border-[var(--color-accent-lime)] font-semibold'
                            : isDone
                            ? 'bg-[var(--color-accent-lime)]/20 text-[var(--color-accent-lime)] border-[var(--color-accent-lime)]/40'
                            : 'bg-[var(--color-badge-bg)] text-[var(--color-text-dim)] border-[var(--color-card-border)]'
                        }`}
                      >
                        {isDone ? <Check className="w-3 h-3" /> : idx + 1}
                      </span>
                      <span
                        className={`text-xs font-mono whitespace-nowrap ${
                          isCurrent
                            ? 'text-[var(--color-text-title)] font-semibold'
                            : isDone
                            ? 'text-[var(--color-accent-lime)]'
                            : 'text-[var(--color-text-dim)]'
                        }`}
                      >
                        {s.label}
                      </span>
                    </div>
                    {idx < STEPS.length - 1 && (
                      <div
                        className={`h-px flex-1 ${
                          isDone ? 'bg-[var(--color-accent-lime)]/40' : 'bg-[var(--color-card-border)]'
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 py-12 sm:py-16">
        <div className="page-container max-w-4xl mx-auto">
          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/25 flex items-start gap-3 text-red-400 text-xs font-mono">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* ══════════════════════════════════════════════════
                STEP 1: WELCOME SCREEN
                ══════════════════════════════════════════════════ */}
            {step === 'welcome' && (
              <motion.div
                key="welcome"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35 }}
                className="py-10 sm:py-16 text-center flex flex-col items-center space-y-8"
              >
                <div className="relative">
                  <div className="absolute inset-0 bg-[var(--color-accent-glow)] blur-3xl rounded-full pointer-events-none" />
                  <motion.img
                    src="/genovate-logo.jpg"
                    alt="GENOVATE 2027 Official Logo"
                    animate={{ y: [-6, 6, -6] }}
                    transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                    className="relative z-10 w-72 sm:w-96 h-auto object-contain rounded-2xl border border-[var(--color-card-border)] shadow-2xl bg-black"
                  />
                </div>

                <div className="space-y-3 max-w-lg">
                  <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-accent-lime)]">
                    SIMATS Engineering • Computational Biology
                  </span>
                  <h1 className="font-editorial text-4xl sm:text-5xl text-[var(--color-text-title)]">
                    Symposium Registration
                  </h1>
                  <p className="text-sm text-[var(--color-text-muted)] font-light">
                    Sign in with Google, choose your events, verify payment, and receive your registration reference.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <Button
                    type="button"
                    onClick={() => setStep('auth')}
                    variant="primary"
                    size="lg"
                    className="gap-2 shadow-lg"
                  >
                    <span>Enter Symposium</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* ══════════════════════════════════════════════════
                STEP 2: SIGN IN WITH GOOGLE
                ══════════════════════════════════════════════════ */}
            {step === 'auth' && (
              <motion.div
                key="auth"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3 }}
                className="max-w-xl mx-auto space-y-6"
              >
                <div className="text-center space-y-2">
                  <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-accent-lime)]">
                    Step 02 • Identity Verification
                  </span>
                  <h2 className="font-editorial text-3xl sm:text-4xl text-[var(--color-text-title)]">
                    Sign in with Google
                  </h2>
                  <p className="text-xs text-[var(--color-text-muted)] font-light">
                    Use your Google account to verify your email and link your symposium registration.
                  </p>
                </div>

                <div className="p-8 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] space-y-6">
                  {loadingConfig ? (
                    <p className="text-center text-xs font-mono text-[var(--color-text-muted)] py-6">
                      Checking authentication configuration...
                    </p>
                  ) : authUser ? (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[var(--color-badge-bg)] border border-[var(--color-accent-lime)]/30">
                        <div className="flex items-center gap-3 min-w-0">
                          {authUser.avatarUrl ? (
                            <img src={authUser.avatarUrl} alt={authUser.name} className="w-10 h-10 rounded-full" />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-[var(--color-accent-lime)]/20 text-[var(--color-accent-lime)] flex items-center justify-center font-mono font-bold">
                              {authUser.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--color-text-title)] truncate">{authUser.name}</p>
                            <p className="text-xs font-mono text-[var(--color-accent-lime)] truncate">{authUser.email}</p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleGoogleSignOut}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono text-[var(--color-text-muted)] hover:text-red-400 border border-[var(--color-card-border)] cursor-pointer shrink-0"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Switch</span>
                        </button>
                      </div>

                      {existingReg ? (
                        <div className="p-5 rounded-2xl bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] space-y-4">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-mono text-[var(--color-text-muted)]">Existing Registration Found</span>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                              {existingReg.status}
                            </span>
                          </div>
                          <div className="text-xs font-mono space-y-1.5">
                            <p>Reference ID: <strong className="text-[var(--color-accent-lime)]">{existingReg.registrationRef}</strong></p>
                            <p>College: {existingReg.collegeName}</p>
                            <p>Total Fee: ₹{existingReg.totalAmount}</p>
                            {existingReg.statusReason && (
                              <p className="text-amber-300">Note: {existingReg.statusReason}</p>
                            )}
                          </div>

                          {publicConfig?.settings.whatsappGroupLink && (
                            <a
                              href={publicConfig.settings.whatsappGroupLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--color-accent-lime)] text-[#060907] text-xs font-mono font-semibold"
                            >
                              <span>Join GENOVATE WhatsApp Community</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center justify-between pt-2">
                          <Button type="button" onClick={() => setStep('welcome')} variant="ghost" size="sm" className="gap-1.5">
                            <ArrowLeft className="w-3.5 h-3.5" /> Back
                          </Button>
                          <Button type="button" onClick={() => setStep('events')} variant="primary" size="md" className="gap-2">
                            <span>Continue to Events</span>
                            <ArrowRight className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : !publicConfig?.googleClientId || !publicConfig.readiness.authSecretConfigured ? (
                    <div className="space-y-4 text-xs font-mono">
                      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 space-y-2">
                        <p className="font-semibold uppercase tracking-wider">Google Sign-In Not Configured</p>
                        <p className="text-[var(--color-text-muted)] font-sans leading-relaxed">
                          Google OAuth credentials are not configured on the server yet. Missing configuration:
                        </p>
                        <ul className="list-disc pl-5 space-y-1 text-[11px]">
                          {!publicConfig?.googleClientId && <li><code>GOOGLE_CLIENT_ID</code></li>}
                          {!publicConfig?.readiness.authSecretConfigured && <li><code>AUTH_SECRET</code></li>}
                        </ul>
                      </div>
                      <div className="flex justify-start">
                        <Button type="button" onClick={() => setStep('welcome')} variant="dark" size="sm" className="gap-1.5">
                          <ArrowLeft className="w-3.5 h-3.5" /> Back
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6 flex flex-col items-center">
                      {publicConfig.readiness.googleOAuthRedirectConfigured ? (
                        <button
                          type="button"
                          onClick={handleContinueWithGoogle}
                          disabled={submitting}
                          className="inline-flex items-center justify-center gap-3 px-6 py-3 rounded-full bg-white text-[#1f1f1f] hover:bg-gray-100 border border-gray-200 font-sans font-medium text-sm shadow-sm transition-colors cursor-pointer disabled:opacity-60"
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
                          <span>{submitting ? 'Redirecting to Google...' : 'Continue with Google'}</span>
                        </button>
                      ) : (
                        <div className="flex flex-col items-center gap-3">
                          <div ref={googleButtonRef} className="min-h-[44px] flex items-center justify-center" />
                        </div>
                      )}

                      {submitting && (
                        <p className="text-xs font-mono text-[var(--color-accent-lime)]">Connecting to Google Sign-In...</p>
                      )}
                      <div className="w-full pt-4 border-t border-[var(--color-card-border)] flex justify-start">
                        <Button type="button" onClick={() => setStep('welcome')} variant="ghost" size="sm" className="gap-1.5">
                          <ArrowLeft className="w-3.5 h-3.5" /> Back
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* ══════════════════════════════════════════════════
                STEP 3: SELECT EVENTS
                ══════════════════════════════════════════════════ */}
            {step === 'events' && (
              <motion.div
                key="events"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3 }}
                className="space-y-8"
              >
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--color-card-border)] pb-5">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-accent-lime)]">
                      Step 03 • Event Roster
                    </span>
                    <h2 className="font-editorial text-3xl sm:text-4xl text-[var(--color-text-title)] mt-1">
                      Select Events
                    </h2>
                  </div>

                  {/* Two clear categories */}
                  <div className="flex items-center gap-2 p-1 rounded-full bg-[var(--color-card)] border border-[var(--color-card-border)] text-xs font-mono">
                    <button
                      type="button"
                      onClick={() => setEventCategoryTab('technical')}
                      className={`px-4 py-1.5 rounded-full transition-colors cursor-pointer ${
                        eventCategoryTab === 'technical'
                          ? 'bg-[var(--color-accent-lime)] text-[#060907] font-semibold'
                          : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                      }`}
                    >
                      Technical Events ({technicalEvents.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setEventCategoryTab('non_technical')}
                      className={`px-4 py-1.5 rounded-full transition-colors cursor-pointer ${
                        eventCategoryTab === 'non_technical'
                          ? 'bg-[var(--color-accent-lime)] text-[#060907] font-semibold'
                          : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                      }`}
                    >
                      Non-Technical Events ({nonTechnicalEvents.length})
                    </button>
                  </div>
                </div>

                {eventCategoryTab === 'technical'
                  ? renderEventList(technicalEvents)
                  : renderEventList(nonTechnicalEvents)}

                {/* Selection Summary & Navigation */}
                <div className="p-5 rounded-2xl bg-[var(--color-card)] border border-[var(--color-card-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-xs font-mono">
                    <span className="text-[var(--color-text-muted)] block">
                      Selected: <strong className="text-[var(--color-text-title)]">{allSelectedIds.length} events</strong>
                    </span>
                    <span className="text-sm text-[var(--color-accent-lime)] font-semibold">
                      Running Total: ₹{rawEventsTotal}
                    </span>
                    <span className="text-[11px] text-[var(--color-text-dim)] block">
                      SIMATS internal waiver applies if selected in Details.
                    </span>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <Button type="button" onClick={() => setStep('auth')} variant="dark" size="sm" className="gap-1.5">
                      <ArrowLeft className="w-3.5 h-3.5" /> Back
                    </Button>
                    <Button type="button" onClick={handleNextFromEvents} variant="primary" size="md" className="gap-2">
                      <span>Continue to Rules</span>
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ══════════════════════════════════════════════════
                STEP 4: RULES & REGULATIONS
                ══════════════════════════════════════════════════ */}
            {step === 'rules' && (
              <motion.div
                key="rules"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3 }}
                className="max-w-2xl mx-auto space-y-6"
              >
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-accent-lime)]">
                    Step 04 • Symposium Protocol
                  </span>
                  <h2 className="font-editorial text-3xl sm:text-4xl text-[var(--color-text-title)] mt-1">
                    Rules &amp; Regulations
                  </h2>
                </div>

                <div className="space-y-3">
                  {SYMPOSIUM_RULES.map((group) => {
                    const isOpen = openRuleGroup === group.id;
                    return (
                      <div
                        key={group.id}
                        className="rounded-2xl border border-[var(--color-card-border)] bg-[var(--color-card)] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenRuleGroup(isOpen ? null : group.id)}
                          className="w-full p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                        >
                          <div>
                            <h3 className="font-editorial text-xl text-[var(--color-text-title)]">{group.title}</h3>
                            <p className="text-xs text-[var(--color-text-muted)] font-light">{group.subtitle}</p>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-[var(--color-accent-lime)] transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-5 pb-5 pt-2 border-t border-[var(--color-card-border)] text-xs font-mono text-[var(--color-text-muted)] space-y-2">
                            {group.items.map((item, idx) => (
                              <p key={idx} className="leading-relaxed">• {item}</p>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <label className="flex items-start gap-3 p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-card-border)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rulesAccepted}
                    onChange={(e) => setRulesAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[var(--color-accent-lime)] cursor-pointer"
                  />
                  <span className="text-xs font-mono text-[var(--color-text-title)]">
                    I have read and agree to the event rules and regulations.
                  </span>
                </label>

                <div className="flex items-center justify-between pt-2">
                  <Button type="button" onClick={() => setStep('events')} variant="dark" size="sm" className="gap-1.5">
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </Button>
                  <Button
                    type="button"
                    onClick={handleNextFromRules}
                    variant="primary"
                    size="md"
                    disabled={!rulesAccepted}
                    className="gap-2"
                  >
                    <span>Continue to Details</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* ══════════════════════════════════════════════════
                STEP 5: REGISTRATION DETAILS
                ══════════════════════════════════════════════════ */}
            {step === 'details' && (
              <motion.div
                key="details"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3 }}
                className="max-w-2xl mx-auto space-y-6"
              >
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-accent-lime)]">
                    Step 05 • Participant Information
                  </span>
                  <h2 className="font-editorial text-3xl sm:text-4xl text-[var(--color-text-title)] mt-1">
                    Registration Details
                  </h2>
                </div>

                <form onSubmit={handleNextFromDetails} className="p-6 sm:p-8 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] space-y-5 text-xs font-mono">
                  {/* Verified Google Email (Read-only) */}
                  <div className="p-3.5 rounded-xl bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] flex items-center justify-between">
                    <span className="text-[var(--color-text-dim)] uppercase">Verified Google Email</span>
                    <span className="text-[var(--color-accent-lime)] font-semibold">{authUser?.email}</span>
                  </div>

                  {/* Participant Type */}
                  <div>
                    <label className="block uppercase tracking-wider text-[var(--color-text-dim)] mb-2">
                      Participant Type *
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setParticipantType('internal')}
                        className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          isInternal
                            ? 'bg-[var(--color-accent-lime)]/15 border-[var(--color-accent-lime)] text-[var(--color-text-title)]'
                            : 'bg-[var(--color-badge-bg)] border-[var(--color-card-border)] text-[var(--color-text-muted)]'
                        }`}
                      >
                        <div className="font-semibold">Internal Participant</div>
                        <div className="text-[10px] text-[var(--color-text-dim)] mt-0.5">SIMATS Engineering</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setParticipantType('external')}
                        className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          !isInternal
                            ? 'bg-[var(--color-accent-lime)]/15 border-[var(--color-accent-lime)] text-[var(--color-text-title)]'
                            : 'bg-[var(--color-badge-bg)] border-[var(--color-card-border)] text-[var(--color-text-muted)]'
                        }`}
                      >
                        <div className="font-semibold">External Participant</div>
                        <div className="text-[10px] text-[var(--color-text-dim)] mt-0.5">Other Colleges</div>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block uppercase tracking-wider text-[var(--color-text-dim)] mb-1.5">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter full name"
                        className="w-full px-4 py-3 rounded-xl bg-[var(--color-input-bg)] border border-[var(--color-input-border)] text-[var(--color-text-title)] focus:border-[var(--color-accent-lime)] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block uppercase tracking-wider text-[var(--color-text-dim)] mb-1.5">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="10-digit mobile number"
                        className="w-full px-4 py-3 rounded-xl bg-[var(--color-input-bg)] border border-[var(--color-input-border)] text-[var(--color-text-title)] focus:border-[var(--color-accent-lime)] outline-none"
                      />
                    </div>
                  </div>

                  {/* Conditional Institutional Field */}
                  {isInternal ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block uppercase tracking-wider text-[var(--color-text-dim)] mb-1.5">
                          Institution
                        </label>
                        <input
                          type="text"
                          disabled
                          value="SIMATS Engineering"
                          className="w-full px-4 py-3 rounded-xl bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] text-[var(--color-text-muted)] opacity-80"
                        />
                      </div>
                      <div>
                        <label className="block uppercase tracking-wider text-[var(--color-text-dim)] mb-1.5">
                          College Registration Number *
                        </label>
                        <input
                          type="text"
                          required
                          value={internalRegNo}
                          onChange={(e) => setInternalRegNo(e.target.value)}
                          placeholder="Enter SIMATS Reg. No."
                          className="w-full px-4 py-3 rounded-xl bg-[var(--color-input-bg)] border border-[var(--color-input-border)] text-[var(--color-text-title)] focus:border-[var(--color-accent-lime)] outline-none uppercase"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block uppercase tracking-wider text-[var(--color-text-dim)] mb-1.5">
                        College / Institution Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={collegeName}
                        onChange={(e) => setCollegeName(e.target.value)}
                        placeholder="Enter your college or university name"
                        className="w-full px-4 py-3 rounded-xl bg-[var(--color-input-bg)] border border-[var(--color-input-border)] text-[var(--color-text-title)] focus:border-[var(--color-accent-lime)] outline-none"
                      />
                    </div>
                  )}

                  {/* Dynamic Team Details Section for Selected Team Events */}
                  {Object.keys(teamDrafts).length > 0 && (
                    <div className="pt-4 border-t border-[var(--color-card-border)] space-y-4">
                      <span className="text-[11px] uppercase tracking-wider text-[var(--color-accent-lime)] font-semibold block">
                        Team Event Details
                      </span>

                      {Object.entries(teamDrafts).map(([itemId, draft]) => {
                        const ev = events.find((e) => e.id === itemId) || null;
                        const meta = getItemMetadata(itemId, ev);
                        const title = ev?.title || itemId;
                        const minAdditional = Math.max(0, meta.minTeamMembers - 1);
                        const maxAdditional = Math.max(0, meta.maxTeamMembers - 1);

                        return (
                          <div
                            key={itemId}
                            className="p-4 rounded-2xl bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] space-y-3"
                          >
                            <div className="flex items-center justify-between">
                              <strong className="text-[var(--color-text-title)]">{title}</strong>
                              <span className="text-[10px] text-[var(--color-text-muted)]">
                                {meta.minTeamMembers}–{meta.maxTeamMembers} Members (incl. you)
                              </span>
                            </div>

                            <input
                              type="text"
                              required
                              value={draft.teamName}
                              onChange={(e) =>
                                setTeamDrafts((prev) => ({
                                  ...prev,
                                  [itemId]: { ...draft, teamName: e.target.value },
                                }))
                              }
                              placeholder="Team Name *"
                              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--color-input-bg)] border border-[var(--color-input-border)] text-[var(--color-text-title)] outline-none"
                            />

                            {draft.members.map((member, mIdx) => (
                              <div key={mIdx} className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                                <input
                                  type="text"
                                  required={mIdx < minAdditional}
                                  value={member.name}
                                  onChange={(e) => {
                                    const updated = [...draft.members];
                                    updated[mIdx] = { ...member, name: e.target.value };
                                    setTeamDrafts((prev) => ({
                                      ...prev,
                                      [itemId]: { ...draft, members: updated },
                                    }));
                                  }}
                                  placeholder={`Member ${mIdx + 2} Name ${mIdx < minAdditional ? '*' : ''}`}
                                  className="px-3 py-2 rounded-lg bg-[var(--color-input-bg)] border border-[var(--color-input-border)] text-[var(--color-text-title)] outline-none"
                                />
                                <input
                                  type="email"
                                  value={member.email}
                                  onChange={(e) => {
                                    const updated = [...draft.members];
                                    updated[mIdx] = { ...member, email: e.target.value };
                                    setTeamDrafts((prev) => ({
                                      ...prev,
                                      [itemId]: { ...draft, members: updated },
                                    }));
                                  }}
                                  placeholder="Email (optional)"
                                  className="px-3 py-2 rounded-lg bg-[var(--color-input-bg)] border border-[var(--color-input-border)] text-[var(--color-text-title)] outline-none"
                                />
                                <div className="flex gap-1.5">
                                  <input
                                    type="tel"
                                    value={member.phone}
                                    onChange={(e) => {
                                      const updated = [...draft.members];
                                      updated[mIdx] = { ...member, phone: e.target.value };
                                      setTeamDrafts((prev) => ({
                                        ...prev,
                                        [itemId]: { ...draft, members: updated },
                                      }));
                                    }}
                                    placeholder="Phone (optional)"
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--color-input-bg)] border border-[var(--color-input-border)] text-[var(--color-text-title)] outline-none"
                                  />
                                  {mIdx >= minAdditional && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = draft.members.filter((_, idx) => idx !== mIdx);
                                        setTeamDrafts((prev) => ({
                                          ...prev,
                                          [itemId]: { ...draft, members: updated },
                                        }));
                                      }}
                                      className="px-2 rounded-lg border border-[var(--color-card-border)] text-red-400 cursor-pointer"
                                      title="Remove member"
                                    >
                                      <Minus className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}

                            {draft.members.length < maxAdditional && (
                              <button
                                type="button"
                                onClick={() => {
                                  setTeamDrafts((prev) => ({
                                    ...prev,
                                    [itemId]: {
                                      ...draft,
                                      members: [...draft.members, { name: '', email: '', phone: '' }],
                                    },
                                  }));
                                }}
                                className="inline-flex items-center gap-1 text-[11px] text-[var(--color-accent-lime)] hover:underline cursor-pointer"
                              >
                                <Plus className="w-3 h-3" /> Add Team Member
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-[var(--color-card-border)]">
                    <Button type="button" onClick={() => setStep('rules')} variant="dark" size="sm" className="gap-1.5">
                      <ArrowLeft className="w-3.5 h-3.5" /> Back
                    </Button>
                    <Button type="submit" variant="primary" size="md" className="gap-2">
                      <span>Continue to Payment</span>
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </form>
              </motion.div>
            )}

            {/* ══════════════════════════════════════════════════
                STEP 6: PAYMENT
                ══════════════════════════════════════════════════ */}
            {step === 'payment' && (
              <motion.div
                key="payment"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3 }}
                className="max-w-2xl mx-auto space-y-6"
              >
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-accent-lime)]">
                    Step 06 • Fee Summary &amp; Proof
                  </span>
                  <h2 className="font-editorial text-3xl sm:text-4xl text-[var(--color-text-title)] mt-1">
                    Payment Verification
                  </h2>
                </div>

                <form onSubmit={handleFinalSubmit} className="p-6 sm:p-8 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] space-y-6 text-xs font-mono">
                  {/* Fee Breakdown */}
                  <div className="space-y-2 pb-4 border-b border-[var(--color-card-border)]">
                    {allSelectedIds.map((id) => {
                      const ev = events.find((e) => e.id === id) || null;
                      const title = ev?.title || id;
                      const fee = resolveItemFee(id, isInternal, ev);
                      return (
                        <div key={id} className="flex justify-between text-[var(--color-text-muted)]">
                          <span>{title}</span>
                          <span className="text-[var(--color-text-title)]">{fee.feeFormatted}</span>
                        </div>
                      );
                    })}
                    <div className="flex justify-between items-baseline pt-3 border-t border-[var(--color-card-border)]">
                      <span className="uppercase tracking-wider text-[var(--color-text-title)] font-semibold">
                        Total Payable Amount
                      </span>
                      <span className="font-editorial text-3xl text-[var(--color-accent-lime)]">
                        ₹{finalPayableAmount}
                      </span>
                    </div>
                  </div>

                  {finalPayableAmount > 0 ? (
                    <>
                      {/* Official Organizer Payment QR Display */}
                      <div className="p-5 rounded-2xl bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] flex flex-col sm:flex-row items-center gap-6">
                        {publicConfig?.settings.paymentQrDataUrl ? (
                          <img
                            src={publicConfig.settings.paymentQrDataUrl}
                            alt="Official GENOVATE Payment QR"
                            className="w-44 h-44 object-contain rounded-xl bg-white p-2 border border-[var(--color-card-border)] shrink-0"
                          />
                        ) : (
                          <div className="w-44 h-44 rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 flex flex-col items-center justify-center p-4 text-center text-amber-300 shrink-0">
                            <AlertCircle className="w-6 h-6 mb-2" />
                            <span className="text-[11px]">
                              Payment QR not uploaded by organizer yet.
                            </span>
                          </div>
                        )}

                        <div className="space-y-2 text-center sm:text-left">
                          <span className="text-[10px] uppercase tracking-wider text-[var(--color-accent-lime)] font-semibold block">
                            Official Payment Destination
                          </span>
                          <p className="text-xs text-[var(--color-text-muted)] font-sans leading-relaxed">
                            {publicConfig?.settings.paymentInstructions}
                          </p>
                          {publicConfig?.settings.paymentAccountDetails && (
                            <pre className="text-[11px] font-mono text-[var(--color-text-title)] whitespace-pre-wrap pt-1">
                              {publicConfig.settings.paymentAccountDetails}
                            </pre>
                          )}
                        </div>
                      </div>

                      {/* UTR Input */}
                      <div>
                        <label className="block uppercase tracking-wider text-[var(--color-text-dim)] mb-1.5">
                          UTR / Transaction Reference Number *
                        </label>
                        <input
                          type="text"
                          required
                          value={utr}
                          onChange={(e) => setUtr(e.target.value)}
                          placeholder="Enter exact UTR / transaction reference"
                          className="w-full px-4 py-3 rounded-xl bg-[var(--color-input-bg)] border border-[var(--color-input-border)] text-[var(--color-text-title)] focus:border-[var(--color-accent-lime)] outline-none uppercase"
                        />
                        <span className="text-[10px] text-[var(--color-text-dim)] mt-1 block">
                          Each UTR can be used for one registration only. Duplicate UTRs are rejected by the database.
                        </span>
                      </div>

                      {/* Payment Screenshot Upload */}
                      <div>
                        <label className="block uppercase tracking-wider text-[var(--color-text-dim)] mb-1.5">
                          Payment Screenshot (PNG / JPG / WEBP) *
                        </label>
                        <label className="flex flex-col items-center justify-center p-6 rounded-2xl border border-dashed border-[var(--color-card-border)] hover:border-[var(--color-accent-lime)] bg-[var(--color-badge-bg)] cursor-pointer transition-colors">
                          {screenshotFile ? (
                            <div className="flex items-center gap-3 text-[var(--color-accent-lime)]">
                              <FileImage className="w-5 h-5" />
                              <span>{screenshotFile.fileName}</span>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-2 text-[var(--color-text-muted)]">
                              <UploadCloud className="w-6 h-6 text-[var(--color-accent-lime)]" />
                              <span>Click to upload payment screenshot</span>
                            </div>
                          )}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleScreenshotChange}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </>
                  ) : (
                    <div className="p-4 rounded-2xl bg-[var(--color-badge-bg)] border border-[var(--color-accent-lime)]/30 text-[var(--color-text-muted)]">
                      SIMATS Internal exemption selected (₹0 payable). Your college registration number will remain{' '}
                      <strong className="text-[var(--color-text-title)]">PENDING</strong> until manually verified by the organizer.
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-[var(--color-card-border)]">
                    <Button type="button" onClick={() => setStep('details')} variant="dark" size="sm" disabled={submitting} className="gap-1.5">
                      <ArrowLeft className="w-3.5 h-3.5" /> Back
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      loading={submitting}
                      disabled={submitting || readingScreenshot || !isPaymentReady}
                      className="gap-2 min-w-[205px]"
                    >
                      <span>{submitting ? 'Submitting...' : readingScreenshot ? 'Reading Screenshot...' : 'Submit Registration'}</span>
                      {!submitting && <CheckCircle2 className="w-4 h-4" />}
                    </Button>
                  </div>
                </form>
              </motion.div>
            )}

            {/* ══════════════════════════════════════════════════
                STEP 7: REGISTRATION SUBMITTED — PENDING
                ══════════════════════════════════════════════════ */}
            {step === 'pending' && submittedResult && (
              <motion.div
                key="pending"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="max-w-xl mx-auto p-8 sm:p-10 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] text-center space-y-6"
              >
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-400 text-xs font-mono font-semibold uppercase">
                  <Clock className="w-4 h-4" />
                  <span>Payment Verification Status: {submittedResult.status}</span>
                </div>

                <div className="space-y-2">
                  <h2 className="font-editorial text-3xl sm:text-4xl text-[var(--color-text-title)]">
                    REGISTRATION SUBMITTED
                  </h2>
                  <p className="text-xs font-mono uppercase tracking-wider text-amber-300">
                    Payment Verification Pending — Admin Approval Required
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)] font-light leading-relaxed pt-1">
                    Your registration and payment details have been saved in the symposium database and are awaiting organizer/admin payment verification.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] space-y-2.5 text-xs font-mono text-left">
                  <div className="flex justify-between">
                    <span className="text-[var(--color-text-dim)]">Registration Reference</span>
                    <strong className="text-[var(--color-accent-lime)]">{submittedResult.registrationRef}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--color-text-dim)]">Verified Email</span>
                    <span className="text-[var(--color-text-title)]">{authUser?.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--color-text-dim)]">Submitted Amount</span>
                    <span className="text-[var(--color-text-title)]">₹{submittedResult.totalAmount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--color-text-dim)]">Verification Status</span>
                    <span className="text-amber-300 font-semibold">{submittedResult.status}</span>
                  </div>
                  {submittedResult.utr && (
                    <div className="flex justify-between">
                      <span className="text-[var(--color-text-dim)]">Submitted UTR</span>
                      <span className="text-[var(--color-text-title)]">{submittedResult.utr}</span>
                    </div>
                  )}
                  {submittedResult.events.length > 0 && (
                    <div className="pt-2 border-t border-[var(--color-card-border)] space-y-1">
                      <span className="text-[var(--color-text-dim)] block uppercase text-[10px]">
                        Selected Events ({submittedResult.events.length})
                      </span>
                      {submittedResult.events.map((ev) => (
                        <div key={ev.itemId} className="flex justify-between text-[11px]">
                          <span className="text-[var(--color-text-title)]">{ev.itemTitle}</span>
                          <span className="text-[var(--color-text-muted)]">₹{ev.feeAmount}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2 space-y-3">
                  <Button
                    type="button"
                    onClick={() => navigate('/participant', { replace: true })}
                    variant="primary"
                    size="lg"
                    className="w-full justify-center gap-2"
                  >
                    <span>Go to Participant Profile</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>

                  <p className="text-[11px] font-mono text-[var(--color-text-dim)]">
                    Redirecting to your Participant Profile in {redirectCountdown}s...
                  </p>

                  {publicConfig?.settings.whatsappGroupLink ? (
                    <a
                      href={publicConfig.settings.whatsappGroupLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[var(--color-badge-bg)] border border-[var(--color-card-border)] hover:border-[var(--color-accent-lime)] text-[var(--color-text-title)] text-xs font-mono font-semibold transition-colors"
                    >
                      <span>Join GENOVATE WhatsApp Community</span>
                      <ExternalLink className="w-4 h-4 text-[var(--color-accent-lime)]" />
                    </a>
                  ) : null}

                  <div>
                    <Link
                      to="/"
                      className="inline-block text-xs font-mono text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] underline mt-1"
                    >
                      Return to GENOVATE Homepage
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
