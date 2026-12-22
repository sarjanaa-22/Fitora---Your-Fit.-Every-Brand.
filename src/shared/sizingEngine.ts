import type {
  BodyMeasurementInput,
  Brand,
  BrandSizeChart,
  ChartCategoryGroup,
  CrossBrandComparisonItem,
  CrossBrandComparisonMatrix,
  FitDnaSummary,
  FitFeedbackRecord,
  FitPreference,
  FitResultStatus,
  GenderAgeGroup,
  InternationalConversionEntry,
  MeasurementCategory,
  MeasurementComparisonRow,
  SizeChartRow,
  SizeChartVerificationStatus,
  SizeRecommendationResult,
  SizingSystemCode,
} from './types.ts';

export function cmToInches(cm: number): number {
  return Math.round((cm / 2.54) * 10) / 10;
}

export function inchesToCm(inches: number): number {
  return Math.round(inches * 2.54 * 10) / 10;
}

export function formatMeasurement(cm: number | null | undefined, unit: 'cm' | 'in'): string {
  if (cm === null || cm === undefined || Number.isNaN(cm)) return '—';
  return unit === 'cm' ? `${Math.round(cm * 10) / 10} cm` : `${cmToInches(cm)} in`;
}

interface CategoryMetricSpec {
  key: keyof BodyMeasurementInput;
  fallbackKey?: keyof BodyMeasurementInput;
  label: string;
  referenceLowCm: number;
  referenceHighCm: number;
}

export function resolveMeasurementCategory(
  m: Partial<BodyMeasurementInput> | null | undefined
): MeasurementCategory {
  if (m?.measurementCategory === 'Womens' || m?.measurementCategory === 'Mens' || m?.measurementCategory === 'Footwear') {
    return m.measurementCategory;
  }
  if (
    typeof m?.footLengthCm === 'number' &&
    m.footLengthCm > 0 &&
    !m.chestCm &&
    !m.bustCm &&
    !m.waistCm
  ) {
    return 'Footwear';
  }
  if (typeof m?.chestCm === 'number' && m.chestCm > 0 && (!m.bustCm || m.bustCm <= 0) && (!m.underbustCm || m.underbustCm <= 0)) {
    return 'Mens';
  }
  return 'Womens';
}

export function getCategoryMetricSpecs(category: MeasurementCategory): CategoryMetricSpec[] {
  if (category === 'Footwear') {
    return [
      { key: 'footLengthCm', label: 'Foot length', referenceLowCm: 21, referenceHighCm: 31 },
      { key: 'footWidthCm', label: 'Foot width', referenceLowCm: 8, referenceHighCm: 12.5 },
    ];
  }
  if (category === 'Mens') {
    return [
      { key: 'chestCm', fallbackKey: 'bustCm', label: 'Chest', referenceLowCm: 84, referenceHighCm: 126 },
      { key: 'waistCm', label: 'Waist', referenceLowCm: 68, referenceHighCm: 114 },
      { key: 'hipsCm', label: 'Hips', referenceLowCm: 86, referenceHighCm: 120 },
      { key: 'shoulderCm', label: 'Shoulder', referenceLowCm: 40, referenceHighCm: 55 },
      { key: 'neckCm', label: 'Neck', referenceLowCm: 35, referenceHighCm: 48 },
      { key: 'sleeveLengthCm', label: 'Sleeve length', referenceLowCm: 58, referenceHighCm: 72 },
      { key: 'armCircumferenceCm', label: 'Arm circumference', referenceLowCm: 27, referenceHighCm: 46 },
      { key: 'inseamCm', label: 'Inseam', referenceLowCm: 70, referenceHighCm: 90 },
      { key: 'thighCm', label: 'Thigh', referenceLowCm: 48, referenceHighCm: 74 },
    ];
  }
  return [
    { key: 'bustCm', fallbackKey: 'chestCm', label: 'Bust', referenceLowCm: 76, referenceHighCm: 118 },
    { key: 'underbustCm', label: 'Underbust', referenceLowCm: 65, referenceHighCm: 102 },
    { key: 'waistCm', label: 'Waist', referenceLowCm: 58, referenceHighCm: 106 },
    { key: 'hipsCm', label: 'Hips', referenceLowCm: 82, referenceHighCm: 122 },
    { key: 'shoulderCm', label: 'Shoulder', referenceLowCm: 35, referenceHighCm: 48 },
    { key: 'neckCm', label: 'Neck', referenceLowCm: 30, referenceHighCm: 42 },
    { key: 'sleeveLengthCm', label: 'Sleeve length', referenceLowCm: 52, referenceHighCm: 66 },
    { key: 'armCircumferenceCm', label: 'Arm circumference', referenceLowCm: 23, referenceHighCm: 40 },
    { key: 'inseamCm', label: 'Inseam', referenceLowCm: 65, referenceHighCm: 86 },
    { key: 'thighCm', label: 'Thigh', referenceLowCm: 44, referenceHighCm: 72 },
  ];
}

function readSpecValueCm(
  m: Partial<BodyMeasurementInput> | null | undefined,
  spec: Pick<CategoryMetricSpec, 'key' | 'fallbackKey'>
): number | null {
  if (!m) return null;
  const primary = m[spec.key];
  if (typeof primary === 'number' && primary > 0) return primary;
  if (spec.fallbackKey) {
    const fb = m[spec.fallbackKey];
    if (typeof fb === 'number' && fb > 0) return fb;
  }
  return null;
}

export function calculateProfileCompletion(
  m: Partial<BodyMeasurementInput> | null | undefined
): number {
  if (!m) return 0;
  const category = resolveMeasurementCategory(m);
  const specs = getCategoryMetricSpecs(category);
  const filled = specs.filter((spec) => readSpecValueCm(m, spec) !== null).length;
  return Math.round((filled / Math.max(1, specs.length)) * 100);
}

export function deriveFallbackFitDnaId(uid: string | undefined | null): string {
  if (!uid) return 'FDNA-GUEST';
  const clean = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return `FDNA-${(clean.slice(0, 8) || 'MEMBER01')}`;
}

