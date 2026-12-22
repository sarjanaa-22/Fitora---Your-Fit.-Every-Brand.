import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  History,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useFitora } from '../context/FitoraContext.tsx';
import { AnimatedNumber } from '../components/Motion.tsx';
import { extractReadableError } from '../shared/errorUtils.ts';
import type { ChartCategoryGroup, FitFeedbackRecord, FitFeedbackType } from '../shared/types.ts';

const FIT_OUTCOMES: Array<{
  value: FitFeedbackType;
  label: string;
  hint: string;
}> = [
  { value: 'Too tight', label: 'Too Tight', hint: 'Signals sizing up on future matches' },
  { value: 'Too loose', label: 'Too Loose', hint: 'Signals sizing down on future matches' },
  { value: 'Perfect fit', label: 'Perfect Fit', hint: 'Confirms this size works reliably for you' },
  { value: 'Too long', label: 'Too Long', hint: 'Adds a length reminder for this brand' },
  { value: 'Too short', label: 'Too Short', hint: 'Adds a length reminder for this brand' },
];

const CATEGORIES: ChartCategoryGroup[] = [
  'Tops & Shirts',
  'Bottoms & Denim',
  'Kurtas & Ethnic',
  'Dresses',
  'Jackets & Activewear',
  'Footwear',
];

function formatOutcomeLabel(raw: string): string {
  const n = (raw || '').trim().toLowerCase();
  if (n === 'too tight') return 'Too Tight';
  if (n === 'too loose') return 'Too Loose';
  if (n === 'perfect fit') return 'Perfect Fit';
  if (n === 'too long') return 'Too Long';
  if (n === 'too short') return 'Too Short';
  return raw;
}

function outcomeToneClass(raw: string): string {
  const n = (raw || '').trim().toLowerCase();
  if (n === 'perfect fit' || n === 'comfortable') {
    return 'text-[#2D503C] dark:text-[#86B89A] border-[#B8D4C2] dark:border-[#365442] bg-[#F1F7F3] dark:bg-[#19261E]';
  }
  if (n === 'too tight' || n === 'too loose') {
    return 'text-[#78563C] dark:text-[#D8B899] border-[#DEC9B3] dark:border-[#5C4430] bg-[#FAF4EC] dark:bg-[#261E17]';
  }
  return 'text-[#5C402B] dark:text-[#C8BCB0] border-[#E6DFD3] dark:border-[#3A322A] bg-[#F2EDE4] dark:bg-[#211C18]';
}

