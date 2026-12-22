import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Info,
  Ruler,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useFitora } from '../context/FitoraContext.tsx';
import { ProgressBar } from '../components/Motion.tsx';
import { computeSizeRecommendation, cmToInches } from '../shared/sizingEngine.ts';
import type { ChartCategoryGroup } from '../shared/types.ts';

function formatMeasureLabel(cm: number, unit: 'cm' | 'in'): string {
  return unit === 'in' ? `${cmToInches(cm)} in` : `${cm} cm`;
}

const CATEGORIES: ChartCategoryGroup[] = [
  'Tops & Shirts',
  'Bottoms & Denim',
  'Kurtas & Ethnic',
  'Dresses',
  'Jackets & Activewear',
  'Footwear',
];

function verdictStyle(verdict: string): string {
  if (verdict === 'Ideal Fit') return 'text-[#2D503C] dark:text-[#86B89A]';
  if (verdict === 'Outside Range') return 'text-[#7A2E1E] dark:text-[#E5A799]';
  return 'text-[#78563C] dark:text-[#D8B899]';
}

export function RecommendationsPage() {
  const {
    user,
    profile,
    navigate,
    brands,
    sizeCharts,
    measurements: activeMeasurements,
    fitFeedbackHistory,
    recommendations: recommendationHistory,
    deleteRecommendationRecord,
    saveRecommendationRecord,
  } = useFitora();
  const effectiveFitPreference = profile?.fitPreference || 'Regular';

  const sortedBrands = useMemo(
    () => [...brands].sort((a, b) => a.name.localeCompare(b.name)),
    [brands]
  );

  const [selectedBrandId, setSelectedBrandId] = useState(
    sortedBrands.find((b) => sizeCharts.some((c) => c.brandId === b.id))?.id ||
      sortedBrands[0]?.id ||
      ''
  );
  const [selectedCategory, setSelectedCategory] = useState<ChartCategoryGroup>('Tops & Shirts');
  const [savingSnapshot, setSavingSnapshot] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const selectedBrand = useMemo(
    () => sortedBrands.find((b) => b.id === selectedBrandId) || sortedBrands[0],
    [sortedBrands, selectedBrandId]
  );

  const matchingChart = useMemo(() => {
    if (!selectedBrand) return null;
    return (
      sizeCharts.find(
        (sc) => sc.brandId === selectedBrand.id && sc.categoryGroup === selectedCategory
      ) || null
    );
  }, [sizeCharts, selectedBrand, selectedCategory]);

  const prediction = useMemo(() => {
    if (!selectedBrand) return null;
    return computeSizeRecommendation({
      brandId: selectedBrand.id,
      brandName: selectedBrand.name,
      categoryGroup: selectedCategory,
      fitPreference: effectiveFitPreference,
      measurements: activeMeasurements,
      sizeChart: matchingChart,
      fitFeedbackHistory,
    });
  }, [selectedBrand, selectedCategory, effectiveFitPreference, activeMeasurements, matchingChart, fitFeedbackHistory]);

  const hasSavedMeasurements = Boolean(
    activeMeasurements.chestCm ||
      activeMeasurements.waistCm ||
      activeMeasurements.hipsCm ||
      activeMeasurements.shoulderCm ||
      activeMeasurements.footLengthCm ||
      activeMeasurements.heightCm
  );

  const hasIncompleteInputs =
    !prediction ||
    !prediction.recommendedSize ||
    (prediction.missingFields && prediction.missingFields.length > 0) ||
    !prediction.confidenceCalibrated;

  const handleSavePrediction = async () => {
    if (!user || !selectedBrand || !prediction || !prediction.recommendedSize) return;
    setSavingSnapshot(true);
    setSavedNotice(null);
    try {
      await saveRecommendationRecord({
        brandId: selectedBrand.id,
        brandName: selectedBrand.name,
        category: selectedCategory,
        fitPreference: effectiveFitPreference,
        recommendedSize: prediction.recommendedSize,
        alternativeSize: prediction.alternativeSize ?? '',
        confidencePct: prediction.confidenceCalibrated ? prediction.confidencePct : 0,
        confidenceLabel: prediction.confidenceLabel,
        explanation: prediction.explanation,
        isPinned: false,
      });
      setSavedNotice('Prediction saved to your history.');
    } catch {
      setSavedNotice('Could not save right now. Check your sign-in status.');
    } finally {
      setSavingSnapshot(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E6DFD3] dark:border-[#332C25]">
        <div className="space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#78563C] dark:text-[#C8A684]">
            Explainable Fit Prediction &amp; Risk Alerts
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#1C1917] dark:text-[#FAF8F4] leading-tight">
            Understand why a size fits—or where it might not
          </h1>
          <p className="text-sm text-[#6B655E] dark:text-[#B8AEA2] max-w-2xl leading-relaxed">
            Every recommendation breaks down your saved measurements against the brand size chart, highlights tight or loose zones, flags missing data, and applies your Fit Memory notes honestly.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('measurements')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#D8CBB8] dark:border-[#4A4036] rounded-lg text-[#1C1917] dark:text-[#FAF8F4] hover:bg-[#F2EDE4] dark:hover:bg-[#26201B] transition cursor-pointer self-start md:self-auto"
        >
          <Ruler className="w-3.5 h-3.5" /> Edit FIT DNA Measurements
        </button>
      </div>

      {/* Selector bar */}
      <div className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
        <div className="space-y-1.5">
          <label htmlFor="fp-brand" className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]">
            Brand
          </label>
          <select
            id="fp-brand"
            value={selectedBrandId}
            onChange={(e) => setSelectedBrandId(e.target.value)}
            className="w-full px-3 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
          >
            {sortedBrands.map((b) => {
              const hasAnyChart = sizeCharts.some((c) => c.brandId === b.id);
              return (
                <option key={b.id} value={b.id}>
                  {b.name} {!hasAnyChart ? '(no chart yet)' : ''}
                </option>
              );
            })}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="fp-category" className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]">
            Category
          </label>
          <select
            id="fp-category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as ChartCategoryGroup)}
            className="w-full px-3 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="text-xs text-[#6B655E] dark:text-[#A3988C]">
            Preferred fit:{' '}
            <strong className="text-[#1C1917] dark:text-[#FAF8F4]">{effectiveFitPreference}</strong>
          </div>
          {user && prediction?.recommendedSize && (
            <button
              type="button"
              disabled={savingSnapshot}
              onClick={() => void handleSavePrediction()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917] rounded-lg hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
            >
              <BookmarkCheck className="w-3.5 h-3.5" />
              {savingSnapshot ? 'Saving...' : 'Save Snapshot'}
            </button>
          )}
        </div>
      </div>

      {savedNotice && (
        <div
          role="status"
          className="text-xs text-[#2D503C] dark:text-[#86B89A] bg-[#F1F7F3] dark:bg-[#19261E] border border-[#B8D4C2] dark:border-[#365442] rounded-xl px-4 py-2.5"
        >
          {savedNotice}
        </div>
      )}

      {/* Main prediction breakdown */}
      {prediction && selectedBrand && (
        <section
          key={`${selectedBrand.id}-${selectedCategory}-${effectiveFitPreference}`}
          className="fitora-step-swap grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          {/* Primary Verdict Card */}
          <div className="lg:col-span-5 bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl p-6 sm:p-7 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs text-[#6B655E] dark:text-[#A3988C]">
                {selectedBrand.name} · {selectedCategory}
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl text-[#1C1917] dark:text-[#FAF8F4] leading-none">
                {prediction.recommendedSize ? `Size ${prediction.recommendedSize}` : 'Cannot calculate yet'}
              </h2>
              {prediction.alternativeSize && (
                <p className="text-xs text-[#6B655E] dark:text-[#B8AEA2] pt-1">
                  Alternative option:{' '}
                  <strong className="font-mono text-[#1C1917] dark:text-[#FAF8F4]">
                    {prediction.alternativeSize}
                  </strong>
                </p>
              )}
            </div>

            {/* Meaningful-basis confidence indicator (visualizes basis tier without inventing fake precision) */}
            <div className="pt-4 border-t border-[#F2EDE4] dark:border-[#2A241E] space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#6B655E] dark:text-[#A3988C]">Confidence basis</span>
                <span className="font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                  {prediction.recommendedSize
                    ? `${prediction.confidenceLabel}${
                        prediction.matchingMetrics && prediction.matchingMetrics.length > 0
                          ? ` (${prediction.matchingMetrics.length} metric${prediction.matchingMetrics.length === 1 ? '' : 's'})`
                          : ''
                      }`
                    : 'Insufficient data'}
                </span>
              </div>
              <ProgressBar
                value={
                  !prediction.recommendedSize
                    ? 0
                    : prediction.confidenceLabel === 'High'
                    ? 92
                    : prediction.confidenceLabel === 'Medium'
                    ? 60
                    : 28
                }
                ariaLabel="Confidence basis level"
                trackClassName="h-1.5 bg-[#F2EDE4] dark:bg-[#2A241E]"
                barClassName={
                  !prediction.recommendedSize
                    ? 'bg-[#D5C8B6]'
                    : prediction.confidenceLabel === 'High'
                    ? 'bg-[#2D503C] dark:bg-[#86B89A]'
                    : prediction.confidenceLabel === 'Medium'
                    ? 'bg-[#78563C] dark:bg-[#C8A684]'
                    : 'bg-[#A65A38] dark:bg-[#D89578]'
                }
              />
              <p className="text-xs text-[#6B655E] dark:text-[#B8AEA2] leading-relaxed">
                {prediction.confidenceNote || prediction.explanation}
              </p>
            </div>

            {/* Fit Memory indicator */}
            {prediction.feedbackAppliedNote && (
              <div className="p-3.5 rounded-xl bg-[#FAF4EC] dark:bg-[#261E17] border border-[#DEC9B3] dark:border-[#5C4430] text-xs text-[#5C402B] dark:text-[#E0C3A4] leading-relaxed">
                <strong>Fit Memory applied:</strong> {prediction.feedbackAppliedNote}
              </div>
            )}

            {/* Honest limitation caveat */}
            <div className="p-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#332C25] flex items-start gap-2.5 text-xs text-[#6B655E] dark:text-[#B8AEA2] leading-relaxed">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#78563C] dark:text-[#C8A684]" />
              <span>
                {hasIncompleteInputs
                  ? 'Because some inputs or brand metrics are missing, FITORA cannot guarantee a perfect fit. Use the comparison table and alternative size to double-check before buying.'
                  : 'Even with matching chart metrics, fabric stretch, shrinkage, and individual posture vary. Review any alerts alongside the brand’s cut notes.'}
              </span>
            </div>

            {!hasSavedMeasurements && (
              <button
                type="button"
                onClick={() => navigate('measurements')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917] text-sm font-medium rounded-lg cursor-pointer"
              >
                Add Body Measurements <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Explainable Comparison & Risk Alerts */}
          <div className="lg:col-span-7 space-y-5">
            {/* Risk Alerts */}
            <div className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#78563C] dark:text-[#C8A684]" />
                <h3 className="font-serif text-xl text-[#1C1917] dark:text-[#FAF8F4]">
                  Fit Risk Alerts &amp; Limitations
                </h3>
              </div>

              {prediction.fitRiskAlerts && prediction.fitRiskAlerts.length > 0 ? (
                <ul className="space-y-2">
                  {prediction.fitRiskAlerts.map((alert, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-xs text-[#5C402B] dark:text-[#E0C3A4] bg-[#FAF4EC] dark:bg-[#261E17] border border-[#DEC9B3] dark:border-[#5C4430] rounded-lg px-3 py-2.5"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span>{alert}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex items-start gap-2.5 text-xs text-[#2D503C] dark:text-[#86B89A] bg-[#F1F7F3] dark:bg-[#19261E] border border-[#B8D4C2] dark:border-[#365442] rounded-lg px-3 py-2.5">
                  <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>No tightness or looseness alerts triggered on the recorded measurements.</span>
                </div>
              )}

              {/* Tight / Loose / Missing breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#332C25] space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B655E] dark:text-[#A3988C]">
                    Potential Tightness
                  </p>
                  <p className="text-xs text-[#1C1917] dark:text-[#FAF8F4]">
                    {prediction.tightAreas && prediction.tightAreas.length > 0
                      ? prediction.tightAreas.join(', ')
                      : 'None detected on matched metrics'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#332C25] space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B655E] dark:text-[#A3988C]">
                    Potential Looseness
                  </p>
                  <p className="text-xs text-[#1C1917] dark:text-[#FAF8F4]">
                    {prediction.looseAreas && prediction.looseAreas.length > 0
                      ? prediction.looseAreas.join(', ')
                      : 'None detected on matched metrics'}
                  </p>
                </div>
              </div>

              {prediction.missingFields && prediction.missingFields.length > 0 && (
                <div className="p-3 rounded-xl bg-[#FAF8F4] dark:bg-[#141210] border border-dashed border-[#D8CBB8] dark:border-[#4A4036] text-xs text-[#6B655E] dark:text-[#B8AEA2]">
                  <strong className="text-[#1C1917] dark:text-[#FAF8F4]">Missing measurements:</strong>{' '}
                  {prediction.missingFields.join(', ')}. Adding these will sharpen future predictions.
                </div>
              )}

              {prediction.uncertaintyNotes && prediction.uncertaintyNotes.length > 0 && (
                <ul className="space-y-1 text-xs text-[#6B655E] dark:text-[#A3988C] list-disc pl-4">
                  {prediction.uncertaintyNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              )}
            </div>

            {/* Measurement-to-Chart Comparison Table */}
            <div className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E6DFD3] dark:border-[#332C25] flex items-center justify-between">
                <h3 className="font-serif text-xl text-[#1C1917] dark:text-[#FAF8F4]">
                  Measurement-to-Chart Comparison
                </h3>
                {matchingChart && (
                  <span className="text-[11px] text-[#6B655E] dark:text-[#A3988C]">
                    {matchingChart.chartVerificationStatus || 'Brand Chart'}
                  </span>
                )}
              </div>

              {prediction.comparison && prediction.comparison.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF8F4] dark:bg-[#141210] text-[#6B655E] dark:text-[#A3988C] uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="py-3 px-4 font-medium">Metric</th>
                        <th className="py-3 px-4 font-medium">Your Measurement</th>
                        <th className="py-3 px-4 font-medium">Brand Range</th>
                        <th className="py-3 px-4 font-medium">Assessment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2EDE4] dark:divide-[#2A241E]">
                      {prediction.comparison.map((row) => (
                        <tr key={row.metric}>
                          <td className="py-3 px-4 font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                            {row.metric}
                          </td>
                          <td className="py-3 px-4 font-mono text-[#1C1917] dark:text-[#FAF8F4]">
                            {formatMeasureLabel(row.userCm, activeMeasurements.unit)}
                          </td>
                          <td className="py-3 px-4 font-mono text-[#6B655E] dark:text-[#B8AEA2]">
                            {row.brandMinCm}–{row.brandMaxCm} cm
                          </td>
                          <td className={`py-3 px-4 font-medium ${verdictStyle(row.verdict)}`}>
                            {row.verdict}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-6 text-xs text-[#6B655E] dark:text-[#A3988C]">
                  {matchingChart
                    ? 'Save the matching body measurements for this category in FIT DNA to compare your exact values against this chart.'
                    : `No verified size chart is currently available for ${selectedBrand.name} — ${selectedCategory}. FITORA does not invent missing brand charts.`}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Saved prediction history */}
      {user && (
        <section className="space-y-4 pt-4">
          <h2 className="font-serif text-2xl text-[#1C1917] dark:text-[#FAF8F4]">
            Saved Predictions
          </h2>
          {recommendationHistory.length === 0 ? (
            <div className="bg-white dark:bg-[#1C1815] border border-dashed border-[#D8CBB8] dark:border-[#3A322A] rounded-2xl p-8 text-center text-xs text-[#6B655E] dark:text-[#A3988C]">
              No saved prediction snapshots yet. Click “Save Snapshot” above to keep a record you can revisit anytime.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recommendationHistory.slice(0, 9).map((rec) => (
                <article
                  key={rec.id}
                  className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-2xl p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-medium text-sm text-[#1C1917] dark:text-[#FAF8F4]">
                          {rec.brandName}
                        </h3>
                        <p className="text-xs text-[#6B655E] dark:text-[#A3988C]">{rec.category}</p>
                      </div>
                      <span className="font-mono text-base font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                        {rec.recommendedSize}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B655E] dark:text-[#B8AEA2] line-clamp-2">
                      {rec.explanation}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#F2EDE4] dark:border-[#2A241E] text-[11px] text-[#6B655E] dark:text-[#A3988C]">
                    <span>{rec.confidenceLabel} basis</span>
                    <button
                      type="button"
                      disabled={deletingId === rec.id}
                      onClick={async () => {
                        setDeletingId(rec.id);
                        try {
                          await deleteRecommendationRecord(rec.id);
                        } finally {
                          setDeletingId(null);
                        }
                      }}
                      className="inline-flex items-center gap-1 text-[#7A2E1E] dark:text-[#E5A799] hover:opacity-80 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