export function getRequiredMetricsForCategory(
  categoryGroup: BrandSizeChart['categoryGroup'],
  sizeChart?: BrandSizeChart | null
): Array<{ key: keyof BodyMeasurementInput; fallbackKey?: keyof BodyMeasurementInput; label: string }> {
  if (categoryGroup === 'Footwear') {
    return [{ key: 'footLengthCm', label: 'Foot length' }];
  }

  if (sizeChart && sizeChart.rows.length > 0) {
    const hasFoot = sizeChart.rows.some(
      (r) => r.footLengthMinCm !== undefined && r.footLengthMaxCm !== undefined
    );
    if (hasFoot) {
      return [{ key: 'footLengthCm', label: 'Foot length' }];
    }
    const hasUnderbust = sizeChart.rows.some(
      (r) => r.underbustMinCm !== undefined && r.underbustMaxCm !== undefined
    );
    const hasChest = sizeChart.rows.some(
      (r) => r.chestMinCm !== undefined && r.chestMaxCm !== undefined
    );
    const hasWaist = sizeChart.rows.some(
      (r) => r.waistMinCm !== undefined && r.waistMaxCm !== undefined
    );

    if (categoryGroup === 'Innerwear & Lingerie') {
      if (hasUnderbust) {
        return [{ key: 'underbustCm', fallbackKey: 'bustCm', label: 'Underbust' }];
      }
      if (hasWaist && !hasChest) {
        return [{ key: 'waistCm', label: 'Waist' }];
      }
      if (hasChest && !hasWaist) {
        return [{ key: 'chestCm', fallbackKey: 'bustCm', label: 'Chest / Bust' }];
      }
      return [{ key: 'waistCm', label: 'Waist' }];
    }

    if (categoryGroup === 'Bottoms & Denim') {
      return [{ key: 'waistCm', label: 'Waist' }];
    }

    if (categoryGroup === 'Dresses') {
      const reqs: Array<{
        key: keyof BodyMeasurementInput;
        fallbackKey?: keyof BodyMeasurementInput;
        label: string;
      }> = [];
      if (hasChest) reqs.push({ key: 'chestCm', fallbackKey: 'bustCm', label: 'Bust / Chest' });
      if (hasWaist) reqs.push({ key: 'waistCm', label: 'Waist' });
      return reqs.length > 0 ? reqs : [{ key: 'chestCm', fallbackKey: 'bustCm', label: 'Bust / Chest' }];
    }

    if (hasChest) {
      return [{ key: 'chestCm', fallbackKey: 'bustCm', label: 'Chest / Bust' }];
    }
    if (hasWaist) {
      return [{ key: 'waistCm', label: 'Waist' }];
    }
  }

  switch (categoryGroup) {
    case 'Innerwear & Lingerie':
      return [{ key: 'waistCm', label: 'Waist' }];
    case 'Bottoms & Denim':
      return [{ key: 'waistCm', label: 'Waist' }];
    case 'Dresses':
      return [
        { key: 'chestCm', fallbackKey: 'bustCm', label: 'Bust / Chest' },
        { key: 'waistCm', label: 'Waist' },
      ];
    case 'Kurtas & Ethnic':
      return [{ key: 'chestCm', fallbackKey: 'bustCm', label: 'Chest / Bust' }];
    case 'Jackets & Activewear':
    case 'Tops & Shirts':
    default:
      return [{ key: 'chestCm', fallbackKey: 'bustCm', label: 'Chest / Bust' }];
  }
}

export function getOptionalMetricsForCategory(
  categoryGroup: BrandSizeChart['categoryGroup']
): Array<{ key: keyof BodyMeasurementInput; fallbackKey?: keyof BodyMeasurementInput; label: string }> {
  switch (categoryGroup) {
    case 'Footwear':
      return [{ key: 'footWidthCm', label: 'Foot width' }];
    case 'Innerwear & Lingerie':
      return [
        { key: 'bustCm', fallbackKey: 'chestCm', label: 'Bust / Chest' },
        { key: 'hipsCm', label: 'Hips' },
      ];
    case 'Bottoms & Denim':
      return [
        { key: 'hipsCm', label: 'Hips' },
        { key: 'thighCm', label: 'Thigh' },
        { key: 'inseamCm', label: 'Inseam' },
      ];
    case 'Tops & Shirts':
    case 'Jackets & Activewear':
      return [
        { key: 'waistCm', label: 'Waist' },
        { key: 'shoulderCm', label: 'Shoulder width' },
        { key: 'neckCm', label: 'Neck' },
        { key: 'sleeveLengthCm', label: 'Sleeve length' },
      ];
    case 'Kurtas & Ethnic':
      return [
        { key: 'waistCm', label: 'Waist' },
        { key: 'shoulderCm', label: 'Shoulder width' },
        { key: 'sleeveLengthCm', label: 'Sleeve length' },
      ];
    case 'Dresses':
    default:
      return [
        { key: 'hipsCm', label: 'Hips' },
        { key: 'shoulderCm', label: 'Shoulder width' },
      ];
  }
}

function getFitOffsetCm(fit: FitPreference): number {
  if (fit === 'Slim') return -1.5;
  if (fit === 'Relaxed') return 2.5;
  if (fit === 'Oversized') return 5.0;
  return 0;
}

function scoreRowAgainstMeasurements(
  row: SizeChartRow,
  m: BodyMeasurementInput,
  fitOffsetCm: number
): {
  totalPenalty: number;
  metricsMatched: number;
  comparisons: MeasurementComparisonRow[];
} {
  const comparisons: MeasurementComparisonRow[] = [];
  let totalPenalty = 0;
  let metricsMatched = 0;

  const bustOrChest =
    typeof m.chestCm === 'number' && m.chestCm > 0
      ? m.chestCm
      : typeof m.bustCm === 'number' && m.bustCm > 0
      ? m.bustCm
      : null;

  const chestLabel =
    typeof m.bustCm === 'number' && m.bustCm > 0 && (!m.chestCm || m.chestCm <= 0)
      ? 'Bust'
      : 'Chest';

  const checks: Array<{
    label: string;
    userVal: number | null | undefined;
    min?: number;
    max?: number;
    weight: number;
    applyFitOffset: boolean;
  }> = [
    { label: chestLabel, userVal: bustOrChest, min: row.chestMinCm, max: row.chestMaxCm, weight: 1.25, applyFitOffset: true },
    { label: 'Underbust', userVal: m.underbustCm, min: row.underbustMinCm, max: row.underbustMaxCm, weight: 1.2, applyFitOffset: false },
    { label: 'Waist', userVal: m.waistCm, min: row.waistMinCm, max: row.waistMaxCm, weight: 1.2, applyFitOffset: true },
    { label: 'Hips', userVal: m.hipsCm, min: row.hipsMinCm, max: row.hipsMaxCm, weight: 1.0, applyFitOffset: true },
    { label: 'Shoulder', userVal: m.shoulderCm, min: row.shoulderMinCm, max: row.shoulderMaxCm, weight: 0.8, applyFitOffset: true },
    { label: 'Neck', userVal: m.neckCm, min: row.neckMinCm, max: row.neckMaxCm, weight: 0.9, applyFitOffset: false },
    { label: 'Sleeve Length', userVal: m.sleeveLengthCm, min: row.sleeveLengthMinCm, max: row.sleeveLengthMaxCm, weight: 0.7, applyFitOffset: false },
    { label: 'Arm Circumference', userVal: m.armCircumferenceCm, min: row.armCircumferenceMinCm, max: row.armCircumferenceMaxCm, weight: 0.6, applyFitOffset: false },
    { label: 'Inseam', userVal: m.inseamCm, min: row.inseamMinCm, max: row.inseamMaxCm, weight: 0.65, applyFitOffset: false },
    { label: 'Thigh', userVal: m.thighCm, min: row.thighMinCm, max: row.thighMaxCm, weight: 0.75, applyFitOffset: false },
    { label: 'Foot Length', userVal: m.footLengthCm, min: row.footLengthMinCm, max: row.footLengthMaxCm, weight: 1.5, applyFitOffset: false },
    { label: 'Foot Width', userVal: m.footWidthCm, min: row.footWidthMinCm, max: row.footWidthMaxCm, weight: 0.7, applyFitOffset: false },
  ];

  for (const c of checks) {
    if (typeof c.userVal === 'number' && c.userVal > 0 && c.min !== undefined && c.max !== undefined) {
      metricsMatched += 1;
      const targetUser = c.applyFitOffset ? c.userVal + fitOffsetCm : c.userVal;
      const mid = (c.min + c.max) / 2;
      const isFoot = c.label === 'Foot Length' || c.label === 'Foot Width';
      const halfSpan = Math.max(isFoot ? 0.3 : 1, (c.max - c.min) / 2);

      let distFromBand = 0;
      let verdict: MeasurementComparisonRow['verdict'] = 'Exact Match';
      const borderlineTol = isFoot ? 0.4 : c.label === 'Neck' ? 1.0 : 2.0;

      if (targetUser < c.min) {
        distFromBand = c.min - targetUser;
        verdict = distFromBand <= borderlineTol ? 'Slightly Roomy' : 'Outside Range';
      } else if (targetUser > c.max) {
        distFromBand = targetUser - c.max;
        verdict = distFromBand <= borderlineTol ? 'Slightly Snug' : 'Outside Range';
      } else if (targetUser > mid + halfSpan * 0.65) {
        verdict = 'Slightly Snug';
      } else if (targetUser < mid - halfSpan * 0.65) {
        verdict = 'Slightly Roomy';
      }

      const centerDist = Math.abs(targetUser - mid);
      const scale = isFoot ? 12 : 4.5;
      totalPenalty += (distFromBand * scale + centerDist * 0.6) * c.weight;

      comparisons.push({
        metric: c.label,
        userCm: Math.round(c.userVal * 10) / 10,
        brandMinCm: c.min,
        brandMaxCm: c.max,
        deltaCm: Math.round((c.userVal - mid) * 10) / 10,
        verdict,
      });
    }
  }

  return { totalPenalty, metricsMatched, comparisons };
}