export function WardrobePage() {
  const {
    user,
    emailVerified,
    navigate,
    brands,
    fitFeedbackHistory,
    submitProductFitFeedback,
    updateFitFeedback,
    deleteFitFeedback,
  } = useFitora();

  const sortedBrands = useMemo(
    () => [...brands].sort((a, b) => a.name.localeCompare(b.name)),
    [brands]
  );

  // New feedback form state
  const [brandId, setBrandId] = useState(sortedBrands[0]?.id || 'brand-uniqlo');
  const [category, setCategory] = useState<string>('Tops & Shirts');
  const [productName, setProductName] = useState('');
  const [wornSize, setWornSize] = useState('');
  const [recommendedSize, setRecommendedSize] = useState('');
  const [feedbackType, setFeedbackType] = useState<FitFeedbackType>('Perfect fit');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Filter & edit state
  const [outcomeFilter, setOutcomeFilter] = useState<'all' | FitFeedbackType>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBrandId, setEditBrandId] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editProductName, setEditProductName] = useState('');
  const [editWornSize, setEditWornSize] = useState('');
  const [editFeedbackType, setEditFeedbackType] = useState<FitFeedbackType>('Perfect fit');
  const [editNotes, setEditNotes] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredFeedback = useMemo(() => {
    if (outcomeFilter === 'all') return fitFeedbackHistory;
    const target = outcomeFilter.toLowerCase();
    return fitFeedbackHistory.filter((f) => f.feedbackType.trim().toLowerCase() === target);
  }, [fitFeedbackHistory, outcomeFilter]);

  const summaryCounts = useMemo(() => {
    const counts = { tight: 0, loose: 0, perfect: 0, length: 0 };
    for (const f of fitFeedbackHistory) {
      const n = f.feedbackType.trim().toLowerCase();
      if (n === 'too tight') counts.tight++;
      else if (n === 'too loose') counts.loose++;
      else if (n === 'perfect fit' || n === 'comfortable') counts.perfect++;
      else if (n === 'too long' || n === 'too short') counts.length++;
    }
    return counts;
  }, [fitFeedbackHistory]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    if (!user || !emailVerified) {
      setError('Sign in with a verified account to save Fit Memory feedback.');
      return;
    }
    if (!wornSize.trim()) {
      setError('Enter the size you actually tried or wore.');
      return;
    }
    const brand = sortedBrands.find((b) => b.id === brandId);
    setSaving(true);
    try {
      await submitProductFitFeedback({
        brandId,
        brandName: brand?.name || brandId,
        category,
        productName: productName.trim() || undefined,
        recommendedSize: recommendedSize.trim() || wornSize.trim(),
        wornSize: wornSize.trim(),
        feedbackType,
        notes: notes.trim(),
      });
      setProductName('');
      setWornSize('');
      setRecommendedSize('');
      setNotes('');
      setStatusMessage(
        'Saved to your private Fit Memory. Future recommendations for this brand and category will use it automatically.'
      );
    } catch (err) {
      setError(extractReadableError(err, 'Could not save fit feedback.'));
    } finally {
      setSaving(false);
    }
  };

  const beginEdit = (item: FitFeedbackRecord) => {
    setError(null);
    setStatusMessage(null);
    setConfirmDeleteId(null);
    setEditingId(item.id);
    setEditBrandId(item.brandId);
    setEditCategory(item.category);
    setEditProductName(item.productName || '');
    setEditWornSize(item.wornSize);
    setEditFeedbackType(item.feedbackType);
    setEditNotes(item.notes || '');
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const handleSaveEdit = async (id: string) => {
    if (!editWornSize.trim()) {
      setError('Size worn cannot be empty.');
      return;
    }
    setError(null);
    setStatusMessage(null);
    setEditSaving(true);
    try {
      const brand = sortedBrands.find((b) => b.id === editBrandId);
      await updateFitFeedback(id, {
        brandId: editBrandId,
        brandName: brand?.name || editBrandId,
        category: editCategory,
        productName: editProductName,
        wornSize: editWornSize,
        feedbackType: editFeedbackType,
        notes: editNotes,
      });
      setEditingId(null);
      setStatusMessage('Fit Memory entry updated. Future size advice reflects this change.');
    } catch (err) {
      setError(extractReadableError(err, 'Could not update fit feedback.'));
    } finally {
      setEditSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setStatusMessage(null);
    setDeletingId(id);
    try {
      await deleteFitFeedback(id);
      setConfirmDeleteId(null);
      if (editingId === id) setEditingId(null);
      setStatusMessage('Fit Memory entry deleted.');
    } catch (err) {
      setError(extractReadableError(err, 'Could not delete fit feedback.'));
    } finally {
      setDeletingId(null);
    }
  };

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-16">
        <div className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-2xl p-8 sm:p-10 text-center space-y-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#78563C] dark:text-[#C8A684]">
            Fit Memory
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#1C1917] dark:text-[#FAF8F4]">
            Learns from what you actually wear
          </h1>
          <p className="text-sm text-[#6B655E] dark:text-[#B8AEA2] max-w-xl mx-auto leading-relaxed">
            Sign in to log how brands really fit you—Too Tight, Too Loose, Perfect Fit, Too Long, or Too Short. Your private notes automatically adjust future size recommendations.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('auth', undefined, 'signup')}
              className="px-5 py-2.5 bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917] text-sm font-medium rounded-lg hover:opacity-90 transition cursor-pointer"
            >
              Sign Up Free
            </button>
            <button
              type="button"
              onClick={() => navigate('auth', undefined, 'signin')}
              className="px-5 py-2.5 border border-[#D8CBB8] dark:border-[#4A4036] text-[#1C1917] dark:text-[#FAF8F4] text-sm font-medium rounded-lg hover:bg-[#F2EDE4] dark:hover:bg-[#26201B] transition cursor-pointer"
            >
              Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E6DFD3] dark:border-[#332C25]">
        <div className="space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#78563C] dark:text-[#C8A684]">
            Private Fit Memory
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#1C1917] dark:text-[#FAF8F4] leading-tight">
            Learns from your real fit experience
          </h1>
          <p className="text-sm text-[#6B655E] dark:text-[#B8AEA2] max-w-2xl leading-relaxed">
            Record how each brand and size actually felt. When you log <strong className="font-medium text-[#1C1917] dark:text-[#FAF8F4]">Too Tight</strong> or <strong className="font-medium text-[#1C1917] dark:text-[#FAF8F4]">Too Loose</strong>, Size Intelligence and Fit Prediction automatically adjust future recommendations—without altering your body measurements.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('recommendations')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#D8CBB8] dark:border-[#4A4036] rounded-lg text-[#1C1917] dark:text-[#FAF8F4] hover:bg-[#F2EDE4] dark:hover:bg-[#26201B] transition cursor-pointer self-start md:self-auto"
        >
          See Fit Predictions <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Concise real metrics row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="fitora-card-hover bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B655E] dark:text-[#A3988C]">Total Entries</p>
          <p className="mt-1.5 font-mono text-2xl font-medium text-[#1C1917] dark:text-[#FAF8F4]">
            <AnimatedNumber value={fitFeedbackHistory.length} />
          </p>
        </div>
        <div className="fitora-card-hover bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B655E] dark:text-[#A3988C]">Perfect Fit</p>
          <p className="mt-1.5 font-mono text-2xl font-medium text-[#2D503C] dark:text-[#86B89A]">
            <AnimatedNumber value={summaryCounts.perfect} />
          </p>
        </div>
        <div className="fitora-card-hover bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B655E] dark:text-[#A3988C]">Tight / Loose</p>
          <p className="mt-1.5 font-mono text-2xl font-medium text-[#78563C] dark:text-[#D8B899] tabular-nums">
            <AnimatedNumber value={summaryCounts.tight} /> / <AnimatedNumber value={summaryCounts.loose} />
          </p>
        </div>
        <div className="fitora-card-hover bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B655E] dark:text-[#A3988C]">Length Notes</p>
          <p className="mt-1.5 font-mono text-2xl font-medium text-[#1C1917] dark:text-[#FAF8F4]">
            <AnimatedNumber value={summaryCounts.length} />
          </p>
        </div>
      </div>

      {/* Feedback alerts */}
      {error && (
        <div
          role="alert"
          className="fitora-step-swap flex items-start gap-2.5 p-3.5 rounded-xl border border-[#DFC0B8] dark:border-[#5C3A32] bg-[#FCF3F1] dark:bg-[#291B18] text-sm text-[#7A2E1E] dark:text-[#E5A799]"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {statusMessage && (
        <div
          role="status"
          className="fitora-check-pop flex items-start gap-2.5 p-3.5 rounded-xl border border-[#B8D4C2] dark:border-[#365442] bg-[#F1F7F3] dark:bg-[#19261E] text-sm text-[#2D503C] dark:text-[#86B89A]"
        >
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Add Fit Feedback Form */}
        <section className="lg:col-span-5 bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#78563C] dark:text-[#C8A684]" />
            <h2 className="font-serif text-xl text-[#1C1917] dark:text-[#FAF8F4]">
              Log Fit Feedback
            </h2>
          </div>

          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="fm-brand" className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                Brand
              </label>
              <select
                id="fm-brand"
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4] focus:outline-none focus:border-[#78563C]"
              >
                {sortedBrands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="fm-category" className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                  Category
                </label>
                <select
                  id="fm-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4] focus:outline-none focus:border-[#78563C]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="fm-size" className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                  Size Worn <span className="text-[#A8583B]">*</span>
                </label>
                <input
                  id="fm-size"
                  type="text"
                  required
                  value={wornSize}
                  onChange={(e) => setWornSize(e.target.value)}
                  placeholder="e.g. M, 32, UK 8"
                  className="w-full px-3 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4] focus:outline-none focus:border-[#78563C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="fm-product" className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                  Garment Name (optional)
                </label>
                <input
                  id="fm-product"
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g. Oxford Shirt"
                  className="w-full px-3 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4] focus:outline-none focus:border-[#78563C]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="fm-rec" className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                  Size Suggested (optional)
                </label>
                <input
                  id="fm-rec"
                  type="text"
                  value={recommendedSize}
                  onChange={(e) => setRecommendedSize(e.target.value)}
                  placeholder="e.g. L"
                  className="w-full px-3 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4] focus:outline-none focus:border-[#78563C]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                How did it fit?
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {FIT_OUTCOMES.map((opt) => {
                  const active = feedbackType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFeedbackType(opt.value)}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition cursor-pointer ${
                        active
                          ? 'bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917] border-[#1C1917] dark:border-[#FAF8F4]'
                          : 'bg-[#FAF8F4] dark:bg-[#141210] text-[#1C1917] dark:text-[#FAF8F4] border-[#E6DFD3] dark:border-[#3A322A] hover:border-[#78563C]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#6B655E] dark:text-[#A3988C]">
                {FIT_OUTCOMES.find((o) => o.value === feedbackType)?.hint}
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fm-notes" className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                Notes (optional)
              </label>
              <textarea
                id="fm-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Snug across the shoulders after washing"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4] focus:outline-none focus:border-[#78563C] resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving || !emailVerified}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917] text-sm font-medium rounded-lg hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Fit Feedback'}
            </button>

            {!emailVerified && (
              <p className="text-[11px] text-[#78563C] dark:text-[#C8A684]">
                Verify your email address first to save Fit Memory entries.
              </p>
            )}
          </form>
        </section>

        {/* Saved Fit Memory History */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#78563C] dark:text-[#C8A684]" />
              <h2 className="font-serif text-xl text-[#1C1917] dark:text-[#FAF8F4]">
                Saved Feedback History
              </h2>
            </div>

            <select
              aria-label="Filter fit memory by outcome"
              value={outcomeFilter}
              onChange={(e) => setOutcomeFilter(e.target.value as 'all' | FitFeedbackType)}
              className="px-3 py-1.5 text-xs bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
            >
              <option value="all">All outcomes ({fitFeedbackHistory.length})</option>
              {FIT_OUTCOMES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {filteredFeedback.length === 0 ? (
            <div className="bg-white dark:bg-[#1C1815] border border-dashed border-[#D8CBB8] dark:border-[#3A322A] rounded-2xl p-10 text-center space-y-2">
              <p className="font-serif text-lg text-[#1C1917] dark:text-[#FAF8F4]">
                {fitFeedbackHistory.length === 0 ? 'No fit feedback logged yet' : 'No entries match this filter'}
              </p>
              <p className="text-xs text-[#6B655E] dark:text-[#A3988C] max-w-sm mx-auto">
                {fitFeedbackHistory.length === 0
                  ? 'Add how a shirt, pair of jeans, kurta, or shoe actually fit you on the left. FITORA will remember it privately for your account.'
                  : 'Switch the outcome filter back to All outcomes to view every entry.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFeedback.map((item) => {
                const isEditing = editingId === item.id;
                const isConfirmingDelete = confirmDeleteId === item.id;
                return (
                  <article
                    key={item.id}
                    className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-2xl p-5 space-y-3"
                  >
                    {isEditing ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <select
                            aria-label="Edit brand"
                            value={editBrandId}
                            onChange={(e) => setEditBrandId(e.target.value)}
                            className="px-3 py-2 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
                          >
                            {sortedBrands.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name}
                              </option>
                            ))}
                          </select>
                          <select
                            aria-label="Edit category"
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value)}
                            className="px-3 py-2 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
                          >
                            {CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            aria-label="Edit garment name"
                            value={editProductName}
                            onChange={(e) => setEditProductName(e.target.value)}
                            placeholder="Garment name (optional)"
                            className="px-3 py-2 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
                          />
                          <input
                            type="text"
                            aria-label="Edit size worn"
                            value={editWornSize}
                            onChange={(e) => setEditWornSize(e.target.value)}
                            placeholder="Size worn"
                            className="px-3 py-2 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
                          />
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {FIT_OUTCOMES.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setEditFeedbackType(opt.value)}
                              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition ${
                                editFeedbackType === opt.value
                                  ? 'bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917] border-[#1C1917] dark:border-[#FAF8F4]'
                                  : 'border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#FAF8F4]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>

                        <textarea
                          rows={2}
                          aria-label="Edit notes"
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          placeholder="Notes"
                          className="w-full px-3 py-2 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4] resize-none"
                        />

                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#6B655E] dark:text-[#B8AEA2] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" /> Cancel
                          </button>
                          <button
                            type="button"
                            disabled={editSaving}
                            onClick={() => void handleSaveEdit(item.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917] rounded-lg cursor-pointer disabled:opacity-50"
                          >
                            <Save className="w-3.5 h-3.5" /> {editSaving ? 'Saving...' : 'Save Changes'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-medium text-sm text-[#1C1917] dark:text-[#FAF8F4]">
                                {item.brandName}
                              </h3>
                              <span className="text-xs text-[#6B655E] dark:text-[#A3988C]">·</span>
                              <span className="text-xs text-[#6B655E] dark:text-[#A3988C]">
                                {item.category}
                              </span>
                            </div>
                            {item.productName && (
                              <p className="text-xs text-[#6B655E] dark:text-[#B8AEA2]">
                                {item.productName}
                              </p>
                            )}
                          </div>

                          <span
                            className={`px-2.5 py-1 text-[11px] font-medium border rounded-md ${outcomeToneClass(
                              item.feedbackType
                            )}`}
                          >
                            {formatOutcomeLabel(item.feedbackType)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#6B655E] dark:text-[#B8AEA2] pt-2 border-t border-[#F2EDE4] dark:border-[#2A241E]">
                          <span>
                            Size worn:{' '}
                            <strong className="font-mono text-[#1C1917] dark:text-[#FAF8F4]">
                              {item.wornSize}
                            </strong>
                          </span>
                          {item.recommendedSize && item.recommendedSize !== 'See Chart' && (
                            <span>
                              Suggested:{' '}
                              <span className="font-mono text-[#1C1917] dark:text-[#FAF8F4]">
                                {item.recommendedSize}
                              </span>
                            </span>
                          )}
                          <span>
                            {new Date(item.createdAt).toLocaleDateString(undefined, {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>

                        {item.notes && (
                          <p className="text-xs text-[#4A4540] dark:text-[#C8BCB0] italic">
                            “{item.notes}”
                          </p>
                        )}

                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => beginEdit(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-[#E6DFD3] dark:border-[#3A322A] rounded-md text-[#1C1917] dark:text-[#FAF8F4] hover:bg-[#F2EDE4] dark:hover:bg-[#26201B] transition cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>

                          {isConfirmingDelete ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={deletingId === item.id}
                                onClick={() => void handleDelete(item.id)}
                                className="px-2.5 py-1 text-xs font-medium bg-[#7A2E1E] text-white rounded-md cursor-pointer disabled:opacity-50"
                              >
                                {deletingId === item.id ? 'Deleting...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 text-xs text-[#6B655E] dark:text-[#A3988C] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-[#E6DFD3] dark:border-[#3A322A] rounded-md text-[#7A2E1E] dark:text-[#E5A799] hover:bg-[#FCF3F1] dark:hover:bg-[#291B18] transition cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" /> Delete
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
