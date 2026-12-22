import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, KeyRound, Mail, ShieldAlert } from 'lucide-react';
import { useFitora } from '../context/FitoraContext.tsx';
import { extractReadableError } from '../shared/errorUtils.ts';
import { validateEmailFormat, validatePasswordStrength } from '../lib/supabase.ts';
import { ResilientImage } from '../components/ResilientImage.tsx';
import authAtelierImg from '../assets/images/fitora_auth_atelier_1797956323932.jpg';

type AuthMode = 'signin' | 'signup' | 'forgot';

export function AuthPage() {
  const {
    route,
    authReady,
    supabaseConfigured,
    supabaseConfigError,
    user,
    emailVerified,
    passwordRecoveryMode,
    pendingVerificationEmail,
    authNotice,
    clearAuthNotice,
    signInWithEmail,
    signInWithGoogle,
    signUpWithEmail,
    sendPasswordReset,
    updateUserPassword,
    resendVerificationEmail,
    refreshVerificationStatus,
    signOutUser,
    publicSettings,
    navigate,
  } = useFitora();

  const registrationsPaused = publicSettings?.allowNewRegistrations === false;

  const [mode, setMode] = useState<AuthMode>(route.authTab || 'signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleExternalUrl, setGoogleExternalUrl] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success' | 'info';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (route.authTab) {
      setMode(route.authTab);
    }
  }, [route.authTab]);

  // 1. Password Reset Recovery Flow (from Supabase email link)
  if (passwordRecoveryMode) {
    const handleResetPasswordSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setFeedback(null);
      const strengthError = validatePasswordStrength(newPassword);
      if (strengthError) {
        setFeedback({ type: 'error', message: strengthError });
        return;
      }
      if (newPassword !== confirmNewPassword) {
        setFeedback({ type: 'error', message: 'Passwords do not match.' });
        return;
      }
      setBusy(true);
      try {
        await updateUserPassword(newPassword);
      } catch (err: unknown) {
        setFeedback({
          type: 'error',
          message: extractReadableError(err, 'Unable to update password.'),
        });
      } finally {
        setBusy(false);
      }
    };

    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-8 space-y-6">
          <div className="flex items-center gap-2.5 text-[#78563C] dark:text-[#C69B74]">
            <KeyRound className="w-5 h-5" />
            <span className="text-xs font-medium uppercase tracking-widest">Password Reset</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
            Set a new password
          </h1>
          <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0]">
            Choose a strong password with at least 8 characters including letters and numbers.
          </p>

          <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="new-pw"
                className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]"
              >
                New Password
              </label>
              <input
                id="new-pw"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#FAF8F4] rounded-lg focus:outline-none focus:border-[#78563C] dark:focus:border-[#C69B74]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="confirm-new-pw"
                className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]"
              >
                Confirm New Password
              </label>
              <input
                id="confirm-new-pw"
                type="password"
                required
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#FAF8F4] rounded-lg focus:outline-none focus:border-[#78563C] dark:focus:border-[#C69B74]"
              />
            </div>

            {feedback && (
              <div
                className={`p-3.5 rounded-lg border text-xs flex items-start gap-2 ${
                  feedback.type === 'error'
                    ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/50 text-red-900 dark:text-red-200'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-200'
                }`}
              >
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{feedback.message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full px-4 py-2.5 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-sm font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#D5AE88] transition-colors disabled:opacity-60"
            >
              {busy ? 'Updating Password...' : 'Save New Password'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. Email Verification Pending Gate
  if (pendingVerificationEmail || (user && !emailVerified)) {
    const targetEmail = pendingVerificationEmail || user?.email || '';
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-8 space-y-6">
          <div className="flex items-center gap-3 text-[#78563C] dark:text-[#C69B74]">
            <Mail className="w-6 h-6" />
            <span className="text-xs font-medium uppercase tracking-widest">
              Email Verification Required
            </span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
            Confirm your email to begin measurement onboarding
          </h1>
          <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0] leading-relaxed">
            We sent a verification link to{' '}
            <strong className="text-[#1C1917] dark:text-[#FAF8F4]">{targetEmail}</strong>. Click the
            link in your inbox, then continue below or sign in once verified.
          </p>

          {feedback && (
            <div
              className={`p-3.5 rounded-lg border text-xs ${
                feedback.type === 'error'
                  ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/50 text-red-900 dark:text-red-200'
                  : feedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-200'
                  : 'bg-[#F2EDE4] dark:bg-[#231E1A] border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#FAF8F4]'
              }`}
            >
              {feedback.message}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setFeedback(null);
                try {
                  const verified = await refreshVerificationStatus();
                  if (!verified) {
                    setFeedback({
                      type: 'info',
                      message:
                        'Email not verified yet. Open the verification link in your inbox, or sign in after confirming.',
                    });
                  }
                } catch (err: unknown) {
                  setFeedback({
                    type: 'error',
                    message: extractReadableError(err, 'Unable to verify status.'),
                  });
                } finally {
                  setBusy(false);
                }
              }}
              className="flex-1 px-4 py-2.5 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-sm font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#D5AE88] transition-colors disabled:opacity-60"
            >
              {busy ? 'Checking...' : "I've Verified — Continue"}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setFeedback(null);
                try {
                  await resendVerificationEmail(targetEmail);
                  setFeedback({
                    type: 'success',
                    message: `Verification email re-sent to ${targetEmail}.`,
                  });
                } catch (err: unknown) {
                  setFeedback({
                    type: 'error',
                    message: extractReadableError(err, 'Could not resend verification email.'),
                  });
                } finally {
                  setBusy(false);
                }
              }}
              className="px-4 py-2.5 bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] text-sm font-medium text-[#1C1917] dark:text-[#FAF8F4] rounded-lg hover:border-[#78563C] dark:hover:border-[#C69B74] transition-colors disabled:opacity-60"
            >
              Resend Email
            </button>
          </div>

          <div className="pt-3 border-t border-[#E6DFD3] dark:border-[#332C25] flex items-center justify-between text-xs text-[#6B655E] dark:text-[#B5AAA0]">
            <button
              type="button"
              onClick={async () => {
                await signOutUser();
                setMode('signin');
                navigate('auth', undefined, 'signin');
              }}
              className="hover:text-[#1C1917] dark:hover:text-[#FAF8F4] underline"
            >
              Back to Sign In
            </button>
            <span>Supabase Auth · Verification Gate</span>
          </div>
        </div>
      </div>
    );
  }

  const handleGoogleSignIn = async () => {
    setFeedback(null);
    setGoogleExternalUrl(null);
    clearAuthNotice();
    setBusy(true);
    try {
      const result = await signInWithGoogle();
      if (result?.redirectUrl && result.iframeExternalLinkRequired) {
        setGoogleExternalUrl(result.redirectUrl);
        setFeedback({
          type: 'info',
          message:
            'Google sign-in must open outside the embedded preview frame. Use the button below to continue in a secure tab.',
        });
      }
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: extractReadableError(err, 'Unable to start Google sign-in.'),
      });
    } finally {
      setBusy(false);
    }
  };

  // 3. Standard Sign In / Sign Up / Forgot Password
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setGoogleExternalUrl(null);
    clearAuthNotice();

    const emailErr = validateEmailFormat(email);
    if (emailErr) {
      setFeedback({ type: 'error', message: emailErr });
      return;
    }

    if (mode === 'signup') {
      if (registrationsPaused) {
        setFeedback({
          type: 'info',
          message: 'New account registrations are temporarily paused by the FITORA team.',
        });
        return;
      }
      if (fullName.trim().length < 2) {
        setFeedback({ type: 'error', message: 'Please enter your full name (at least 2 characters).' });
        return;
      }
      const pwErr = validatePasswordStrength(password);
      if (pwErr) {
        setFeedback({ type: 'error', message: pwErr });
        return;
      }
      if (password !== confirmPassword) {
        setFeedback({ type: 'error', message: 'Passwords do not match.' });
        return;
      }
    } else if (mode === 'signin') {
      if (!password) {
        setFeedback({ type: 'error', message: 'Please enter your password.' });
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === 'forgot') {
        await sendPasswordReset(email);
        setFeedback({
          type: 'success',
          message:
            'If an account exists for that email, a password reset link has been sent to your inbox.',
        });
      } else if (mode === 'signup') {
        const res = await signUpWithEmail(email, password, fullName);
        if (res.needsEmailVerification) {
          setFeedback({
            type: 'success',
            message: 'Account created. Please verify your email address to continue.',
          });
        }
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: extractReadableError(err, 'Authentication failed.'),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-[#E6DFD3] dark:border-[#3A322A] bg-white dark:bg-[#1E1A17]">
        {/* Editorial Atelier Column */}
        <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-8 bg-[#1C1917] overflow-hidden">
          <div className="absolute inset-0">
            <ResilientImage
              src={authAtelierImg}
              alt="Ivory cashmere sweater, charcoal wool trousers, and brass tailor shears on honed travertine"
              className="w-full h-full object-cover opacity-80 fitora-hero-image"
              eager
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141210]/90 via-[#141210]/35 to-[#141210]/30" />
          </div>

          <div className="relative z-10">
            <p className="font-serif text-2xl tracking-[0.16em] text-[#FAF8F4]">FITORA</p>
            <p className="text-[9px] uppercase tracking-[0.24em] text-[#E6DFD3]/90 mt-1">
              Your Fit. Every Brand.
            </p>
          </div>

          <div className="relative z-10 space-y-3">
            <h2 className="font-serif text-3xl leading-[1.1] text-[#FAF8F4]">
              One private measurement identity across every wardrobe decision.
            </h2>
            <p className="text-xs text-[#E6DFD3]/85 leading-relaxed">
              Your FIT DNA, brand comparisons, AI styling history, and Fit Memory stay strictly
              private to your verified account.
            </p>
          </div>
        </div>

        {/* Form Column */}
        <div className="lg:col-span-7 p-6 sm:p-10 space-y-6">
          <div className="space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#78563C] dark:text-[#C69B74]">
              FITORA Account
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917] dark:text-[#FAF8F4]">
              {mode === 'signin'
                ? 'Sign in to your fit profile'
                : mode === 'signup'
                ? 'Create your account'
                : 'Reset your password'}
            </h1>
            <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0] leading-relaxed">
            {mode === 'signin'
              ? 'Access your saved measurements, brand recommendations, and bookmarks.'
              : mode === 'signup'
              ? 'Register once to calibrate your measurements across global and Indian fashion brands.'
              : 'Enter your registered email to receive a secure password recovery link.'}
          </p>
        </div>

        {authReady && !supabaseConfigured && (
          <div className="p-4 rounded-xl bg-[#F2EDE4] dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#3A322A] text-xs text-[#1C1917] dark:text-[#FAF8F4] space-y-2 leading-relaxed">
            <p className="font-semibold">Supabase Setup Required</p>
            {supabaseConfigError ? (
              <p className="text-red-900 dark:text-red-300 font-medium">{supabaseConfigError}</p>
            ) : (
              <p className="text-[#6B655E] dark:text-[#B5AAA0]">
                Authentication is disabled until <code className="font-mono">VITE_SUPABASE_URL</code>{' '}
                (root URL <code className="font-mono">https://&lt;project-ref&gt;.supabase.co</code>{' '}
                without <code className="font-mono">/auth/v1</code>) and{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> are configured in your
                environment secrets and the SQL migrations are applied.
              </p>
            )}
          </div>
        )}

        {authNotice && (
          <div className="p-3.5 rounded-lg bg-[#F2EDE4] dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#3A322A] text-xs text-[#1C1917] dark:text-[#FAF8F4] flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[#78563C] dark:text-[#C69B74] shrink-0 mt-0.5" />
            <span>{authNotice}</span>
          </div>
        )}

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#F2EDE4] dark:bg-[#141210] rounded-lg text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setFeedback(null);
              setGoogleExternalUrl(null);
            }}
            className={`py-2 rounded-md transition-colors ${
              mode === 'signin'
                ? 'bg-white dark:bg-[#231E1A] text-[#1C1917] dark:text-[#FAF8F4] shadow-sm'
                : 'text-[#6B655E] dark:text-[#A89E94]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setFeedback(null);
              setGoogleExternalUrl(null);
            }}
            className={`py-2 rounded-md transition-colors ${
              mode === 'signup'
                ? 'bg-white dark:bg-[#231E1A] text-[#1C1917] dark:text-[#FAF8F4] shadow-sm'
                : 'text-[#6B655E] dark:text-[#A89E94]'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('forgot');
              setFeedback(null);
              setGoogleExternalUrl(null);
            }}
            className={`py-2 rounded-md transition-colors ${
              mode === 'forgot'
                ? 'bg-white dark:bg-[#231E1A] text-[#1C1917] dark:text-[#FAF8F4] shadow-sm'
                : 'text-[#6B655E] dark:text-[#A89E94]'
            }`}
          >
            Reset
          </button>
        </div>

        {mode !== 'forgot' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={busy || !supabaseConfigured}
              className="w-full px-4 py-2.5 bg-white dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] hover:border-[#78563C] dark:hover:border-[#C69B74] text-[#1C1917] dark:text-[#FAF8F4] text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2.5 disabled:opacity-50"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.15 3.56-8.66z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.28a12 12 0 0 0 0 10.76l4-3.1z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1C6.23 6.88 8.88 4.77 12 4.77z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            {googleExternalUrl && (
              <a
                href={googleExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full px-4 py-2.5 bg-[#FAF8F4] dark:bg-[#141210] border border-[#78563C] dark:border-[#C69B74] text-[#1C1917] dark:text-[#FAF8F4] text-xs font-medium rounded-lg hover:bg-[#F2EDE4] dark:hover:bg-[#231E1A] transition-colors flex items-center justify-center gap-2"
              >
                <span>Open Google Sign-In in New Tab</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#78563C] dark:text-[#C69B74]" />
              </a>
            )}

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#E6DFD3] dark:border-[#3A322A]" />
              <span className="shrink-0 px-3 text-[11px] uppercase tracking-widest text-[#6B655E] dark:text-[#B5AAA0]">
                or with email
              </span>
              <div className="flex-grow border-t border-[#E6DFD3] dark:border-[#3A322A]" />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {mode === 'signup' && (
            <div className="space-y-1.5">
              <label
                htmlFor="auth-name"
                className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]"
              >
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ananya Deshmukh"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#FAF8F4] rounded-lg focus:outline-none focus:border-[#78563C] dark:focus:border-[#C69B74]"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="auth-email"
              className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]"
            >
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#FAF8F4] rounded-lg focus:outline-none focus:border-[#78563C] dark:focus:border-[#C69B74]"
            />
          </div>

          {mode !== 'forgot' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]"
                >
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setFeedback(null);
                    }}
                    className="text-[11px] text-[#78563C] dark:text-[#C69B74] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === 'signup' ? '8+ chars with letters & numbers' : 'Enter your password'
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#FAF8F4] rounded-lg focus:outline-none focus:border-[#78563C] dark:focus:border-[#C69B74]"
              />
            </div>
          )}

          {mode === 'signup' && (
            <div className="space-y-1.5">
              <label
                htmlFor="auth-confirm-password"
                className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]"
              >
                Confirm Password
              </label>
              <input
                id="auth-confirm-password"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#FAF8F4] rounded-lg focus:outline-none focus:border-[#78563C] dark:focus:border-[#C69B74]"
              />
            </div>
          )}

          {feedback && (
            <div
              className={`p-3.5 rounded-lg border text-xs leading-relaxed flex items-start gap-2.5 ${
                feedback.type === 'error'
                  ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/50 text-red-900 dark:text-red-200'
                  : feedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-200'
                  : 'bg-[#F2EDE4] dark:bg-[#231E1A] border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#FAF8F4]'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {mode === 'signup' && registrationsPaused && (
            <div className="p-3.5 rounded-lg bg-[#F2EDE4] dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#3A322A] text-xs text-[#1C1917] dark:text-[#FAF8F4]">
              New account registrations are temporarily paused by the FITORA team. Existing members
              can still sign in.
            </div>
          )}

          <button
            type="submit"
            disabled={busy || !supabaseConfigured || (mode === 'signup' && registrationsPaused)}
            className="fitora-pressable w-full px-4 py-2.5 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-sm font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#D5AE88] disabled:opacity-50 cursor-pointer"
          >
            {busy
              ? 'Please wait...'
              : mode === 'signin'
              ? 'Sign In'
              : mode === 'signup'
              ? 'Create Account'
              : 'Send Password Reset Link'}
          </button>
        </form>
        </div>
      </div>
    </div>
  );
}