function normalizeSizeToken(label: string): string {
  return label.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function findMatchingAvailableSize(
  candidateLabel: string,
  availableSizes?: string[]
): string | null {
  if (!availableSizes || availableSizes.length === 0) return candidateLabel;
  const target = normalizeSizeToken(candidateLabel);
  for (const avail of availableSizes) {
    const normAvail = normalizeSizeToken(avail);
    if (normAvail === target) return avail;
    // Handle dual labels like "38 / S" vs "S" or "38"
    const parts = candidateLabel.split('/').map((p) => normalizeSizeToken(p));
    if (parts.includes(normAvail)) return avail;
  }
  return null;
}

export function computeSizeRecommendation(params: {
  brandId: string;
  brandName: string;
  categoryGroup: BrandSizeChart['categoryGroup'];
  fitPreference: FitPreference;
  measurements: BodyMeasurementInput | null | undefined;
  sizeChart: BrandSizeChart | null | undefined;
  availableSizes?: string[];
  fitFeedbackHistory?: FitFeedbackRecord[];
  usualSize?: string | null;
}): SizeRecommendationResult {
  const {
    brandId,
    brandName,
    categoryGroup,
    fitPreference,
    measurements,
    sizeChart,
    availableSizes,
    fitFeedbackHistory,
    usualSize,
  } = params;

  if (!sizeChart || !sizeChart.rows || sizeChart.rows.length === 0) {
    return {
      status: 'insufficient_data',
      brandId,
      brandName,
      categoryGroup,
      fitPreference,
      recommendedSize: null,
      originalSizeLabel: null,
      alternativeSize: null,
      confidencePct: 0,
      confidenceLabel: 'Unavailable',
      confidenceCalibrated: false,
      confidenceNote: 'Size chart not available for this category yet.',
      tightAreas: [],
      looseAreas: [],
      influencingMeasurements: [],
      matchingMetrics: [],
      outsideRangeMetrics: [],
      uncertaintyNotes: [
        `Size chart not available for ${brandName} (${categoryGroup}) yet.`,
      ],
      fitRiskAlerts: ['Size chart not available for this category yet.'],
      explanation: `Size chart not available for this category yet.`,
      chartVerificationStatus: 'Not Available',
      comparison: [],
    };
  }

  const required = getRequiredMetricsForCategory(categoryGroup, sizeChart);
  const missingFields = required
    .filter((req) => readSpecValueCm(measurements, req) === null)
    .map((req) => req.label);

  if (!measurements || missingFields.length > 0) {
    const missingPhrase = missingFields.map((f) => f.toLowerCase()).join(' and ');
    return {
      status: 'insufficient_data',
      brandId,
      brandName,
      categoryGroup,
      fitPreference,
      recommendedSize: null,
      originalSizeLabel: null,
      alternativeSize: null,
      confidencePct: 0,
      confidenceLabel: 'Unavailable',
      confidenceCalibrated: false,
      confidenceNote: `Please add your ${missingPhrase} measurement to calculate sizing.`,
      tightAreas: [],
      looseAreas: [],
      influencingMeasurements: [],
      matchingMetrics: [],
      outsideRangeMetrics: [],
      uncertaintyNotes: [
        `Required body measurements missing: ${missingFields.join(', ')}.`,
      ],
      fitRiskAlerts: [
        `Please add your ${missingPhrase} measurement to get your ${brandName} recommendation.`,
      ],
      missingFields,
      explanation: `Please add your ${missingPhrase} measurement to calculate ${brandName} (${categoryGroup}) sizing.`,
      chartSourceNote: sizeChart.sourceNote,
      officialSizeGuideUrl: sizeChart.sourceUrl,
      lastVerifiedDate: sizeChart.lastUpdatedDate,
      chartVerificationStatus: sizeChart.chartVerificationStatus,
      isDemoChart: sizeChart.isDemoChart,
      comparison: [],
    };
  }

  const fitOffset = getFitOffsetCm(fitPreference);
  const scored = sizeChart.rows.map((row, idx) => {
    const res = scoreRowAgainstMeasurements(row, measurements, fitOffset);
    return { row, idx, ...res };
  });

  scored.sort((a, b) => a.totalPenalty - b.totalPenalty);
  let chosen = scored[0];
  let second = scored[1];

  if (!chosen || chosen.metricsMatched === 0) {
    return {
      status: 'insufficient_data',
      brandId,
      brandName,
      categoryGroup,
      fitPreference,
      recommendedSize: null,
      originalSizeLabel: null,
      alternativeSize: null,
      confidencePct: 0,
      confidenceLabel: 'Unavailable',
      confidenceCalibrated: false,
      confidenceNote: 'Your saved measurements do not match the metrics used by this chart.',
      tightAreas: [],
      looseAreas: [],
      influencingMeasurements: [],
      matchingMetrics: [],
      outsideRangeMetrics: [],
      uncertaintyNotes: [
        `Your saved body metrics do not overlap with the dimension columns in this ${brandName} chart.`,
      ],
      fitRiskAlerts: ['Add the relevant category measurements in your profile to calculate this size.'],
      explanation: `Please add your matching ${categoryGroup.toLowerCase()} measurements to calculate your ${brandName} size.`,
      chartSourceNote: sizeChart.sourceNote,
      officialSizeGuideUrl: sizeChart.sourceUrl,
      lastVerifiedDate: sizeChart.lastUpdatedDate,
      chartVerificationStatus: sizeChart.chartVerificationStatus,
      isDemoChart: sizeChart.isDemoChart,
      comparison: [],
    };
  }

  // Fit Memory: evaluate prior user feedback for this brand + category without altering body measurements
  let feedbackAppliedNote: string | undefined;
  let feedbackLengthAlert: string | undefined;
  if (fitFeedbackHistory && fitFeedbackHistory.length > 0) {
    const normGroup = categoryGroup.toLowerCase();
    const relevantFeedback = fitFeedbackHistory.filter((f) => {
      if (f.brandId !== brandId) return false;
      const cat = f.category.toLowerCase();
      if (cat === normGroup) return true;
      if (normGroup === 'tops & shirts' && (cat.includes('shirt') || cat.includes('top') || cat.includes('tee'))) {
        return true;
      }
      if (normGroup === 'bottoms & denim' && (cat.includes('jean') || cat.includes('trouser') || cat.includes('bottom'))) {
        return true;
      }
      if (normGroup === 'kurtas & ethnic' && (cat.includes('kurta') || cat.includes('ethnic'))) {
        return true;
      }
      if (normGroup === 'footwear' && (cat.includes('shoe') || cat.includes('footwear'))) {
        return true;
      }
      if (normGroup === 'jackets & activewear' && (cat.includes('jacket') || cat.includes('active') || cat.includes('sport'))) {
        return true;
      }
      if (normGroup === 'innerwear & lingerie' && (cat.includes('inner') || cat.includes('lingerie'))) {
        return true;
      }
      return false;
    });

    const normFb = (t: string | undefined | null) => (t || '').trim().toLowerCase();
    const tightCount = relevantFeedback.filter((f) => normFb(f.feedbackType) === 'too tight').length;
    const looseCount = relevantFeedback.filter((f) => normFb(f.feedbackType) === 'too loose').length;
    const discomfortCount = relevantFeedback.filter((f) => {
      const n = normFb(f.feedbackType);
      return n === 'not comfortable' || n === 'uncomfortable';
    }).length;
    const positiveCount = relevantFeedback.filter((f) => {
      const n = normFb(f.feedbackType);
      return n === 'perfect fit' || n === 'comfortable';
    }).length;
    const lengthIssue = relevantFeedback.find((f) => {
      const n = normFb(f.feedbackType);
      return n === 'too long' || n === 'too short';
    });
    const otherIssue = relevantFeedback.find((f) => normFb(f.feedbackType) === 'other fit issue');

    const matchesChosenSize = (target: string) =>
      relevantFeedback.some(
        (f) =>
          normFb(f.feedbackType) === normFb(target) &&
          f.wornSize.trim().toLowerCase() === chosen.row.sizeLabel.trim().toLowerCase()
      );

    const sufficientTightSignal =
      tightCount > looseCount && (tightCount >= 2 || matchesChosenSize('Too tight'));
    const sufficientLooseSignal =
      looseCount > tightCount && (looseCount >= 2 || matchesChosenSize('Too loose'));

    if (sufficientTightSignal && chosen.idx + 1 < sizeChart.rows.length) {
      const sizedUp = scored.find((s) => s.idx === chosen.idx + 1);
      if (sizedUp) {
        second = chosen;
        chosen = sizedUp;
        feedbackAppliedNote = `Adjusted up one size based on your matching ${brandName} ${categoryGroup} fit feedback ("Too Tight"); your saved body measurements were unchanged.`;
      }
    } else if (sufficientLooseSignal && chosen.idx - 1 >= 0) {
      const sizedDown = scored.find((s) => s.idx === chosen.idx - 1);
      if (sizedDown) {
        second = chosen;
        chosen = sizedDown;
        feedbackAppliedNote = `Adjusted down one size based on your matching ${brandName} ${categoryGroup} fit feedback ("Too Loose"); your saved body measurements were unchanged.`;
      }
    } else if (positiveCount > 0) {
      const posRecord = relevantFeedback.find((f) => {
        const n = normFb(f.feedbackType);
        return n === 'perfect fit' || n === 'comfortable';
      });
      feedbackAppliedNote = `Consistent with your prior "${posRecord?.feedbackType || 'Perfect Fit'}" record for ${brandName} ${categoryGroup}.`;
    } else if (discomfortCount > 0) {
      feedbackAppliedNote = `Fit Memory note: you previously reported comfort concerns for ${brandName} ${categoryGroup}; check fabric stretch and cut.`;
    }

    if (lengthIssue) {
      feedbackLengthAlert = `Fit Memory reminder: you previously logged "${lengthIssue.feedbackType}" for ${brandName} (${lengthIssue.wornSize}); verify garment length/inseam.`;
    } else if (otherIssue) {
      feedbackLengthAlert = `Fit Memory reminder: you noted "${otherIssue.fitIssueDetail || otherIssue.notes || 'Other fit issue'}" on ${brandName} (${otherIssue.wornSize}).`;
    }
  }

  // Check product availability if availableSizes provided
  let availableSizeMatched = true;
  if (availableSizes && availableSizes.length > 0) {
    const directMatch = findMatchingAvailableSize(chosen.row.sizeLabel, availableSizes);
    if (!directMatch) {
      availableSizeMatched = false;
      // Check if an adjacent scored row matches listed availableSizes
      const adjacentAvail = scored.find(
        (s) =>
          Math.abs(s.idx - chosen.idx) <= 1 &&
          Boolean(findMatchingAvailableSize(s.row.sizeLabel, availableSizes))
      );
      if (adjacentAvail) {
        second = chosen;
        chosen = adjacentAvail;
        availableSizeMatched = true;
      }
    }
  }

  const normalizedPenalty = chosen.totalPenalty / Math.max(1, chosen.metricsMatched);
  const hasOutsideRange = chosen.comparisons.some((c) => c.verdict === 'Outside Range');
  const hasBorderline = chosen.comparisons.some(
    (c) => c.verdict === 'Slightly Snug' || c.verdict === 'Slightly Roomy'
  );

  const confidenceCalibrated =
    categoryGroup === 'Footwear' ? chosen.metricsMatched >= 1 : chosen.metricsMatched >= 2;

  let confidenceLabel: SizeRecommendationResult['confidenceLabel'] = 'High';
  if (hasOutsideRange || normalizedPenalty > 8) {
    confidenceLabel = 'Low';
  } else if (!confidenceCalibrated || hasBorderline || normalizedPenalty > 3.2) {
    confidenceLabel = 'Medium';
  }

  const confidenceNote =
    categoryGroup === 'Footwear'
      ? `Based on your Foot Length (${chosen.comparisons[0]?.userCm ?? '—'} cm) against ${brandName}'s chart.`
      : confidenceCalibrated
      ? `Based on ${chosen.metricsMatched} matching metrics (${chosen.comparisons.map((c) => c.metric).join(', ')}).`
      : `Based on ${chosen.comparisons[0]?.metric ?? 'primary measurement'}; add Waist, Hips, or Shoulder for higher certainty.`;

  // Determine alternative size
  let alternativeSize: string | null = null;
  if (second && Math.abs(second.idx - chosen.idx) === 1) {
    alternativeSize = second.row.sizeLabel;
  } else if (
    chosen.idx + 1 < sizeChart.rows.length &&
    (fitPreference === 'Relaxed' || fitPreference === 'Oversized')
  ) {
    alternativeSize = sizeChart.rows[chosen.idx + 1].sizeLabel;
  } else if (chosen.idx - 1 >= 0 && fitPreference === 'Slim') {
    alternativeSize = sizeChart.rows[chosen.idx - 1].sizeLabel;
  }

  const influencingMeasurements = chosen.comparisons.map((c) => c.metric);
  const matchingMetrics = chosen.comparisons
    .filter((c) => c.verdict !== 'Outside Range')
    .map((c) => c.metric);
  const outsideRangeMetrics = chosen.comparisons
    .filter((c) => c.verdict === 'Outside Range')
    .map((c) => c.metric);

  const tightAreas: string[] = [];
  const looseAreas: string[] = [];
  for (const c of chosen.comparisons) {
    const mid = (c.brandMinCm + c.brandMaxCm) / 2;
    if (c.verdict === 'Slightly Snug' || (c.verdict === 'Outside Range' && c.userCm > mid)) {
      tightAreas.push(`${c.metric} (${c.userCm} cm vs ${c.brandMinCm}–${c.brandMaxCm} cm)`);
    } else if (c.verdict === 'Slightly Roomy' || (c.verdict === 'Outside Range' && c.userCm < mid)) {
      looseAreas.push(`${c.metric} (${c.userCm} cm vs ${c.brandMinCm}–${c.brandMaxCm} cm)`);
    }
  }

  // Transparent uncertainty notes
  const uncertaintyNotes: string[] = [];
  if (!confidenceCalibrated) {
    uncertaintyNotes.push(confidenceNote);
  }
  const missingOptional = getOptionalMetricsForCategory(categoryGroup)
    .filter((opt) => readSpecValueCm(measurements, opt) === null)
    .map((opt) => opt.label);

  if (missingOptional.length > 0) {
    uncertaintyNotes.push(
      `${missingOptional.join(' and ')} ${missingOptional.length > 1 ? 'are' : 'is'} not recorded yet; adding ${missingOptional.length > 1 ? 'them' : 'it'} will refine garment fit.`
    );
  }
  if (sizeChart.chartVerificationStatus === 'Needs Verification' || sizeChart.chartVerificationStatus === 'Partially Available' || sizeChart.isDemoChart) {
    uncertaintyNotes.push(
      `Chart status is ${sizeChart.chartVerificationStatus}; confirm exact brand tolerances on ${brandName}'s official size guide before ordering.`
    );
  }
  if (!availableSizeMatched && availableSizes && availableSizes.length > 0) {
    uncertaintyNotes.push(
      `Your closest chart match (${chosen.row.sizeLabel}) is not listed among this item's available sizes (${availableSizes.join(', ')}).`
    );
  }

  // Real data-backed Fit Risk Alerts
  const fitRiskAlerts: string[] = [];
  const snugOrUpper = chosen.comparisons.filter((c) => c.verdict === 'Slightly Snug');
  const outOfRange = chosen.comparisons.filter((c) => c.verdict === 'Outside Range');

  if (snugOrUpper.length > 0) {
    fitRiskAlerts.push(
      `Your ${snugOrUpper.map((s) => s.metric.toLowerCase()).join(' and ')} sits near the upper limit of size ${chosen.row.sizeLabel}.`
    );
  }
  if (outOfRange.length > 0) {
    fitRiskAlerts.push(
      `Your ${outOfRange.map((s) => s.metric.toLowerCase()).join(' and ')} falls outside the standard band for ${chosen.row.sizeLabel}; check the alternative size.`
    );
  }
  if (
    categoryGroup === 'Footwear' &&
    typeof measurements.footWidthCm === 'number' &&
    measurements.footWidthCm >= 10.6
  ) {
    fitRiskAlerts.push(
      `Your foot width (${measurements.footWidthCm} cm) indicates a wider forefoot; consider Wide fit or half a size up in narrow sneakers.`
    );
  }
  if (fitPreference === 'Slim' || fitPreference === 'Oversized') {
    fitRiskAlerts.push(
      `Your selected ${fitPreference} fit preference adjusted this match relative to a standard Regular block.`
    );
  }
  if (
    usualSize &&
    normalizeSizeToken(usualSize) !== normalizeSizeToken(chosen.row.sizeLabel) &&
    !chosen.row.sizeLabel.split('/').some((part) => normalizeSizeToken(part) === normalizeSizeToken(usualSize))
  ) {
    fitRiskAlerts.push(
      `${brandName}'s grading (${chosen.row.sizeLabel}) differs from your most frequent size (${usualSize}).`
    );
  }
  if (!availableSizeMatched) {
    fitRiskAlerts.push('Best-fit size is currently not listed in the item size options.');
  }
  if (feedbackLengthAlert) {
    fitRiskAlerts.push(feedbackLengthAlert);
  }

  const matchedSummary = chosen.comparisons
    .map((c) => `${c.metric} (${c.userCm} cm vs ${c.brandMinCm}–${c.brandMaxCm} cm)`)
    .join(', ');

  const altIdx = alternativeSize
    ? sizeChart.rows.findIndex((r) => r.sizeLabel === alternativeSize)
    : -1;
  const altDirection = altIdx >= 0 && altIdx < chosen.idx ? 'closer' : 'roomier';
  const altText = alternativeSize
    ? ` Consider ${alternativeSize} if you are between sizes or prefer a ${altDirection} fit.`
    : '';

  const explanation = `Your recommended size is ${chosen.row.sizeLabel}. Based on your ${matchedSummary} and ${fitPreference} fit preference against ${brandName}'s ${categoryGroup} chart (${sizeChart.fitStandard}).${
    feedbackAppliedNote ? ` ${feedbackAppliedNote}` : ''
  }${altText}`;

  return {
    status: 'recommended',
    brandId,
    brandName,
    categoryGroup,
    fitPreference,
    recommendedSize: chosen.row.sizeLabel,
    originalSizeLabel: chosen.row.sizeLabel,
    alternativeSize,
    confidencePct: 0,
    confidenceLabel,
    confidenceCalibrated,
    confidenceNote,
    tightAreas,
    looseAreas,
    influencingMeasurements,
    matchingMetrics,
    outsideRangeMetrics,
    uncertaintyNotes,
    fitRiskAlerts,
    availableSizeMatched,
    feedbackAppliedNote,
    explanation,
    chartSourceNote: sizeChart.sourceNote,
    officialSizeGuideUrl: sizeChart.sourceUrl,
    lastVerifiedDate: sizeChart.lastUpdatedDate,
    chartVerificationStatus: sizeChart.chartVerificationStatus,
    isDemoChart: sizeChart.isDemoChart,
    internationalConversion: chosen.row.internationalEquiv,
    comparison: chosen.comparisons,
  };
}

export function buildFitDnaSummary(params: {
  fitDnaCode?: string | null;
  uid?: string | null;
  measurements: BodyMeasurementInput;
  fitPreference: FitPreference;
  brands: Brand[];
  sizeCharts: BrandSizeChart[];
  fitFeedbackHistory?: FitFeedbackRecord[];
}): FitDnaSummary {
  const {
    fitDnaCode,
    uid,
    measurements,
    fitPreference,
    brands,
    sizeCharts,
    fitFeedbackHistory,
  } = params;

  const measurementCategory = resolveMeasurementCategory(measurements);
  const categorySpecs = getCategoryMetricSpecs(measurementCategory);
  const recordedLabels: string[] = [];
  const missingMeasurements: string[] = [];
  const proportionProfile: FitDnaSummary['proportionProfile'] = [];

  for (const spec of categorySpecs) {
    const valueCm = readSpecValueCm(measurements, spec);
    if (valueCm !== null) {
      recordedLabels.push(spec.label);
    } else {
      missingMeasurements.push(spec.label);
    }
    proportionProfile.push({
      key: String(spec.key),
      label: spec.label,
      valueCm,
      referenceLowCm: spec.referenceLowCm,
      referenceHighCm: spec.referenceHighCm,
    });
  }

  const sizeCounts = new Map<string, number>();
  const brandSizeSpread: FitDnaSummary['brandSizeSpread'] = [];

  for (const brand of brands) {
    const primaryChart =
      measurementCategory === 'Footwear'
        ? sizeCharts.find((sc) => sc.brandId === brand.id && sc.categoryGroup === 'Footwear')
        : measurementCategory === 'Mens'
        ? sizeCharts.find((sc) => sc.brandId === brand.id && sc.gender === 'Men') ??
          sizeCharts.find((sc) => sc.brandId === brand.id)
        : sizeCharts.find((sc) => sc.brandId === brand.id && sc.gender === 'Women') ??
          sizeCharts.find((sc) => sc.brandId === brand.id);
    if (!primaryChart) continue;
    const rec = computeSizeRecommendation({
      brandId: brand.id,
      brandName: brand.name,
      categoryGroup: primaryChart.categoryGroup,
      fitPreference,
      measurements,
      sizeChart: primaryChart,
      fitFeedbackHistory,
    });
    if (rec.status === 'recommended' && rec.recommendedSize) {
      sizeCounts.set(rec.recommendedSize, (sizeCounts.get(rec.recommendedSize) || 0) + 1);
      brandSizeSpread.push({
        brandId: brand.id,
        brandName: brand.name,
        country: brand.country,
        categoryGroup: primaryChart.categoryGroup,
        recommendedSize: rec.recommendedSize,
        confidenceLabel: rec.confidenceLabel,
        isDemoChart: primaryChart.isDemoChart,
        chartVerificationStatus: primaryChart.chartVerificationStatus,
        fitStandard: primaryChart.fitStandard,
      });
    }
  }

  const frequentlyRecommendedSizes = Array.from(sizeCounts.entries())
    .map(([size, count]) => ({ size, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return {
    fitDnaId: fitDnaCode || deriveFallbackFitDnaId(uid),
    measurementCategory,
    completenessPct: Math.round((recordedLabels.length / Math.max(1, categorySpecs.length)) * 100),
    recordedCount: recordedLabels.length,
    totalFieldsCount: categorySpecs.length,
    recordedLabels,
    missingMeasurements,
    preferredFit: fitPreference,
    frequentlyRecommendedSizes,
    brandSizeSpread,
    proportionProfile,
  };
}

export function findApplicableBrandChart(params: {
  brand: Brand;
  categoryGroup: ChartCategoryGroup;
  genderAgeGroup: GenderAgeGroup;
  sizeCharts: BrandSizeChart[];
}): BrandSizeChart | null {
  const { brand, categoryGroup, genderAgeGroup, sizeCharts } = params;
  const categoryMatches = sizeCharts.filter(
    (sc) => sc.brandId === brand.id && sc.categoryGroup === categoryGroup
  );
  if (categoryMatches.length === 0) return null;

  if (genderAgeGroup === 'Kids') {
    return categoryMatches.find((sc) => sc.gender === 'Kids') ?? null;
  }

  const nonKids = categoryMatches.filter((sc) => sc.gender !== 'Kids');
  if (nonKids.length === 0) return null;

  if (genderAgeGroup === 'Men') {
    return (
      nonKids.find((sc) => sc.gender === 'Men') ??
      nonKids.find((sc) => sc.gender === 'Unisex') ??
      null
    );
  }

  if (genderAgeGroup === 'Women') {
    return (
      nonKids.find((sc) => sc.gender === 'Women') ??
      nonKids.find((sc) => sc.gender === 'Unisex') ??
      null
    );
  }

  // Unisex selected: prefer Unisex, then Men/Women adult charts
  return nonKids.find((sc) => sc.gender === 'Unisex') ?? nonKids[0] ?? null;
}

export function deriveFitResult(rec: SizeRecommendationResult): FitResultStatus {
  if (rec.status !== 'recommended' || !rec.recommendedSize) {
    return 'Cannot calculate';
  }
  const hasOutsideHigh = rec.comparison.some(
    (c) => c.verdict === 'Outside Range' && c.userCm > c.brandMaxCm
  );
  const hasOutsideLow = rec.comparison.some(
    (c) => c.verdict === 'Outside Range' && c.userCm < c.brandMinCm
  );

  if (hasOutsideHigh && hasOutsideLow) return 'Borderline';
  if (hasOutsideHigh || rec.tightAreas.length >= 2) return 'May be tight';
  if (hasOutsideLow || rec.looseAreas.length >= 2) return 'May be loose';
  if (rec.tightAreas.length > 0 && rec.looseAreas.length > 0) return 'Borderline';
  if (rec.tightAreas.length === 1) {
    return rec.confidenceLabel === 'Low' ? 'May be tight' : 'Borderline';
  }
  if (rec.looseAreas.length === 1) {
    return rec.confidenceLabel === 'Low' ? 'May be loose' : 'Borderline';
  }
  return 'Suitable';
}

function mapRowSizeForSystem(
  rec: SizeRecommendationResult,
  sizingSystem: SizingSystemCode
): string {
  if (rec.status !== 'recommended' || !rec.recommendedSize) return 'Not available';
  if (sizingSystem === 'CM') {
    const primaryComp =
      rec.categoryGroup === 'Footwear'
        ? rec.comparison.find((c) => c.metric === 'Foot Length')
        : rec.comparison[0];
    if (primaryComp) return `${primaryComp.brandMinCm}–${primaryComp.brandMaxCm} cm`;
  }
  const eq = rec.internationalConversion;
  if (eq) {
    const key = sizingSystem.toLowerCase() as 'in' | 'us' | 'uk' | 'eu' | 'jp';
    const mapped = eq[key];
    if (mapped && mapped.trim()) {
      return `${sizingSystem} ${mapped}`;
    }
  }
  return rec.recommendedSize;
}

export function compareBrandSizes(params: {
  brands: Brand[];
  selectedBrandIds: string[];
  categoryGroup: ChartCategoryGroup;
  genderAgeGroup: GenderAgeGroup;
  sizingSystem: SizingSystemCode;
  fitPreference: FitPreference;
  measurements: BodyMeasurementInput | null | undefined;
  sizeCharts: BrandSizeChart[];
  fitFeedbackHistory?: FitFeedbackRecord[];
  usualSize?: string | null;
}): CrossBrandComparisonMatrix {
  const {
    brands,
    selectedBrandIds,
    categoryGroup,
    genderAgeGroup,
    sizingSystem,
    fitPreference,
    measurements,
    sizeCharts,
    fitFeedbackHistory,
    usualSize,
  } = params;

  const uniqueBrandIds = Array.from(new Set(selectedBrandIds)).filter(Boolean);
  const targetBrands = uniqueBrandIds
    .map((id) => brands.find((b) => b.id === id))
    .filter((b): b is Brand => Boolean(b));

  const items: CrossBrandComparisonItem[] = targetBrands.map((brand) => {
    const brandSupportsGroup =
      brand.genderAgeGroups.includes(genderAgeGroup) ||
      (genderAgeGroup === 'Unisex' &&
        (brand.genderAgeGroups.includes('Men') ||
          brand.genderAgeGroups.includes('Women') ||
          brand.genderAgeGroups.includes('Unisex')));

    const chart = brandSupportsGroup
      ? findApplicableBrandChart({
          brand,
          categoryGroup,
          genderAgeGroup,
          sizeCharts,
        })
      : null;

    if (!brandSupportsGroup) {
      return {
        brandId: brand.id,
        brandName: brand.name,
        country: brand.country,
        market: brand.market,
        officialUrl: brand.officialUrl,
        officialSizeGuideUrl: brand.officialUrl,
        lastVerifiedDate: brand.lastVerifiedDate,
        categoryGroup,
        genderAgeGroup,
        sizingSystem,
        fitPreference,
        chartId: null,
        chartGender: null,
        chartFitStandard: null,
        chartCountrySystem: null,
        dataStatus: 'Not Available',
        fitResult: 'Cannot calculate',
        recommendedSize: 'Not available',
        originalSizeLabel: 'Not available',
        alternativeSize: null,
        systemDisplaySize: 'Not mapped',
        confidencePct: 0,
        confidenceLabel: 'Unavailable',
        confidenceCalibrated: false,
        confidenceNote: `${brand.name} does not list ${genderAgeGroup} sizing in this category.`,
        fitMemoryApplied: false,
        explanation: `${brand.name} supports ${brand.genderAgeGroups.join(', ')}, not ${genderAgeGroup}.`,
        matchingMetrics: [],
        outsideRangeMetrics: [],
        tightAreas: [],
        looseAreas: [],
        uncertaintyNotes: [`Select a supported segment (${brand.genderAgeGroups.join(', ')}) for ${brand.name}.`],
        fitRiskAlerts: [],
        missingFields: [],
        comparison: [],
      };
    }

    const rec = computeSizeRecommendation({
      brandId: brand.id,
      brandName: brand.name,
      categoryGroup,
      fitPreference,
      measurements,
      sizeChart: chart,
      fitFeedbackHistory,
      usualSize,
    });

    const fitResult = deriveFitResult(rec);
    const dataStatus: SizeChartVerificationStatus = rec.chartVerificationStatus || 'Not Available';

    return {
      brandId: brand.id,
      brandName: brand.name,
      country: brand.country,
      market: brand.market,
      officialUrl: brand.officialUrl,
      officialSizeGuideUrl: chart?.sourceUrl || brand.officialUrl,
      lastVerifiedDate: chart?.lastUpdatedDate || brand.lastVerifiedDate,
      categoryGroup,
      genderAgeGroup,
      sizingSystem,
      fitPreference,
      chartId: chart?.id ?? null,
      chartGender: chart?.gender ?? null,
      chartFitStandard: chart?.fitStandard ?? null,
      chartCountrySystem: chart?.countrySizingSystem ?? null,
      dataStatus,
      fitResult,
      recommendedSize: rec.recommendedSize ?? 'Not available',
      originalSizeLabel: rec.originalSizeLabel || rec.recommendedSize || 'Not available',
      alternativeSize: rec.alternativeSize,
      systemDisplaySize: mapRowSizeForSystem(rec, sizingSystem),
      confidencePct: 0,
      confidenceLabel: rec.confidenceLabel,
      confidenceCalibrated: rec.confidenceCalibrated,
      confidenceNote:
        rec.confidenceNote ||
        'Confidence cannot be determined cleanly with the current measurements.',
      fitMemoryApplied: Boolean(rec.feedbackAppliedNote),
      fitMemoryNote: rec.feedbackAppliedNote,
      explanation: rec.explanation,
      matchingMetrics: rec.matchingMetrics || [],
      outsideRangeMetrics: rec.outsideRangeMetrics || [],
      tightAreas: rec.tightAreas,
      looseAreas: rec.looseAreas,
      uncertaintyNotes: rec.uncertaintyNotes,
      fitRiskAlerts: rec.fitRiskAlerts,
      missingFields: rec.missingFields || [],
      comparison: rec.comparison,
    };
  });

  const calculatedCount = items.filter((i) => i.fitResult !== 'Cannot calculate').length;

  return {
    categoryGroup,
    genderAgeGroup,
    sizingSystem,
    fitPreference,
    measurementsUsed: {
      heightCm: measurements?.heightCm ?? null,
      weightKg: measurements?.weightKg ?? null,
      chestCm: measurements?.chestCm ?? null,
      bustCm: measurements?.bustCm ?? null,
      underbustCm: measurements?.underbustCm ?? null,
      waistCm: measurements?.waistCm ?? null,
      hipsCm: measurements?.hipsCm ?? null,
      shoulderCm: measurements?.shoulderCm ?? null,
      neckCm: measurements?.neckCm ?? null,
      sleeveLengthCm: measurements?.sleeveLengthCm ?? null,
      armCircumferenceCm: measurements?.armCircumferenceCm ?? null,
      inseamCm: measurements?.inseamCm ?? null,
      thighCm: measurements?.thighCm ?? null,
      footLengthCm: measurements?.footLengthCm ?? null,
      footWidthCm: measurements?.footWidthCm ?? null,
    },
    totalBrandsCompared: items.length,
    calculatedCount,
    unavailableCount: items.length - calculatedCount,
    items,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * General International Size Conversion Reference Table.
 * Strictly separated from brand-specific recommendations — never used to override brand size charts.
 */
export function getGeneralInternationalConversions(
  categoryGroup: ChartCategoryGroup,
  genderAgeGroup: GenderAgeGroup
): InternationalConversionEntry[] {
  if (genderAgeGroup === 'Kids') {
    return [
      { universalLabel: '2–3 Years', in: '20', us: '2T–3T', uk: '2–3Y', eu: '98', referenceNote: 'Height ~92–98 cm' },
      { universalLabel: '4–5 Years', in: '22', us: '4T–5T', uk: '4–5Y', eu: '110', referenceNote: 'Height ~104–110 cm' },
      { universalLabel: '6–7 Years', in: '24', us: '6–7', uk: '6–7Y', eu: '122', referenceNote: 'Height ~116–122 cm' },
      { universalLabel: '8–9 Years', in: '26', us: '8', uk: '8–9Y', eu: '134', referenceNote: 'Height ~128–134 cm' },
      { universalLabel: '10–12 Years', in: '28', us: '10–12', uk: '10–12Y', eu: '146–152', referenceNote: 'Height ~140–152 cm' },
    ];
  }

  if (categoryGroup === 'Footwear') {
    return [
      { universalLabel: 'EU 38', in: '5', us: '6 (M) / 7.5 (W)', uk: '5', eu: '38', referenceNote: 'Foot ~23.6–24.2 cm' },
      { universalLabel: 'EU 40', in: '6', us: '7 (M) / 8.5 (W)', uk: '6', eu: '40', referenceNote: 'Foot ~24.3–25.0 cm' },
      { universalLabel: 'EU 41', in: '7', us: '8 (M) / 9.5 (W)', uk: '7', eu: '41', referenceNote: 'Foot ~25.1–25.9 cm' },
      { universalLabel: 'EU 42', in: '8', us: '9 (M) / 10.5 (W)', uk: '8', eu: '42', referenceNote: 'Foot ~26.0–26.8 cm' },
      { universalLabel: 'EU 43', in: '9', us: '10 (M)', uk: '9', eu: '43', referenceNote: 'Foot ~26.9–27.6 cm' },
      { universalLabel: 'EU 44', in: '10', us: '11 (M)', uk: '10', eu: '44', referenceNote: 'Foot ~27.7–28.5 cm' },
      { universalLabel: 'EU 45', in: '11', us: '12 (M)', uk: '11', eu: '45', referenceNote: 'Foot ~28.6–29.4 cm' },
    ];
  }

  if (categoryGroup === 'Bottoms & Denim') {
    return [
      { universalLabel: '28 / XS', in: '28', us: '28 / 2–4 (W)', uk: '28 / 6–8 (W)', eu: '44 (M) / 34 (W)', referenceNote: 'Waist ~71–74 cm' },
      { universalLabel: '30 / S', in: '30', us: '30 / 6 (W)', uk: '30 / 10 (W)', eu: '46 (M) / 36–38 (W)', referenceNote: 'Waist ~75–79 cm' },
      { universalLabel: '32 / M', in: '32', us: '32 / 8–10 (W)', uk: '32 / 12 (W)', eu: '48 (M) / 38–40 (W)', referenceNote: 'Waist ~80–84 cm' },
      { universalLabel: '34 / L', in: '34', us: '34 / 12 (W)', uk: '34 / 14–16 (W)', eu: '50 (M) / 42 (W)', referenceNote: 'Waist ~85–89 cm' },
      { universalLabel: '36 / XL', in: '36', us: '36 / 14 (W)', uk: '36 / 18 (W)', eu: '52 (M) / 44 (W)', referenceNote: 'Waist ~90–95 cm' },
    ];
  }

  if (categoryGroup === 'Dresses' || (genderAgeGroup === 'Women' && categoryGroup !== 'Innerwear & Lingerie')) {
    return [
      { universalLabel: 'XS', in: 'XS / 32', us: '0–2', uk: '6', eu: '34', referenceNote: 'Bust ~80–84 cm · Waist ~62–66 cm' },
      { universalLabel: 'S', in: 'S / 34', us: '4', uk: '8', eu: '36', referenceNote: 'Bust ~85–89 cm · Waist ~67–71 cm' },
      { universalLabel: 'M', in: 'M / 36', us: '6–8', uk: '10–12', eu: '38', referenceNote: 'Bust ~90–94 cm · Waist ~72–76 cm' },
      { universalLabel: 'L', in: 'L / 38', us: '10–12', uk: '14', eu: '40–42', referenceNote: 'Bust ~95–100 cm · Waist ~77–82 cm' },
      { universalLabel: 'XL', in: 'XL / 40', us: '14', uk: '16–18', eu: '44', referenceNote: 'Bust ~101–107 cm · Waist ~83–88 cm' },
    ];
  }

  if (categoryGroup === 'Innerwear & Lingerie') {
    return [
      { universalLabel: 'S', in: '80 cm', us: 'S', uk: '30', eu: '46', referenceNote: 'Waist ~71–76 cm' },
      { universalLabel: 'M', in: '85 cm', us: 'M', uk: '32–34', eu: '48', referenceNote: 'Waist ~77–83 cm' },
      { universalLabel: 'L', in: '90 cm', us: 'L', uk: '36', eu: '50', referenceNote: 'Waist ~84–91 cm' },
      { universalLabel: 'XL', in: '95 cm', us: 'XL', uk: '38–40', eu: '52', referenceNote: 'Waist ~92–99 cm' },
    ];
  }

  // Default Adult Tops / Jackets / Kurtas
  return [
    { universalLabel: 'XS', in: '36', us: 'XS / 34', uk: '34', eu: '44', referenceNote: 'Chest ~84–89 cm' },
    { universalLabel: 'S', in: '38', us: 'S / 36', uk: '36–38', eu: '46–48', referenceNote: 'Chest ~90–96 cm' },
    { universalLabel: 'M', in: '40', us: 'M / 38–40', uk: '38–40', eu: '48–50', referenceNote: 'Chest ~97–102 cm' },
    { universalLabel: 'L', in: '42', us: 'L / 42', uk: '42', eu: '52', referenceNote: 'Chest ~103–108 cm' },
    { universalLabel: 'XL', in: '44', us: 'XL / 44', uk: '44–46', eu: '54', referenceNote: 'Chest ~109–116 cm' },
  ];
}

