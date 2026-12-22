import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, Ruler, ShieldCheck } from 'lucide-react';
import { useFitora } from '../context/FitoraContext.tsx';
import { AnimatedNumber, ProgressBar, RevealOnScroll } from '../components/Motion.tsx';
import { extractReadableError } from '../shared/errorUtils.ts';
import { formatMeasurement } from '../shared/sizingEngine.ts';
import type { FitDnaSummary, FitPreference, MeasurementUnit } from '../shared/types.ts';

const FIT_STYLES: Array<{ value: FitPreference; summary: string }> = [
  { value: 'Slim', summary: 'Closer tailoring along chest, waist, and shoulders.' },
  { value: 'Regular', summary: 'Balanced everyday block following standard brand grading.' },
  { value: 'Relaxed', summary: 'Added ease across torso and seat for effortless movement.' },
  { value: 'Oversized', summary: 'Deliberate boxy or dropped drape (+5 cm garment ease).' },
];

export function FitDnaPage() {
  const {
    user,
    emailVerified,
    profile,
    measurements,
    fitDnaSummary,
    fitFeedbackHistory,
    recommendations,
    saveProfilePreferences,
    navigate,
  } = useFitora();

  const [displayUnit, setDisplayUnit] = useState<MeasurementUnit>(
    profile?.preferredUnit || measurements.unit || 'cm'
  );
  const [backendSummary, setBackendSummary] = useState<FitDnaSummary | null>(null);
  const [updatingFit, setUpdatingFit] = useState(false);
  const [fitFeedbackNotice, setFitFeedbackNotice] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.preferredUnit) {
      setDisplayUnit(profile.preferredUnit);
    }
  }, [profile?.preferredUnit]);

  useEffect(() => {
    if (!user || !emailVerified) return;
    let cancelled = false;
    const syncSummary = async () => {
      try {
        const res = await fetch('/api/fit-dna/summary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fitDnaCode: profile?.fitDnaCode,
            uid: user.id,
            measurements,
            fitPreference: profile?.fitPreference || 'Regular',
            fitFeedbackHistory,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { summary?: FitDnaSummary };
          if (!cancelled && data.summary) {
            setBackendSummary(data.summary);
          }
        }
      } catch {
        // Fallback smoothly to context fitDnaSummary
      }
    };
    void syncSummary();
    return () => {
      cancelled = true;
    };
  }, [
    user?.id,
    emailVerified,
    profile?.fitDnaCode,
    profile?.fitPreference,
    measurements,
    fitFeedbackHistory,
  ]);

  if (!user || !emailVerified) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-8 space-y-5 text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
            Protected Fit Identity
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
            Sign in to view your FIT DNA
          </h1>
          <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0]">
            Your FIT DNA summarizes your saved proportions, fit preferences, and cross-brand
            sizing differences privately under your account.
          </p>
          <button
            type="button"
            onClick={() => navigate('auth')}
            className="px-6 py-3 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-sm font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#D5AE88] transition-colors"
          >
            {user && !emailVerified ? 'Verify Email to Continue' : 'Sign In / Create Account'}
          </button>
        </div>
      </div>
    );
  }

  const summary = backendSummary || fitDnaSummary;
  const activeFit = profile?.fitPreference || 'Regular';
  const memberName =
    profile?.fullName ||
    profile?.displayName ||
    user.email?.split('@')[0] ||
    'Member';

  const handleFitChange = async (nextFit: FitPreference) => {
    if (nextFit === activeFit) return;
    setUpdatingFit(true);
    setFitFeedbackNotice(null);
    try {
      await saveProfilePreferences({
        displayName: memberName,
        preferredUnit: profile?.preferredUnit || measurements.unit || 'cm',
        fitPreference: nextFit,
        genderFocus: profile?.genderFocus || 'All',
      });
      setFitFeedbackNotice(`Preferred fit style updated to ${nextFit}. All brand matches recalculated.`);
    } catch (err: unknown) {
      setFitFeedbackNotice(extractReadableError(err, 'Unable to update fit style.'));
    } finally {
      setUpdatingFit(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-10">
      {/* Header & FIT DNA Identifier */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#E6DFD3] dark:border-[#3A322A] pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
            FIT DNA · Personal Fit Identity
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
            {memberName}&apos;s Fit Identity
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B655E] dark:text-[#B5AAA0]">
            <span className="font-mono font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
              Profile ID: {summary.fitDnaId}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#78563C] dark:text-[#C69B74]">
              <Lock className="w-3.5 h-3.5" />
              <span>Private to your verified account (measurements never exposed publicly)</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F2EDE4] dark:bg-[#141210] rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => setDisplayUnit('cm')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                displayUnit === 'cm'
                  ? 'bg-white dark:bg-[#231E1A] text-[#1C1917] dark:text-[#FAF8F4] shadow-sm'
                  : 'text-[#6B655E] dark:text-[#A89E94]'
              }`}
            >
              cm
            </button>
            <button
              type="button"
              onClick={() => setDisplayUnit('in')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                displayUnit === 'in'
                  ? 'bg-white dark:bg-[#231E1A] text-[#1C1917] dark:text-[#FAF8F4] shadow-sm'
                  : 'text-[#6B655E] dark:text-[#A89E94]'
              }`}
            >
              in
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('measurements')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-xs font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#D5AE88] transition-colors"
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>Calibrate Measurements</span>
          </button>
        </div>
      </div>

      {/* 4-Column Identity Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-b border-[#E6DFD3] dark:border-[#3A322A] pb-8">
        <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-5 space-y-1">
          <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0]">FIT DNA Identifier</p>
          <p className="font-mono text-lg font-semibold text-[#1C1917] dark:text-[#FAF8F4] tabular-nums">
            {summary.fitDnaId}
          </p>
          <p className="text-[11px] text-[#78563C] dark:text-[#C69B74]">Private account key</p>
        </div>

        <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-5 space-y-1.5 fitora-card-hover">
          <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0]">
            Profile Completeness ({summary.measurementCategory === 'Womens' ? "Women's" : summary.measurementCategory === 'Mens' ? "Men's" : 'Footwear'})
          </p>
          <p className="font-mono text-xl font-semibold text-[#1C1917] dark:text-[#FAF8F4] tabular-nums">
            <AnimatedNumber value={summary.completenessPct} suffix="%" />
          </p>
          <ProgressBar
            value={summary.completenessPct}
            ariaLabel="FIT DNA profile completeness"
            trackClassName="h-1 bg-[#F2EDE4] dark:bg-[#2A241E]"
          />
          <p className="text-[11px] text-[#6B655E] dark:text-[#B5AAA0] tabular-nums">
            {summary.recordedCount} of {summary.totalFieldsCount} category metrics recorded
          </p>
        </div>

        <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-5 space-y-1 fitora-card-hover">
          <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0]">Preferred Fit Style</p>
          <p className="font-serif text-2xl font-medium text-[#1C1917] dark:text-[#FAF8F4]">
            {activeFit}
          </p>
          <p className="text-[11px] text-[#6B655E] dark:text-[#B5AAA0]">Applied across every brand</p>
        </div>

        <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-5 space-y-1 fitora-card-hover">
          <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0]">Saved Fit Records</p>
          <p className="font-mono text-xl font-semibold text-[#1C1917] dark:text-[#FAF8F4] tabular-nums">
            <AnimatedNumber value={recommendations.length} />
          </p>
          <p className="text-[11px] text-[#6B655E] dark:text-[#B5AAA0]">
            Pinned &amp; historical lookups
          </p>
        </div>
      </div>

      {/* Main Split: Body Proportion Visual + Preferred Fit Style */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Visual Body Measurement & Proportion Profile */}
        <section className="lg:col-span-7 bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 sm:p-7 space-y-6">
          <div className="flex items-center justify-between border-b border-[#E6DFD3] dark:border-[#332C25] pb-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                Body Proportion Profile
              </h2>
              <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0] mt-0.5">
                Live measurement snapshot driving all brand recommendations
              </p>
            </div>
            <span className="font-mono text-xs text-[#78563C] dark:text-[#C69B74] tabular-nums">
              {measurements.heightCm ? formatMeasurement(measurements.heightCm, displayUnit) : 'Height —'}
              {' · '}
              {measurements.weightKg ? `${measurements.weightKg} kg` : 'Weight —'}
            </span>
          </div>

          {summary.recordedCount === 0 ? (
            <div className="py-10 text-center space-y-4">
              <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0]">
                Record your measurements once to activate your proportion map and cross-brand FIT DNA.
              </p>
              <button
                type="button"
                onClick={() => navigate('measurements')}
                className="px-5 py-2.5 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-xs font-medium rounded-lg"
              >
                Add Body Measurements
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {summary.proportionProfile.map((prop) => {
                const val = prop.valueCm;
                const pct =
                  val && val > 0
                    ? Math.max(
                        8,
                        Math.min(
                          100,
                          Math.round(
                            ((val - prop.referenceLowCm) /
                              Math.max(1, prop.referenceHighCm - prop.referenceLowCm)) *
                              100
                          )
                        )
                      )
                    : 0;
                return (
                  <div key={prop.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                        {prop.label}
                      </span>
                      <span className="font-mono text-[#1C1917] dark:text-[#FAF8F4] tabular-nums">
                        {val ? formatMeasurement(val, displayUnit) : 'Missing'}
                      </span>
                    </div>
                    <ProgressBar
                      value={pct}
                      trackClassName="h-2 bg-[#F2EDE4] dark:bg-[#231E1A]"
                      barClassName="bg-[#78563C] dark:bg-[#C69B74]"
                    />
                    <div className="flex items-center justify-between text-[11px] text-[#6B655E] dark:text-[#B5AAA0] font-mono tabular-nums">
                      <span>{formatMeasurement(prop.referenceLowCm, displayUnit)}</span>
                      <span>{val ? 'Recorded' : 'Missing — add to improve fit accuracy'}</span>
                      <span>{formatMeasurement(prop.referenceHighCm, displayUnit)}</span>
                    </div>
                  </div>
                );
              })}

              {summary.missingMeasurements.length > 0 && (
                <div className="pt-3 border-t border-[#E6DFD3] dark:border-[#332C25] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <p className="text-[#6B655E] dark:text-[#B5AAA0]">
                    <span className="font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                      Missing {summary.measurementCategory === 'Womens' ? "Women's" : summary.measurementCategory === 'Mens' ? "Men's" : 'Footwear'} metrics:{' '}
                    </span>
                    {summary.missingMeasurements.join(', ')}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('measurements')}
                    className="text-xs font-medium text-[#78563C] dark:text-[#C69B74] hover:underline shrink-0"
                  >
                    Add Missing Metrics →
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Fit Preference & Frequently Recommended Sizes */}
        <aside className="lg:col-span-5 space-y-6">
          <section className="bg-[#F2EDE4] dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                Preferred Fit Style
              </h2>
              <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0] mt-1">
                Changing your fit style updates recommendations immediately across all brands.
              </p>
            </div>

            <div className="space-y-2.5">
              {FIT_STYLES.map((style) => {
                const selected = activeFit === style.value;
                return (
                  <button
                    key={style.value}
                    type="button"
                    disabled={updatingFit}
                    onClick={() => handleFitChange(style.value)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors fitora-pressable ${
                      selected
                        ? 'bg-white dark:bg-[#231E1A] border-[#78563C] dark:border-[#C69B74]'
                        : 'bg-[#FAF8F4]/70 dark:bg-[#141210]/70 border-[#E6DFD3] dark:border-[#3A322A] hover:bg-white dark:hover:bg-[#231E1A]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                        {style.value} Fit
                      </span>
                      {selected && (
                        <span className="text-xs font-medium text-[#78563C] dark:text-[#C69B74]">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0] mt-1">
                      {style.summary}
                    </p>
                  </button>
                );
              })}
            </div>

            {fitFeedbackNotice && (
              <div className="p-3 rounded-lg bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] text-xs text-[#1C1917] dark:text-[#FAF8F4] flex items-center gap-2 fitora-check-pop">
                <CheckCircle2 className="w-4 h-4 text-[#78563C] dark:text-[#C69B74] shrink-0" />
                <span>{fitFeedbackNotice}</span>
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E6DFD3] dark:border-[#332C25] pb-3">
              <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                Frequently Recommended Sizes
              </h2>
              <span className="text-xs text-[#6B655E] dark:text-[#B5AAA0]">
                Across reference charts
              </span>
            </div>

            {summary.frequentlyRecommendedSizes.length === 0 ? (
              <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0]">
                Enter chest and waist measurements to see your most common sizes across brands.
              </p>
            ) : (
              <div className="divide-y divide-[#E6DFD3] dark:divide-[#332C25]">
                {summary.frequentlyRecommendedSizes.map((item) => (
                  <div
                    key={item.size}
                    className="py-2.5 flex items-center justify-between text-sm"
                  >
                    <span className="font-mono font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                      {item.size}
                    </span>
                    <span className="text-xs text-[#6B655E] dark:text-[#B5AAA0] tabular-nums">
                      Matched in {item.count} brand chart{item.count === 1 ? '' : 's'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>

      {/* Brand-Wise Sizing Differences */}
      <RevealOnScroll>
        <section className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6DFD3] dark:border-[#332C25] pb-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                Brand-Wise Sizing Differences
              </h2>
              <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0] mt-1">
                One FIT DNA mapped across Indian &amp; international sizing systems. Demonstration
                reference charts are explicitly labelled.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('recommendations')}
              className="text-xs font-medium text-[#78563C] dark:text-[#C69B74] hover:text-[#5C402B] dark:hover:text-[#D5AE88] inline-flex items-center gap-1 fitora-arrow-link"
            >
              <span>Open Full Category Matrix</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

        {summary.brandSizeSpread.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0]">
              Complete your chest, waist, and hip measurements to inspect how different brands grade your proportions.
            </p>
            <button
              type="button"
              onClick={() => navigate('measurements')}
              className="px-4 py-2 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-xs font-medium rounded-lg"
            >
              Update Measurements
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E6DFD3] dark:border-[#3A322A] text-[#6B655E] dark:text-[#B5AAA0]">
                  <th className="py-2.5 pr-4 font-medium">Brand</th>
                  <th className="py-2.5 pr-4 font-medium">Origin / Block</th>
                  <th className="py-2.5 pr-4 font-medium">Primary Category</th>
                  <th className="py-2.5 pr-4 font-medium">Recommended Size</th>
                  <th className="py-2.5 pr-4 font-medium">Confidence</th>
                  <th className="py-2.5 font-medium text-right">Chart Basis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD3] dark:divide-[#332C25]">
                {summary.brandSizeSpread.map((row) => (
                  <tr key={row.brandId} className="hover:bg-[#FAF8F4] dark:hover:bg-[#141210]">
                    <td className="py-3 pr-4 font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                      <button
                        type="button"
                        onClick={() => {
                          navigate('size-finder');
                        }}
                        className="hover:text-[#78563C] dark:hover:text-[#C69B74] hover:underline text-left"
                      >
                        {row.brandName}
                      </button>
                    </td>
                    <td className="py-3 pr-4 text-[#6B655E] dark:text-[#B5AAA0]">
                      {row.country} · {row.fitStandard}
                    </td>
                    <td className="py-3 pr-4 text-[#6B655E] dark:text-[#B5AAA0]">
                      {row.categoryGroup}
                    </td>
                    <td className="py-3 pr-4 font-mono text-sm font-semibold text-[#78563C] dark:text-[#C69B74]">
                      {row.recommendedSize}
                    </td>
                    <td className="py-3 pr-4 font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                      {row.confidenceLabel}
                    </td>
                    <td className="py-3 text-right text-[#6B655E] dark:text-[#B5AAA0]">
                      {row.chartVerificationStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

          <div className="pt-2 flex items-center gap-2 text-xs text-[#6B655E] dark:text-[#B5AAA0]">
            <ShieldCheck className="w-4 h-4 text-[#78563C] dark:text-[#C69B74] shrink-0" />
            <span>
              FIT DNA never exposes raw body measurements publicly. Your ID ({summary.fitDnaId}) is
              private to your verified session.
            </span>
          </div>
        </section>
      </RevealOnScroll>
    </div>
  );
}
