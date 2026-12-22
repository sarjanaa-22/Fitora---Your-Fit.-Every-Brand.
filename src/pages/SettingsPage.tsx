import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  KeyRound,
  Lock,
  Mail,
  MessageSquare,
  Moon,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useFitora } from '../context/FitoraContext.tsx';
import { extractReadableError } from '../shared/errorUtils.ts';
import type {
  FitPreference,
  GenderFocus,
  MeasurementUnit,
  SupportRequestCategory,
  SupportRequestRecord,
} from '../shared/types.ts';

export function SettingsPage() {
  const {
    user,
    session,
    idToken,
    emailVerified,
    profile,
    fitDnaSummary,
    theme,
    setTheme,
    saveProfilePreferences,
    sendPasswordReset,
    signOutUser,
    exportUserPrivacyData,
    deleteUserAccount,
    navigate,
  } = useFitora();

  const [fullName, setFullName] = useState(profile?.fullName || profile?.displayName || '');
  const [preferredUnit, setPreferredUnit] = useState<MeasurementUnit>(
    profile?.preferredUnit || 'cm'
  );
  const [fitPreference, setFitPreference] = useState<FitPreference>(
    profile?.fitPreference || 'Regular'
  );
  const [genderFocus, setGenderFocus] = useState<GenderFocus>(profile?.genderFocus || 'All');
  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [supportSubject, setSupportSubject] = useState('');
  const [supportCategory, setSupportCategory] = useState<SupportRequestCategory>('general');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportBusy, setSupportBusy] = useState(false);
  const [myRequests, setMyRequests] = useState<SupportRequestRecord[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  useEffect(() => {
    if (!idToken || !emailVerified) return;
    void fetch('/api/support-requests/mine', {
      headers: { Authorization: `Bearer ${idToken}` },
    })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { requests?: SupportRequestRecord[] };
        if (Array.isArray(data.requests)) setMyRequests(data.requests);
      })
      .catch(() => {
        // non-blocking
      });
  }, [idToken, emailVerified]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || profile.displayName);
      setPreferredUnit(profile.preferredUnit);
      setFitPreference(profile.fitPreference);
      setGenderFocus(profile.genderFocus);
    }
  }, [profile]);

  if (!user || !emailVerified) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-8 space-y-5 text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
            Protected Settings
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
            Sign in to manage account settings
          </h1>
          <button
            type="button"
            onClick={() => navigate('auth')}
            className="px-6 py-3 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-sm font-medium rounded-lg"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const authProvider =
    typeof user.app_metadata?.provider === 'string'
      ? user.app_metadata.provider === 'google'
        ? 'Google Sign-In'
        : 'Email & Password'
      : 'Supabase Auth';

  const sessionExpiry = session?.expires_at
    ? new Date(session.expires_at * 1000).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Active';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await saveProfilePreferences({
        displayName: fullName,
        preferredUnit,
        fitPreference,
        genderFocus,
      });
      setFeedback({ type: 'success', message: 'Fit preferences and account details updated.' });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: extractReadableError(err, 'Unable to save settings.'),
      });
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user.email) return;
    setResetBusy(true);
    setFeedback(null);
    try {
      await sendPasswordReset(user.email);
      setFeedback({
        type: 'success',
        message: `Password reset email dispatched to ${user.email}.`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: extractReadableError(err, 'Unable to send password reset email.'),
      });
    } finally {
      setResetBusy(false);
    }
  };

  const handleDownloadData = () => {
    try {
      const jsonText = exportUserPrivacyData();
      const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `fitora-privacy-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setFeedback({
        type: 'success',
        message: 'Your personal FITORA data export (JSON) has been downloaded.',
      });
    } catch {
      setFeedback({
        type: 'error',
        message: 'Unable to prepare JSON data export right now.',
      });
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteBusy(true);
    setFeedback(null);
    try {
      const result = await deleteUserAccount(deleteConfirmText);
      setFeedback({
        type: 'success',
        message: result.message,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: extractReadableError(err, 'Unable to delete account.'),
      });
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleSubmitSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    setSupportBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/support-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          subject: supportSubject,
          category: supportCategory,
          message: supportMessage,
        }),
      });
      const data = (await res.json()) as { error?: string; request?: SupportRequestRecord };
      if (!res.ok) {
        throw new Error(data.error || 'Unable to submit support inquiry.');
      }
      if (data.request) {
        setMyRequests((prev) => [data.request!, ...prev]);
      }
      setSupportSubject('');
      setSupportMessage('');
      setFeedback({ type: 'success', message: 'Support request submitted to FITORA support team.' });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: extractReadableError(err, 'Unable to submit support request.'),
      });
    } finally {
      setSupportBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 space-y-8 fitora-fade-in">
      <div className="space-y-2 border-b border-[#E6DFD3] dark:border-[#332C25] pb-6">
        <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
          Account &amp; Fit Preferences
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
          Profile Settings
        </h1>
        <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0]">
          Manage your identity, appearance theme, measurement defaults, and account session security.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-lg border text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 fitora-check-pop'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200 fitora-step-swap'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Theme Appearance Card */}
      <section className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-serif text-xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
              Interface Appearance
            </h2>
            <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0]">
              Switch between warm Ivory Light mode and Charcoal Espresso Dark mode.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#F2EDE4] dark:bg-[#231E1A] rounded-lg text-xs font-medium shrink-0">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md transition-colors fitora-pressable ${
                theme === 'light'
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#6B655E] dark:text-[#A89E94] hover:text-[#1C1917] dark:hover:text-[#FAF8F4]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md transition-colors fitora-pressable ${
                theme === 'dark'
                  ? 'bg-[#141210] text-[#FAF8F4] shadow-sm'
                  : 'text-[#6B655E] dark:text-[#A89E94] hover:text-[#1C1917] dark:hover:text-[#FAF8F4]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
          </div>
        </div>
      </section>

      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center gap-2 border-b border-[#E6DFD3] dark:border-[#332C25] pb-3">
          <UserCheck className="w-4 h-4 text-[#78563C] dark:text-[#C69B74]" />
          <h2 className="font-serif text-xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
            Personal &amp; Fit Defaults
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="set-fullname" className="block text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6]">
              Full Name
            </label>
            <input
              id="set-fullname"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4] focus:outline-none focus:border-[#78563C]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-email" className="block text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6]">
              Verified Email
            </label>
            <input
              id="set-email"
              type="email"
              readOnly
              value={profile?.email || user.email || ''}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F2EDE4] dark:bg-[#231E1A] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#6B655E] dark:text-[#A89E94]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-unit" className="block text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6]">
              Preferred Measurement Unit
            </label>
            <select
              id="set-unit"
              value={preferredUnit}
              onChange={(e) => setPreferredUnit(e.target.value as MeasurementUnit)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
            >
              <option value="cm">Centimetres (cm)</option>
              <option value="in">Inches (in)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-fit" className="block text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6]">
              Preferred Fit Style
            </label>
            <select
              id="set-fit"
              value={fitPreference}
              onChange={(e) => setFitPreference(e.target.value as FitPreference)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
            >
              <option value="Slim">Slim Fit</option>
              <option value="Regular">Regular Fit</option>
              <option value="Relaxed">Relaxed Fit</option>
              <option value="Oversized">Oversized Fit</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-gender" className="block text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6]">
              Catalog Focus
            </label>
            <select
              id="set-gender"
              value={genderFocus}
              onChange={(e) => setGenderFocus(e.target.value as GenderFocus)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
            >
              <option value="All">All Categories</option>
              <option value="Men">Menswear</option>
              <option value="Women">Womenswear</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6]">
              FIT DNA Identifier
            </span>
            <div className="px-3.5 py-2.5 text-sm font-mono bg-[#F2EDE4] dark:bg-[#231E1A] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]">
              {fitDnaSummary.fitDnaId}
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={busy}
            className="px-6 py-2.5 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-sm font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#D5AE88] transition-colors disabled:opacity-60 fitora-pressable"
          >
            {busy ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      <section className="bg-[#F2EDE4] dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#78563C] dark:text-[#C69B74]" />
          <h2 className="font-serif text-xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
            Security, Session &amp; Privacy
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-white dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#332C25] space-y-1">
            <span className="text-[#6B655E] dark:text-[#A89E94]">Authentication Provider</span>
            <p className="font-semibold text-[#1C1917] dark:text-[#FAF8F4] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>{authProvider}</span>
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#332C25] space-y-1">
            <span className="text-[#6B655E] dark:text-[#A89E94]">Account Role</span>
            <p className="font-mono font-semibold text-[#1C1917] dark:text-[#FAF8F4] uppercase">
              {profile?.role || 'user'}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#332C25] space-y-1">
            <span className="text-[#6B655E] dark:text-[#A89E94]">Session Token Expiry</span>
            <p className="font-mono font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
              {sessionExpiry}
            </p>
          </div>
        </div>

        <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0] leading-relaxed">
          All measurements, recommendation records, wardrobe entries, and FIT DNA summaries are
          protected by Supabase Row Level Security (`auth.uid()`) and isolated from other accounts.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={resetBusy}
            onClick={handlePasswordReset}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#FAF8F4] text-xs font-medium rounded-lg hover:border-[#78563C] transition-colors fitora-pressable"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{resetBusy ? 'Sending Email...' : 'Send Password Reset Email'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadData}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#FAF8F4] text-xs font-medium rounded-lg hover:border-[#78563C] transition-colors fitora-pressable"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export My FITORA Data (JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => signOutUser()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#FAF8F4] text-xs font-medium rounded-lg hover:border-[#78563C] transition-colors fitora-pressable"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Sign Out of Session</span>
          </button>
        </div>
      </section>

      {/* Privacy Notice & Self-Service Account Deletion */}
      <section className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1.5 border-b border-[#E6DFD3] dark:border-[#332C25] pb-4">
          <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
            Privacy &amp; Data Governance
          </p>
          <h2 className="font-serif text-xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
            Your Personal Fit Data Rights
          </h2>
          <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0] leading-relaxed">
            FITORA stores your body measurements, measurement timeline, wardrobe passport, fit feedback,
            price watchlists, and stylist profile solely to generate personalized clothing size recommendations
            and styling guidance for your account. Your private records are never shared publicly or sold, and
            external retailer shopping links open directly on the merchant&apos;s verified HTTPS website without
            transmitting your body measurements.
          </p>
        </div>

        {!deleteOpen ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                Delete Account &amp; Purge Stored Records
              </p>
              <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0]">
                Permanently remove your saved body measurements, history, wardrobe entries, saved items, and stylebook looks.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDeleteOpen(true);
                setDeleteConfirmText('');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-900 dark:text-red-200 text-xs font-medium rounded-lg hover:bg-red-100 dark:hover:bg-red-950/60 transition-colors shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Account</span>
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleDeleteAccount}
            className="p-5 rounded-xl bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-800/70 space-y-4"
          >
            <div className="flex items-start gap-2.5 text-red-900 dark:text-red-200">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-semibold">Confirm Permanent Account &amp; Data Deletion</p>
                <p className="leading-relaxed">
                  This action permanently erases your measurements, FIT DNA history, wardrobe passport,
                  saved collections, price watchlists, and stylist records, and signs you out immediately.
                  Type <strong className="font-mono">DELETE</strong> below to confirm.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <label htmlFor="delete-account-confirm" className="sr-only">
                Type DELETE to confirm account deletion
              </label>
              <input
                id="delete-account-confirm"
                type="text"
                required
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Type DELETE to confirm"
                className="flex-1 px-3.5 py-2 text-sm font-mono bg-white dark:bg-[#141210] border border-red-300 dark:border-red-800 rounded-lg text-[#1C1917] dark:text-[#FAF8F4] focus:outline-none focus:ring-2 focus:ring-red-600"
              />
              <button
                type="submit"
                disabled={deleteBusy || deleteConfirmText.trim() !== 'DELETE'}
                className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-medium rounded-lg transition-colors disabled:opacity-50"
              >
                {deleteBusy ? 'Deleting...' : 'Confirm Permanent Delete'}
              </button>
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => {
                  setDeleteOpen(false);
                  setDeleteConfirmText('');
                }}
                className="px-4 py-2 bg-white dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#FAF8F4] text-xs font-medium rounded-lg"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Support & Feedback Desk */}
      <section className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6DFD3] dark:border-[#332C25] pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#78563C] dark:text-[#C69B74]" />
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                Support &amp; Catalog Reports
              </h2>
              <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0]">
                Report an outdated size chart, broken retailer link, or account question for support review.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate('wardrobe')}
              className="px-3 py-1.5 text-xs font-medium bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#FAF8F4] rounded-lg hover:border-[#78563C]"
            >
              Fit Memory
            </button>
            <button
              type="button"
              onClick={() => navigate('privacy')}
              className="px-3 py-1.5 text-xs font-medium bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#FAF8F4] rounded-lg hover:border-[#78563C]"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => navigate('contact')}
              className="px-3 py-1.5 text-xs font-medium bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] rounded-lg"
            >
              Contact Support
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmitSupport} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              minLength={3}
              aria-label="Support subject"
              placeholder="Subject (e.g. Size chart discrepancy for Brand X)"
              value={supportSubject}
              onChange={(e) => setSupportSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
            />
            <select
              aria-label="Support category"
              value={supportCategory}
              onChange={(e) => setSupportCategory(e.target.value as SupportRequestCategory)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
            >
              <option value="general">General Inquiry</option>
              <option value="size_chart_report">Size Chart Report</option>
              <option value="broken_link">Broken Storefront Link</option>
              <option value="account_privacy">Account &amp; Privacy</option>
              <option value="integration">Shopping Integration</option>
            </select>
          </div>
          <textarea
            required
            minLength={5}
            rows={3}
            aria-label="Support details"
            placeholder="Describe the brand, garment category, or issue in detail..."
            value={supportMessage}
            onChange={(e) => setSupportMessage(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
          />
          <button
            type="submit"
            disabled={supportBusy}
            className="px-5 py-2.5 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-xs font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#D5AE88] transition-colors disabled:opacity-60 fitora-pressable"
          >
            {supportBusy ? 'Submitting...' : 'Submit Support Request'}
          </button>
        </form>

        {myRequests.length > 0 && (
          <div className="pt-4 border-t border-[#E6DFD3] dark:border-[#332C25] space-y-2">
            <p className="text-xs font-medium text-[#6B655E] dark:text-[#A89E94]">
              Your Recent Support Tickets
            </p>
            <div className="divide-y divide-[#E6DFD3] dark:divide-[#332C25]">
              {myRequests.map((req) => (
                <div key={req.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-medium text-[#1C1917] dark:text-[#FAF8F4]">{req.subject}</p>
                    <p className="text-[#6B655E] dark:text-[#A89E94]">
                      {req.category.replace('_', ' ')} · {req.createdAt.slice(0, 10)}
                      {req.adminNotes ? ` · Note: ${req.adminNotes}` : ''}
                    </p>
                  </div>
                  <span className="font-mono uppercase text-[11px] text-[#78563C] dark:text-[#C69B74] shrink-0">
                    {req.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
