import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  History,
  Info,
  RotateCcw,
  Ruler,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { isSafeExternalUrl, useFitora } from '../context/FitoraContext.tsx';
import { extractReadableError } from '../shared/errorUtils.ts';
import {
  cmToInches,
  compareBrandSizes,
  formatMeasurement,
  getGeneralInternationalConversions,
  getOptionalMetricsForCategory,
  getRequiredMetricsForCategory,
  inchesToCm,
} from '../shared/sizingEngine.ts';
import type {
  BodyMeasurementInput,
  BrandDirectorySection,
  ChartCategoryGroup,
  CrossBrandComparisonItem,
  CrossBrandComparisonMatrix,
  FitPreference,
  FitResultStatus,
  GenderAgeGroup,
  InternationalConversionEntry,
  MeasurementUnit,
  SizeChartVerificationStatus,
  SizeComparisonHistoryRecord,
  SizingSystemCode,
} from '../shared/types.ts';

const CATEGORIES: ChartCategoryGroup[] = [
  'Tops & Shirts',
  'Bottoms & Denim',
  'Kurtas & Ethnic',
  'Dresses',
  'Jackets & Activewear',
  'Footwear',
  'Innerwear & Lingerie',
];

const GENDER_GROUPS: GenderAgeGroup[] = ['Women', 'Men', 'Unisex', 'Kids'];
const SIZING_SYSTEMS: SizingSystemCode[] = ['IN', 'US', 'UK', 'EU', 'CM'];
const FIT_OPTIONS: Array<{ value: FitPreference; hint: string }> = [
  { value: 'Slim', hint: '−1.5 cm close contour bias' },
  { value: 'Regular', hint: 'Standard brand block' },
  { value: 'Relaxed', hint: '+2.5 cm ease allowance' },
  { value: 'Oversized', hint: '+5.0 cm drape allowance' },
];

interface BrandPreset {
  id: string;
  label: string;
  categoryGroup?: ChartCategoryGroup;
  genderAgeGroup?: GenderAgeGroup;
  brandIds: string[];
}

const BRAND_PRESETS: BrandPreset[] = [
  {
    id: 'global-7',
    label: 'Global Priority Brands (Nike, Adidas, Zara, H&M, Uniqlo, Levi’s, Puma)',
    brandIds: [
      'brand-nike',
      'brand-adidas',
      'brand-zara',
      'brand-hm',
      'brand-uniqlo',
      'brand-levis',
      'brand-puma',
    ],
  },
  {
    id: 'indian-wardrobe',
    label: 'Indian Priority Brands (Allen Solly, Peter England, Van Heusen, Max Fashion, Westside, Jockey, Bata)',
    brandIds: [
      'brand-allen-solly',
      'brand-peter-england',
      'brand-van-heusen',
      'brand-max-fashion',
      'brand-westside',
      'brand-jockey',
      'brand-bata',
    ],
  },
  {
    id: 'footwear-pro',
    label: 'Verified Footwear Brands (Nike, Adidas, Puma, Reebok, New Balance, ASICS, Skechers, Converse, Vans, Bata)',
    categoryGroup: 'Footwear',
    brandIds: [
      'brand-nike',
      'brand-adidas',
      'brand-puma',
      'brand-reebok',
      'brand-new-balance',
      'brand-asics',
      'brand-skechers',
      'brand-converse',
      'brand-vans',
      'brand-bata',
    ],
  },
  {
    id: 'kidswear-pack',
    label: 'Kidswear (Zara Kids, H&M Kids, Allen Solly Junior, Max Kids, Nike)',
    categoryGroup: 'Tops & Shirts',
    genderAgeGroup: 'Kids',
    brandIds: [
      'brand-zara-kids',
      'brand-hm-kids',
      'brand-allen-solly-junior',
      'brand-max-kids',
      'brand-nike',
    ],
  },
];

const FIT_RESULT_STYLES: Record<FitResultStatus, string> = {
  Suitable: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800',
  Borderline: 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800',
  'May be tight': 'bg-orange-50 dark:bg-orange-950/40 text-orange-800 dark:text-orange-200 border-orange-200 dark:border-orange-800',
  'May be loose': 'bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 border-sky-200 dark:border-sky-800',
  'Cannot calculate': 'bg-[#F2EDE4] dark:bg-[#25201B] text-[#6B655E] dark:text-[#A89E94] border-[#E6DFD3] dark:border-[#3A322A]',
};

const STATUS_BADGE_STYLES: Record<SizeChartVerificationStatus, string> = {
  Verified:
    'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200',
  'Partially Available':
    'bg-sky-50 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200',
  'Needs Verification':
    'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200',
  'Not Available':
    'bg-[#F2EDE4] dark:bg-[#231E1A] border-[#E6DFD3] dark:border-[#3A322A] text-[#6B655E] dark:text-[#A89E94]',
};

const QUICK_MEASUREMENT_FIELDS: Array<{
  key: keyof Omit<BodyMeasurementInput, 'unit' | 'measurementCategory'>;
  label: string;
  step: string;
  placeholder: string;
}> = [
  { key: 'chestCm', label: 'Chest / Bust', step: '0.5', placeholder: '94' },
  { key: 'underbustCm', label: 'Underbust', step: '0.5', placeholder: '78' },
  { key: 'waistCm', label: 'Waist', step: '0.5', placeholder: '78' },
  { key: 'hipsCm', label: 'Hips', step: '0.5', placeholder: '96' },
  { key: 'shoulderCm', label: 'Shoulder', step: '0.5', placeholder: '43' },
  { key: 'neckCm', label: 'Neck', step: '0.5', placeholder: '38' },
  { key: 'sleeveLengthCm', label: 'Sleeve', step: '0.5', placeholder: '61' },
  { key: 'inseamCm', label: 'Inseam', step: '0.5', placeholder: '78' },
  { key: 'footLengthCm', label: 'Foot Length', step: '0.1', placeholder: '26.2' },
  { key: 'footWidthCm', label: 'Foot Width', step: '0.1', placeholder: '9.8' },
];

export function SizeFinderPage() {
  const {
    brands,
    sizeCharts,
    measurements,
    profile,
    fitFeedbackHistory,
    usualSize,
    user,
    emailVerified,
    sizeComparisonHistory,
    saveBodyMeasurements,
    saveSizeComparisonHistory,
    deleteSizeComparisonHistory,
    navigate,
  } = useFitora();

  const initialGender: GenderAgeGroup =
    profile?.genderFocus === 'Men'
      ? 'Men'
      : profile?.genderFocus === 'Women'
      ? 'Women'
      : 'Women';

  const [categoryGroup, setCategoryGroup] = useState<ChartCategoryGroup>('Tops & Shirts');
  const [genderAgeGroup, setGenderAgeGroup] = useState<GenderAgeGroup>(initialGender);
  const [sizingSystem, setSizingSystem] = useState<SizingSystemCode>('IN');
  const [fitPreference, setFitPreference] = useState<FitPreference>(
    profile?.fitPreference || 'Regular'
  );
  const [selectedBrandIds, setSelectedBrandIds] = useState<string[]>(BRAND_PRESETS[0].brandIds);

  // Working what-if measurements initialized from saved FIT DNA
  const [unit, setUnit] = useState<MeasurementUnit>(measurements.unit || 'cm');
  const [draftMeasurements, setDraftMeasurements] = useState<BodyMeasurementInput>(measurements);
  const [hasUnsavedDraftChanges, setHasUnsavedDraftChanges] = useState(false);

  // Brand picker & table UI filters
  const [brandSearch, setBrandSearch] = useState('');
  const [brandSectionFilter, setBrandSectionFilter] = useState<'All' | 'With Charts' | BrandDirectorySection>('All');
  const [marketFilter, setMarketFilter] = useState<'All' | 'India' | 'International'>('All');
  const [verifiedOnlyFilter, setVerifiedOnlyFilter] = useState(false);
  const [showBrandDrawer, setShowBrandDrawer] = useState(false);

  // Results & inspection
  const [serverMatrix, setServerMatrix] = useState<CrossBrandComparisonMatrix | null>(null);
  const [serverConversions, setServerConversions] = useState<InternationalConversionEntry[] | null>(null);
  const [comparingServer, setComparingServer] = useState(false);
  const [expandedBrandId, setExpandedBrandId] = useState<string | null>(null);
  const [inspectedBrandId, setInspectedBrandId] = useState<string | null>(null);
  const [showConversionRef, setShowConversionRef] = useState(false);
  const [savingDraftToProfile, setSavingDraftToProfile] = useState(false);
  const [savingHistory, setSavingHistory] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Sync saved measurements into working draft unless user has edited locally
  useEffect(() => {
    if (!hasUnsavedDraftChanges) {
      setDraftMeasurements(measurements);
      setUnit(measurements.unit || 'cm');
    }
  }, [measurements, hasUnsavedDraftChanges]);

  useEffect(() => {
    if (profile?.fitPreference) {
      setFitPreference(profile.fitPreference);
    }
  }, [profile?.fitPreference]);

  // Immediate deterministic local matrix calculation (keeps UI snappy and works offline)
  const localMatrix = useMemo(() => {
    return compareBrandSizes({
      brands,
      selectedBrandIds,
      categoryGroup,
      genderAgeGroup,
      sizingSystem,
      fitPreference,
      measurements: draftMeasurements,
      sizeCharts,
      fitFeedbackHistory,
      usualSize,
    });
  }, [
    brands,
    selectedBrandIds,
    categoryGroup,
    genderAgeGroup,
    sizingSystem,
    fitPreference,
    draftMeasurements,
    sizeCharts,
    fitFeedbackHistory,
    usualSize,
  ]);

  const localConversions = useMemo(
    () => getGeneralInternationalConversions(categoryGroup, genderAgeGroup),
    [categoryGroup, genderAgeGroup]
  );

  // Also execute server API verification for /api/size-finder/compare
  useEffect(() => {
    if (selectedBrandIds.length === 0) {
      setServerMatrix(null);
      return;
    }
    let cancelled = false;
    const syncCompare = async () => {
      setComparingServer(true);
      try {
        const res = await fetch('/api/size-finder/compare', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            categoryGroup,
            genderAgeGroup,
            sizingSystem,
            fitPreference,
            brandIds: selectedBrandIds,
            measurements: draftMeasurements,
            fitFeedbackHistory,
            usualSize,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            matrix?: CrossBrandComparisonMatrix;
            generalConversions?: InternationalConversionEntry[];
          };
          if (!cancelled) {
            if (data.matrix) setServerMatrix(data.matrix);
            if (Array.isArray(data.generalConversions)) setServerConversions(data.generalConversions);
          }
        }
      } catch {
        // Local matrix already renders identically
      } finally {
        if (!cancelled) setComparingServer(false);
      }
    };
    void syncCompare();
    return () => {
      cancelled = true;
    };
  }, [
    categoryGroup,
    genderAgeGroup,
    sizingSystem,
    fitPreference,
    selectedBrandIds,
    draftMeasurements,
    fitFeedbackHistory,
    usualSize,
  ]);

  // Prefer live server matrix when synced with active selections, falling back seamlessly to deterministic local matrix
  const activeMatrix = useMemo(() => {
    if (
      serverMatrix &&
      serverMatrix.categoryGroup === localMatrix.categoryGroup &&
      serverMatrix.genderAgeGroup === localMatrix.genderAgeGroup &&
      serverMatrix.sizingSystem === localMatrix.sizingSystem &&
      serverMatrix.fitPreference === localMatrix.fitPreference &&
      serverMatrix.items.length === localMatrix.items.length &&
      serverMatrix.items.every((srvItem, idx) => srvItem.brandId === localMatrix.items[idx]?.brandId)
    ) {
      return serverMatrix;
    }
    return localMatrix;
  }, [localMatrix, serverMatrix]);

  const displayedComparisonItems = useMemo(() => {
    return activeMatrix.items.filter((item) => {
      if (marketFilter !== 'All' && item.market !== marketFilter) return false;
      if (verifiedOnlyFilter && item.dataStatus !== 'Verified') return false;
      return true;
    });
  }, [activeMatrix.items, marketFilter, verifiedOnlyFilter]);

  const activeConversions = serverConversions || localConversions;

  // Pick a calculated item for the detailed per-brand band breakdown
  const inspectedItem: CrossBrandComparisonItem | null = useMemo(() => {
    if (displayedComparisonItems.length === 0) return null;
    const found = displayedComparisonItems.find((i) => i.brandId === inspectedBrandId);
    if (found) return found;
    return (
      displayedComparisonItems.find((i) => i.comparison.length > 0) ||
      displayedComparisonItems[0]
    );
  }, [displayedComparisonItems, inspectedBrandId]);

  const requiredMetrics = useMemo(
    () => getRequiredMetricsForCategory(categoryGroup),
    [categoryGroup]
  );
  const optionalMetrics = useMemo(
    () => getOptionalMetricsForCategory(categoryGroup),
    [categoryGroup]
  );

  // Filter brands in drawer / selector
  const filteredBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    return brands.filter((b) => {
      if (q && !b.name.toLowerCase().includes(q) && !b.country.toLowerCase().includes(q)) {
        return false;
      }
      if (marketFilter !== 'All' && b.market !== marketFilter) {
        return false;
      }
      if (verifiedOnlyFilter) {
        const hasVerifiedCatChart = sizeCharts.some(
          (sc) =>
            sc.brandId === b.id &&
            sc.categoryGroup === categoryGroup &&
            sc.chartVerificationStatus === 'Verified'
        );
        if (!hasVerifiedCatChart) return false;
      }
      if (brandSectionFilter === 'With Charts') {
        const hasCatChart = sizeCharts.some(
          (sc) => sc.brandId === b.id && sc.categoryGroup === categoryGroup
        );
        if (!hasCatChart) return false;
      } else if (brandSectionFilter !== 'All') {
        if (b.brandCategory !== brandSectionFilter && !b.brandCategories.includes(brandSectionFilter)) {
          return false;
        }
      }
      return true;
    });
  }, [
    brands,
    sizeCharts,
    brandSearch,
    brandSectionFilter,
    categoryGroup,
    marketFilter,
    verifiedOnlyFilter,
  ]);

  const toggleBrand = (brandId: string) => {
    setSelectedBrandIds((prev) =>
      prev.includes(brandId)
        ? prev.filter((id) => id !== brandId)
        : prev.length >= 25
        ? prev
        : [...prev, brandId]
    );
  };

  const applyPreset = (preset: BrandPreset) => {
    if (preset.categoryGroup) setCategoryGroup(preset.categoryGroup);
    if (preset.genderAgeGroup) setGenderAgeGroup(preset.genderAgeGroup);
    setSelectedBrandIds(preset.brandIds);
    setStatusMessage(null);
  };

  const handleDraftMetricChange = (
    key: keyof Omit<BodyMeasurementInput, 'unit' | 'measurementCategory'>,
    raw: string
  ) => {
    setHasUnsavedDraftChanges(true);
    if (!raw.trim()) {
      setDraftMeasurements((prev) => ({
        ...prev,
        [key]: null,
        ...(key === 'chestCm' ? { bustCm: null } : {}),
      }));
      return;
    }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) return;
    const cmVal =
      key === 'weightKg' || unit === 'cm' ? Math.round(n * 10) / 10 : inchesToCm(n);
    setDraftMeasurements((prev) => ({
      ...prev,
      [key]: cmVal,
      ...(key === 'chestCm' && (prev.measurementCategory || 'Womens') === 'Womens'
        ? { bustCm: cmVal }
        : {}),
    }));
  };

  const handleResetToSaved = () => {
    setDraftMeasurements(measurements);
    setUnit(measurements.unit || 'cm');
    setHasUnsavedDraftChanges(false);
    setStatusMessage(null);
  };

  const handleSaveDraftToProfile = async () => {
    if (!user || !emailVerified) {
      navigate('auth');
      return;
    }
    setSavingDraftToProfile(true);
    setStatusMessage(null);
    try {
      await saveBodyMeasurements(
        { ...draftMeasurements, unit },
        'Saved from Smart Size Finder'
      );
      setHasUnsavedDraftChanges(false);
      setStatusMessage({
        type: 'success',
        text: 'Body measurements saved to your FIT DNA profile and Measurement History.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: extractReadableError(err, 'Unable to save measurements to your profile.'),
      });
    } finally {
      setSavingDraftToProfile(false);
    }
  };

  const handleSaveComparison = async () => {
    if (activeMatrix.items.length === 0) return;
    setSavingHistory(true);
    setStatusMessage(null);
    try {
      const saved = await saveSizeComparisonHistory(activeMatrix);
      setStatusMessage({
        type: 'success',
        text: saved.savedLocallyOnly
          ? 'Comparison saved to your active session history.'
          : 'Comparison snapshot saved to your private Supabase comparison history.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: extractReadableError(err, 'Unable to save comparison history.'),
      });
    } finally {
      setSavingHistory(false);
    }
  };

  const handleLoadHistoryEntry = (entry: SizeComparisonHistoryRecord) => {
    setCategoryGroup(entry.selectedCategory);
    setGenderAgeGroup(entry.genderAgeGroup);
    setSizingSystem(entry.sizingSystem);
    setFitPreference(entry.fitPreference);
    setSelectedBrandIds(entry.selectedBrands.map((b) => b.brandId));
    setStatusMessage({
      type: 'success',
      text: `Loaded comparison snapshot for ${entry.selectedCategory} (${entry.genderAgeGroup}).`,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Determine the primary chart metric for the Multi-Brand Visual Band SVG
  const primaryVisualMetric = useMemo(() => {
    if (categoryGroup === 'Footwear') return 'Foot Length';
    if (categoryGroup === 'Bottoms & Denim') return 'Waist';
    return 'Chest / Bust';
  }, [categoryGroup]);

  const multiBrandVisualData = useMemo(() => {
    const rows = displayedComparisonItems
      .map((item) => {
        const comp = item.comparison.find((c) => {
          if (primaryVisualMetric === 'Chest / Bust') {
            return c.metric === 'Chest' || c.metric === 'Bust' || c.metric === 'Underbust';
          }
          return c.metric === primaryVisualMetric;
        });
        if (!comp) return null;
        return {
          brandId: item.brandId,
          brandName: item.brandName,
          recommendedSize: item.recommendedSize,
          fitResult: item.fitResult,
          ...comp,
        };
      })
      .filter((r): r is NonNullable<typeof r> => Boolean(r));

    if (rows.length === 0) return null;
    const allVals = rows.flatMap((r) => [r.userCm, r.brandMinCm, r.brandMaxCm]);
    const minDomain = Math.floor(Math.min(...allVals) - (primaryVisualMetric === 'Foot Length' ? 1.5 : 5));
    const maxDomain = Math.ceil(Math.max(...allVals) + (primaryVisualMetric === 'Foot Length' ? 1.5 : 5));
    const userVal = rows[0].userCm;
    return { rows, minDomain, maxDomain, userVal };
  }, [displayedComparisonItems, primaryVisualMetric]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-10 fitora-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E6DFD3] dark:border-[#332C25] pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
            Universal Size Comparison Engine · {brands.length} Brands Indexed
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
            Smart Size Finder
          </h1>
          <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0] max-w-2xl">
            Enter your body measurements once and compare recommended clothing and footwear sizes
            across Indian and international brands using verified size charts and your FIT DNA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start">
          <button
            type="button"
            onClick={() => navigate('measurements')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6] hover:border-[#78563C] dark:hover:border-[#C69B74] transition-colors whitespace-nowrap shrink-0"
          >
            <Ruler className="w-3.5 h-3.5 text-[#78563C] dark:text-[#C69B74]" />
            <span>Full Measurement Studio</span>
          </button>
          <button
            type="button"
            onClick={handleSaveComparison}
            disabled={savingHistory || activeMatrix.items.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] rounded-lg text-xs font-medium hover:bg-[#332E2A] dark:hover:bg-[#D5AE88] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 fitora-pressable"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{savingHistory ? 'Saving...' : 'Save Comparison'}</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`p-3.5 rounded-lg border text-xs flex items-center justify-between gap-3 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 fitora-check-pop'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200 fitora-step-swap'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-[11px] underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Step 1–4 Configuration Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Category, Segment, Sizing System & Fit Preference */}
        <div className="lg:col-span-7 bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 space-y-6">
          {/* Category Selection */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
                1 · Clothing Category
              </span>
              <span className="text-[11px] text-[#6B655E] dark:text-[#A89E94]">
                Mandatory: {requiredMetrics.map((m) => m.label).join(', ')}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryGroup(cat)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    categoryGroup === cat
                      ? 'bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210]'
                      : 'bg-[#FAF8F4] dark:bg-[#141210] text-[#6B655E] dark:text-[#A89E94] border border-[#E6DFD3] dark:border-[#3A322A] hover:text-[#1C1917] dark:hover:text-[#FAF8F4]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Gender/Age + Country Sizing System Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-[#E6DFD3] dark:border-[#332C25]">
            <div className="space-y-2">
              <span className="block text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
                2 · Gender / Age Group
              </span>
              <div className="grid grid-cols-4 gap-1 p-1 bg-[#F2EDE4] dark:bg-[#231E1A] rounded-lg text-xs font-medium">
                {GENDER_GROUPS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGenderAgeGroup(g)}
                    className={`py-1.5 rounded-md transition-colors whitespace-nowrap ${
                      genderAgeGroup === g
                        ? 'bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#FAF8F4] shadow-sm'
                        : 'text-[#6B655E] dark:text-[#A89E94]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
                3 · Country Sizing System
              </span>
              <div className="grid grid-cols-5 gap-1 p-1 bg-[#F2EDE4] dark:bg-[#231E1A] rounded-lg text-xs font-medium">
                {SIZING_SYSTEMS.map((sys) => (
                  <button
                    key={sys}
                    type="button"
                    onClick={() => setSizingSystem(sys)}
                    className={`py-1.5 rounded-md transition-colors whitespace-nowrap ${
                      sizingSystem === sys
                        ? 'bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#FAF8F4] shadow-sm'
                        : 'text-[#6B655E] dark:text-[#A89E94]'
                    }`}
                  >
                    {sys}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Preferred Fit */}
          <div className="space-y-2.5 pt-4 border-t border-[#E6DFD3] dark:border-[#332C25]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
                4 · Preferred Fit
              </span>
              <span className="text-[11px] text-[#6B655E] dark:text-[#A89E94]">
                {FIT_OPTIONS.find((f) => f.value === fitPreference)?.hint}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FIT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFitPreference(opt.value)}
                  className={`px-3 py-2.5 rounded-lg border text-left transition-colors ${
                    fitPreference === opt.value
                      ? 'bg-[#1C1917] dark:bg-[#C69B74] border-[#1C1917] dark:border-[#C69B74] text-[#FAF8F4] dark:text-[#141210]'
                      : 'bg-[#FAF8F4] dark:bg-[#141210] border-[#E6DFD3] dark:border-[#3A322A] text-[#1C1917] dark:text-[#F5EFE6] hover:border-[#78563C]'
                  }`}
                >
                  <p className="text-xs font-semibold">{opt.value}</p>
                  <p
                    className={`text-[10px] mt-0.5 ${
                      fitPreference === opt.value
                        ? 'text-[#FAF8F4]/80 dark:text-[#141210]/80'
                        : 'text-[#6B655E] dark:text-[#A89E94]'
                    }`}
                  >
                    {opt.hint}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Active Body Measurements Panel (Loaded from FIT DNA + Quick Inline What-If) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
                Your Measurement Profile
              </p>
              <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0] mt-0.5">
                {user && emailVerified
                  ? hasUnsavedDraftChanges
                    ? 'Previewing inline edits · Save to keep in FIT DNA'
                    : 'Synced from your saved FIT DNA measurements'
                  : 'Enter your measurements once below to compare across brands'}
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F2EDE4] dark:bg-[#231E1A] rounded-lg text-[11px] font-medium shrink-0">
              {(['cm', 'in'] as MeasurementUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    unit === u
                      ? 'bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#FAF8F4]'
                      : 'text-[#6B655E] dark:text-[#A89E94]'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3">
            {QUICK_MEASUREMENT_FIELDS.map((f) => {
              const rawCm =
                f.key === 'chestCm'
                  ? draftMeasurements.chestCm ?? draftMeasurements.bustCm
                  : draftMeasurements[f.key];
              const displayVal =
                typeof rawCm === 'number' && rawCm > 0
                  ? unit === 'cm'
                    ? String(rawCm)
                    : String(cmToInches(rawCm))
                  : '';
              const isRequired = requiredMetrics.some(
                (r) => r.key === f.key || r.fallbackKey === f.key
              );
              const isOptional = optionalMetrics.some(
                (o) => o.key === f.key || o.fallbackKey === f.key
              );

              return (
                <div key={f.key} className="space-y-1">
                  <label
                    htmlFor={`sf-${f.key}`}
                    className="flex items-center justify-between text-[11px] font-medium text-[#1C1917] dark:text-[#F5EFE6]"
                  >
                    <span>
                      {f.label} ({unit})
                    </span>
                    {isRequired ? (
                      <span className="text-[10px] text-[#78563C] dark:text-[#C69B74] font-semibold">
                        Req
                      </span>
                    ) : isOptional ? (
                      <span className="text-[10px] text-[#6B655E] dark:text-[#A89E94]">Opt</span>
                    ) : null}
                  </label>
                  <input
                    id={`sf-${f.key}`}
                    type="number"
                    step={f.step}
                    value={displayVal}
                    onChange={(e) => handleDraftMetricChange(f.key, e.target.value)}
                    placeholder={
                      unit === 'cm'
                        ? f.placeholder
                        : String(cmToInches(Number(f.placeholder)))
                    }
                    className={`w-full px-3 py-1.5 font-mono text-xs rounded-lg border bg-[#FAF8F4] dark:bg-[#141210] text-[#1C1917] dark:text-[#FAF8F4] tabular-nums focus:outline-none focus:border-[#78563C] ${
                      isRequired && !displayVal
                        ? 'border-amber-400 dark:border-amber-700'
                        : 'border-[#E6DFD3] dark:border-[#3A322A]'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E6DFD3] dark:border-[#332C25]">
            {hasUnsavedDraftChanges ? (
              <button
                type="button"
                onClick={handleResetToSaved}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6B655E] dark:text-[#B5AAA0] hover:text-[#1C1917] dark:hover:text-[#FAF8F4]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Saved</span>
              </button>
            ) : (
              <span className="text-[11px] text-[#6B655E] dark:text-[#A89E94]">
                Fit feedback logs active: {fitFeedbackHistory.length}
              </span>
            )}

            <button
              type="button"
              onClick={handleSaveDraftToProfile}
              disabled={savingDraftToProfile}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F2EDE4] dark:bg-[#231E1A] border border-[#E6DFD3] dark:border-[#3A322A] text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4] hover:border-[#78563C] transition-colors disabled:opacity-60"
            >
              <span>
                {!user || !emailVerified
                  ? 'Sign in to Save Profile'
                  : savingDraftToProfile
                  ? 'Saving...'
                  : 'Save to FIT DNA'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Step 5: Multi-Brand Selector + Quick Presets */}
      <section className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
              5 · Brands to Compare ({selectedBrandIds.length} selected)
            </p>
            <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0] mt-1">
              Use a preset lineup or open the full {brands.length}-brand selector to compare any mix of Indian and global brands.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowBrandDrawer((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E6DFD3] dark:border-[#3A322A] bg-[#FAF8F4] dark:bg-[#141210] text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4] hover:border-[#78563C] shrink-0 self-start"
          >
            <span>{showBrandDrawer ? 'Hide Brand Directory' : `Browse All ${brands.length} Brands`}</span>
            {showBrandDrawer ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Preset Buttons */}
        <div className="flex flex-wrap gap-2">
          {BRAND_PRESETS.map((preset) => {
            const isExactMatch =
              preset.brandIds.length === selectedBrandIds.length &&
              preset.brandIds.every((id) => selectedBrandIds.includes(id));
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors text-left fitora-pressable ${
                  isExactMatch
                    ? 'bg-[#78563C] dark:bg-[#C69B74] text-white dark:text-[#141210] border-[#78563C] dark:border-[#C69B74]'
                    : 'bg-[#FAF8F4] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5EFE6] border-[#E6DFD3] dark:border-[#3A322A] hover:border-[#78563C]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Selected Brand Chips (clean rectangular remove buttons) */}
        <div className="flex flex-wrap items-center gap-2">
          {activeMatrix.items.map((item) => (
            <button
              key={item.brandId}
              type="button"
              onClick={() => toggleBrand(item.brandId)}
              title="Click to remove from comparison"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#F2EDE4] dark:bg-[#25201B] border border-[#E6DFD3] dark:border-[#3A322A] text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6] hover:border-[#78563C]"
            >
              <span>{item.brandName}</span>
              <span className="text-[#6B655E] dark:text-[#A89E94] text-[10px]">×</span>
            </button>
          ))}
          {selectedBrandIds.length === 0 && (
            <span className="text-xs text-[#6B655E] dark:text-[#A89E94]">
              No brands selected. Choose a preset above or browse brands below.
            </span>
          )}
        </div>

        {/* Expandable Brand Directory Picker */}
        {showBrandDrawer && (
          <div className="pt-4 border-t border-[#E6DFD3] dark:border-[#332C25] space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#6B655E] dark:text-[#A89E94] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={brandSearch}
                  onChange={(e) => setBrandSearch(e.target.value)}
                  placeholder="Search any brand or country (e.g. Uniqlo, Fabindia, Levi's, Bata)..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4] focus:outline-none focus:border-[#78563C]"
                />
              </div>

              <select
                value={brandSectionFilter}
                onChange={(e) =>
                  setBrandSectionFilter(
                    e.target.value as 'All' | 'With Charts' | BrandDirectorySection
                  )
                }
                className="px-3 py-2 text-xs bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4] focus:outline-none focus:border-[#78563C]"
              >
                <option value="All">All {brands.length} Brands</option>
                <option value="With Charts">Brands with {categoryGroup} Charts</option>
                <option value="International Fashion">International Fashion</option>
                <option value="Indian Fashion">Indian Fashion</option>
                <option value="Footwear & Sportswear">Footwear &amp; Sportswear</option>
                <option value="Luxury & Premium">Luxury &amp; Premium</option>
                <option value="Innerwear & Activewear">Innerwear &amp; Activewear</option>
                <option value="Kidswear">Kidswear</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
              {filteredBrands.map((brand) => {
                const isSelected = selectedBrandIds.includes(brand.id);
                const hasChart = sizeCharts.some(
                  (sc) => sc.brandId === brand.id && sc.categoryGroup === categoryGroup
                );
                return (
                  <button
                    key={brand.id}
                    type="button"
                    onClick={() => toggleBrand(brand.id)}
                    className={`p-3 rounded-lg border text-left transition-colors flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#F2EDE4] dark:bg-[#28221D] border-[#78563C] dark:border-[#C69B74]'
                        : 'bg-[#FAF8F4] dark:bg-[#141210] border-[#E6DFD3] dark:border-[#3A322A] hover:border-[#78563C]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1C1917] dark:text-[#FAF8F4] truncate">
                        {brand.name}
                      </p>
                      <p className="text-[11px] text-[#6B655E] dark:text-[#A89E94] mt-0.5 truncate">
                        {brand.country} · {hasChart ? 'Chart Indexed' : 'No Chart Yet'}
                      </p>
                    </div>
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected
                          ? 'bg-[#1C1917] dark:bg-[#C69B74] border-[#1C1917] dark:border-[#C69B74] text-white dark:text-[#141210]'
                          : 'border-[#C8BFB2] dark:border-[#4A4036]'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Step 6: Cross-Brand Size Comparison Table */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
              Cross-Brand Size Comparison
            </h2>
            <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0] mt-1">
              {categoryGroup} · {genderAgeGroup} · {fitPreference} Fit · {sizingSystem} System ·{' '}
              <span className="font-mono tabular-nums">
                {displayedComparisonItems.filter((i) => i.fitResult !== 'Cannot calculate').length}/
                {displayedComparisonItems.length}
              </span>{' '}
              brands matched
              {comparingServer ? ' · Syncing...' : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#F2EDE4] dark:bg-[#231E1A] rounded-lg text-xs font-medium">
              {(['All', 'India', 'International'] as const).map((mk) => (
                <button
                  key={mk}
                  type="button"
                  onClick={() => setMarketFilter(mk)}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    marketFilter === mk
                      ? 'bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#FAF8F4] shadow-sm'
                      : 'text-[#6B655E] dark:text-[#A89E94]'
                  }`}
                >
                  {mk}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setVerifiedOnlyFilter((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                verifiedOnlyFilter
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-white dark:bg-[#1E1A17] border-[#E6DFD3] dark:border-[#3A322A] text-[#6B655E] dark:text-[#A89E94] hover:border-[#78563C]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verified Charts Only</span>
            </button>

            <button
              type="button"
              onClick={() => setShowConversionRef((prev) => !prev)}
              className="text-xs font-medium text-[#78563C] dark:text-[#C69B74] hover:underline ml-1"
            >
              {showConversionRef
                ? 'Hide Conversion Table ↑'
                : 'General International Table ↓'}
            </button>
          </div>
        </div>

        {(() => {
          const missingReq = requiredMetrics.filter((m) => {
            const val = draftMeasurements[m.key];
            const fbVal = m.fallbackKey ? draftMeasurements[m.fallbackKey] : null;
            return (typeof val !== 'number' || val <= 0) && (typeof fbVal !== 'number' || fbVal <= 0);
          });
          if (missingReq.length === 0 || displayedComparisonItems.length === 0) return null;
          return (
            <div className="p-4 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-100">
                <Info className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    Enter your {missingReq.map((m) => m.label).join(' & ')} above to calculate {categoryGroup} sizes
                  </p>
                  <p className="text-[11px] text-amber-900/80 dark:text-amber-200/80 mt-0.5">
                    Rows show &ldquo;Cannot calculate&rdquo; whenever a required body measurement is empty rather than guessing a size.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {missingReq.map((m) => {
                  const focusId =
                    m.key === 'bustCm'
                      ? 'sf-chestCm'
                      : `sf-${m.key}`;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => {
                        const el = document.getElementById(focusId);
                        if (el) {
                          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          el.focus();
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-xs font-medium whitespace-nowrap"
                    >
                      Enter {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        <div
          key={`${categoryGroup}-${genderAgeGroup}-${sizingSystem}-${fitPreference}`}
          className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl overflow-hidden fitora-step-swap"
        >
          {displayedComparisonItems.length === 0 ? (
            <div className="p-10 text-center space-y-2 text-sm text-[#6B655E] dark:text-[#B5AAA0]">
              <p>
                {activeMatrix.items.length === 0
                  ? 'Select one or more brands above to compute your cross-brand size comparison.'
                  : 'No selected brands match the current market / verified-chart filter.'}
              </p>
              {activeMatrix.items.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMarketFilter('All');
                    setVerifiedOnlyFilter(false);
                  }}
                  className="text-xs font-medium text-[#78563C] dark:text-[#C69B74] underline"
                >
                  Reset table filters
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF8F4] dark:bg-[#171411] border-b border-[#E6DFD3] dark:border-[#332C25] text-[11px] font-medium uppercase tracking-wider text-[#6B655E] dark:text-[#A89E94]">
                    <th className="py-3.5 px-4">Brand</th>
                    <th className="py-3.5 px-4">Recommended Size</th>
                    <th className="py-3.5 px-4">Brand Label / {sizingSystem}</th>
                    <th className="py-3.5 px-4">Fit Result</th>
                    <th className="py-3.5 px-4">Confidence</th>
                    <th className="py-3.5 px-4">Size Chart Status</th>
                    <th className="py-3.5 px-4 text-right">Details &amp; Links</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DFD3] dark:divide-[#2D2620] text-sm">
                  {displayedComparisonItems.map((item) => {
                    const isExpanded = expandedBrandId === item.brandId;
                    const confidenceTone =
                      item.confidenceLabel === 'High'
                        ? 'text-emerald-800 dark:text-emerald-300'
                        : item.confidenceLabel === 'Medium'
                        ? 'text-amber-800 dark:text-amber-300'
                        : item.confidenceLabel === 'Low'
                        ? 'text-orange-800 dark:text-orange-300'
                        : 'text-[#6B655E] dark:text-[#A89E94]';

                    return (
                      <React.Fragment key={item.brandId}>
                        <tr
                          className={`hover:bg-[#FAF8F4]/70 dark:hover:bg-[#231D17] transition-colors ${
                            inspectedItem?.brandId === item.brandId
                              ? 'bg-[#FAF8F4]/90 dark:bg-[#231D17]/80'
                              : ''
                          }`}
                        >
                          <td className="py-4 px-4 align-top">
                            <p className="font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                              {item.brandName}
                            </p>
                            <p className="text-[11px] text-[#6B655E] dark:text-[#A89E94] mt-0.5">
                              {item.country}
                              {item.chartFitStandard ? ` · ${item.chartFitStandard}` : ''}
                            </p>
                            {item.fitMemoryApplied && (
                              <p className="inline-flex items-center gap-1 mt-1 text-[11px] text-[#78563C] dark:text-[#C69B74]">
                                <Sparkles className="w-3 h-3" />
                                <span>Fit Memory active</span>
                              </p>
                            )}
                          </td>

                          <td className="py-4 px-4 align-top">
                            <span
                              className={`font-serif text-lg font-semibold tabular-nums ${
                                item.fitResult === 'Cannot calculate'
                                  ? 'text-sm font-sans text-[#6B655E] dark:text-[#A89E94]'
                                  : 'text-[#1C1917] dark:text-[#FAF8F4]'
                              }`}
                            >
                              {item.recommendedSize}
                            </span>
                            {item.alternativeSize && (
                              <p className="text-[11px] text-[#6B655E] dark:text-[#A89E94] mt-0.5">
                                Alt: {item.alternativeSize}
                              </p>
                            )}
                          </td>

                          <td className="py-4 px-4 align-top font-mono text-xs text-[#1C1917] dark:text-[#F5EFE6] tabular-nums space-y-0.5">
                            <p>{item.originalSizeLabel}</p>
                            <p className="text-[11px] text-[#6B655E] dark:text-[#A89E94]">
                              {sizingSystem}: {item.systemDisplaySize}
                            </p>
                          </td>

                          <td className="py-4 px-4 align-top">
                            <span
                              className={`inline-block px-2.5 py-1 text-[11px] font-medium rounded border whitespace-nowrap ${FIT_RESULT_STYLES[item.fitResult]}`}
                            >
                              {item.fitResult}
                            </span>
                          </td>

                          <td className="py-4 px-4 align-top">
                            <p className={`text-xs font-semibold ${confidenceTone}`}>
                              {item.confidenceLabel}
                            </p>
                            <p className="text-[11px] text-[#6B655E] dark:text-[#A89E94] mt-0.5 max-w-[210px]">
                              {item.confidenceNote}
                            </p>
                          </td>

                          <td className="py-4 px-4 align-top text-xs space-y-1">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] whitespace-nowrap ${STATUS_BADGE_STYLES[item.dataStatus]}`}
                            >
                              {item.dataStatus === 'Verified' ? (
                                <ShieldCheck className="w-3 h-3" />
                              ) : (
                                <Info className="w-3 h-3" />
                              )}
                              <span>{item.dataStatus}</span>
                            </span>
                            {item.lastVerifiedDate && (
                              <p className="text-[10px] text-[#6B655E] dark:text-[#A89E94]">
                                Verified {item.lastVerifiedDate}
                              </p>
                            )}
                          </td>

                          <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setInspectedBrandId(item.brandId);
                                  setExpandedBrandId(isExpanded ? null : item.brandId);
                                }}
                                className="text-xs font-medium text-[#78563C] dark:text-[#C69B74] hover:underline"
                              >
                                {isExpanded ? 'Hide' : 'Breakdown'}
                              </button>
                              {isSafeExternalUrl(item.officialSizeGuideUrl) && (
                                <a
                                  href={item.officialSizeGuideUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[#6B655E] dark:text-[#B5AAA0] hover:text-[#1C1917] dark:hover:text-[#FAF8F4] hover:underline"
                                >
                                  <span>Size Guide</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                              {isSafeExternalUrl(item.officialUrl) && (
                                <a
                                  href={item.officialUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4] hover:underline"
                                >
                                  <span>Store</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-[#FAF8F4] dark:bg-[#171411]">
                            <td colSpan={7} className="p-5 space-y-4 fitora-step-swap">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <p className="text-xs sm:text-sm text-[#1C1917] dark:text-[#F5EFE6] leading-relaxed">
                                  {item.explanation}
                                </p>
                                {item.missingFields.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => navigate('measurements')}
                                    className="px-3 py-1.5 rounded-lg bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-xs font-medium whitespace-nowrap shrink-0"
                                  >
                                    Add {item.missingFields.join(' & ')}
                                  </button>
                                )}
                              </div>

                              {(item.matchingMetrics.length > 0 || item.outsideRangeMetrics.length > 0) && (
                                <div className="flex flex-wrap gap-2 text-[11px]">
                                  {item.matchingMetrics.length > 0 && (
                                    <span className="px-2.5 py-1 rounded bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200">
                                      Matching metrics: {item.matchingMetrics.join(', ')}
                                    </span>
                                  )}
                                  {item.outsideRangeMetrics.length > 0 && (
                                    <span className="px-2.5 py-1 rounded bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 text-orange-800 dark:text-orange-200">
                                      Outside band: {item.outsideRangeMetrics.join(', ')}
                                    </span>
                                  )}
                                </div>
                              )}

                              {item.comparison.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                  {item.comparison.map((c) => (
                                    <div
                                      key={c.metric}
                                      className="p-3 rounded-lg bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] space-y-1.5"
                                    >
                                      <div className="flex items-center justify-between text-xs">
                                        <span className="font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                                          {c.metric}
                                        </span>
                                        <span className="font-mono text-[11px] text-[#6B655E] dark:text-[#B5AAA0] tabular-nums">
                                          {formatMeasurement(c.userCm, unit)} vs{' '}
                                          {c.brandMinCm}–{c.brandMaxCm} cm
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between text-[11px]">
                                        <span className="text-[#6B655E] dark:text-[#A89E94]">
                                          Delta: {c.deltaCm > 0 ? `+${c.deltaCm}` : c.deltaCm} cm
                                        </span>
                                        <span className="font-medium text-[#78563C] dark:text-[#C69B74]">
                                          {c.verdict}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {(item.fitRiskAlerts.length > 0 || item.uncertaintyNotes.length > 0) && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                  {item.fitRiskAlerts.length > 0 && (
                                    <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-1">
                                      <p className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                                        <ShieldAlert className="w-3.5 h-3.5" />
                                        Fit Risk Notes
                                      </p>
                                      {item.fitRiskAlerts.map((alert, idx) => (
                                        <p key={idx} className="text-amber-900/90 dark:text-amber-200/90">
                                          · {alert}
                                        </p>
                                      ))}
                                    </div>
                                  )}
                                  {item.uncertaintyNotes.length > 0 && (
                                    <div className="p-3 rounded-lg bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] space-y-1">
                                      <p className="font-semibold text-[#1C1917] dark:text-[#FAF8F4] flex items-center gap-1.5">
                                        <Info className="w-3.5 h-3.5 text-[#78563C] dark:text-[#C69B74]" />
                                        Data Transparency Notes
                                      </p>
                                      {item.uncertaintyNotes.map((note, idx) => (
                                        <p key={idx} className="text-[#6B655E] dark:text-[#B5AAA0]">
                                          · {note}
                                        </p>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Step 7: Visual Measurement Comparison & Multi-Brand Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Multi-Brand SVG Band Chart */}
        <div className="lg:col-span-7 bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
                Multi-Brand Band Visualizer
              </p>
              <h3 className="font-serif text-xl font-semibold text-[#1C1917] dark:text-[#FAF8F4] mt-0.5">
                Your {primaryVisualMetric} vs. Brand Recommended Bands
              </h3>
            </div>
            {multiBrandVisualData && (
              <span className="font-mono text-xs text-[#1C1917] dark:text-[#FAF8F4] tabular-nums">
                You: {multiBrandVisualData.userVal} cm
              </span>
            )}
          </div>

          {!multiBrandVisualData ? (
            <div className="p-6 rounded-xl bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#332C25] text-xs text-[#6B655E] dark:text-[#A89E94]">
              Enter your mandatory {primaryVisualMetric.toLowerCase()} measurement and select brands
              with indexed charts to visualize how each brand’s recommended size band aligns with
              your body.
            </div>
          ) : (
            <div className="space-y-3">
              {multiBrandVisualData.rows.map((row) => {
                const span = Math.max(1, multiBrandVisualData.maxDomain - multiBrandVisualData.minDomain);
                const leftPct = Math.max(
                  0,
                  Math.min(100, ((row.brandMinCm - multiBrandVisualData.minDomain) / span) * 100)
                );
                const widthPct = Math.max(
                  4,
                  Math.min(100 - leftPct, ((row.brandMaxCm - row.brandMinCm) / span) * 100)
                );
                const userPct = Math.max(
                  0,
                  Math.min(100, ((multiBrandVisualData.userVal - multiBrandVisualData.minDomain) / span) * 100)
                );

                const barColor =
                  row.verdict === 'Exact Match'
                    ? 'bg-emerald-600 dark:bg-emerald-500'
                    : row.verdict === 'Outside Range'
                    ? 'bg-red-600 dark:bg-red-500'
                    : 'bg-amber-600 dark:bg-amber-500';

                return (
                  <button
                    key={row.brandId}
                    type="button"
                    onClick={() => setInspectedBrandId(row.brandId)}
                    className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                      inspectedItem?.brandId === row.brandId
                        ? 'bg-[#FAF8F4] dark:bg-[#141210] border-[#78563C] dark:border-[#C69B74]'
                        : 'border-transparent hover:bg-[#FAF8F4]/70 dark:hover:bg-[#141210]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                        {row.brandName} · <span className="font-serif font-semibold">{row.recommendedSize}</span>
                      </span>
                      <span className="font-mono text-[11px] text-[#6B655E] dark:text-[#A89E94] tabular-nums">
                        {row.brandMinCm}–{row.brandMaxCm} cm · {row.verdict}
                      </span>
                    </div>
                    <div className="relative h-3 rounded bg-[#F2EDE4] dark:bg-[#2B241E] overflow-hidden">
                      <div
                        className={`absolute top-0 bottom-0 rounded ${barColor} opacity-80 transition-all duration-300 ease-out`}
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-[#1C1917] dark:bg-[#FAF8F4] transition-all duration-300 ease-out"
                        style={{ left: `${userPct}%` }}
                        title={`Your ${primaryVisualMetric}: ${row.userCm} cm`}
                      />
                    </div>
                  </button>
                );
              })}

              <div className="flex flex-wrap items-center gap-4 pt-2 text-[11px] text-[#6B655E] dark:text-[#A89E94] border-t border-[#E6DFD3] dark:border-[#332C25]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" /> Suitable range
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-600" /> Slightly snug / roomy
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-red-600" /> Outside band
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-0.5 h-3 bg-[#1C1917] dark:bg-[#FAF8F4]" /> Your measurement
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Selected Brand Detailed Metric Breakdown */}
        <div className="lg:col-span-5 bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
                Per-Metric Range Fit
              </p>
              <h3 className="font-serif text-xl font-semibold text-[#1C1917] dark:text-[#FAF8F4] mt-0.5">
                {inspectedItem ? inspectedItem.brandName : 'Select a Brand'}
              </h3>
            </div>
            {inspectedItem && (
              <span className="font-serif text-lg font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                {inspectedItem.recommendedSize}
              </span>
            )}
          </div>

          {!inspectedItem || inspectedItem.comparison.length === 0 ? (
            <div className="p-5 rounded-xl bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#332C25] text-xs text-[#6B655E] dark:text-[#A89E94]">
              {inspectedItem
                ? inspectedItem.explanation
                : 'Click any compared brand row to inspect metric-by-metric garment tolerances.'}
            </div>
          ) : (
            <div className="space-y-3">
              {inspectedItem.comparison.map((c) => {
                const pad = c.metric === 'Foot Length' ? 1.5 : 6;
                const minR = c.brandMinCm - pad;
                const maxR = c.brandMaxCm + pad;
                const total = Math.max(1, maxR - minR);
                const bandL = ((c.brandMinCm - minR) / total) * 100;
                const bandW = ((c.brandMaxCm - c.brandMinCm) / total) * 100;
                const markerL = Math.max(2, Math.min(98, ((c.userCm - minR) / total) * 100));

                return (
                  <div
                    key={c.metric}
                    className="p-3 rounded-lg bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#332C25] space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                        {c.metric}
                      </span>
                      <span className="font-mono text-[11px] text-[#6B655E] dark:text-[#B5AAA0] tabular-nums">
                        {c.userCm} cm · Brand {c.brandMinCm}–{c.brandMaxCm} cm
                      </span>
                    </div>
                    <div className="relative h-2.5 rounded bg-[#E6DFD3] dark:bg-[#2B241E]">
                      <div
                        className="absolute top-0 bottom-0 rounded bg-[#78563C]/45 dark:bg-[#C69B74]/45 transition-all duration-300 ease-out"
                        style={{ left: `${bandL}%`, width: `${bandW}%` }}
                      />
                      <div
                        className="absolute -top-1 w-2.5 h-4 rounded-sm bg-[#1C1917] dark:bg-[#FAF8F4] transition-all duration-300 ease-out"
                        style={{ left: `calc(${markerL}% - 5px)` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#6B655E] dark:text-[#A89E94]">
                      <span>{c.verdict}</span>
                      <span className="font-mono tabular-nums">
                        Center delta: {c.deltaCm > 0 ? `+${c.deltaCm}` : c.deltaCm} cm
                      </span>
                    </div>
                  </div>
                );
              })}

              {inspectedItem.fitMemoryNote && (
                <p className="text-xs text-[#78563C] dark:text-[#C69B74] pt-1">
                  · {inspectedItem.fitMemoryNote}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Step 8: Separate General International Size Conversion Reference */}
      {showConversionRef && (
        <section className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E6DFD3] dark:border-[#332C25] pb-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
                General Reference Guide · Not Brand-Specific
              </p>
              <h3 className="font-serif text-xl font-semibold text-[#1C1917] dark:text-[#FAF8F4] mt-0.5">
                General International Size Conversion ({categoryGroup} · {genderAgeGroup})
              </h3>
            </div>
            <span className="text-[11px] text-[#6B655E] dark:text-[#A89E94]">
              Never replaces exact brand size charts
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6DFD3] dark:border-[#332C25] text-[11px] uppercase tracking-wider text-[#6B655E] dark:text-[#A89E94]">
                  <th className="py-2.5 px-3">Label</th>
                  <th className="py-2.5 px-3">India (IN)</th>
                  <th className="py-2.5 px-3">US</th>
                  <th className="py-2.5 px-3">UK</th>
                  <th className="py-2.5 px-3">EU</th>
                  <th className="py-2.5 px-3">Reference Range</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE4] dark:divide-[#2D2620] font-mono tabular-nums">
                {activeConversions.map((row) => (
                  <tr key={row.universalLabel}>
                    <td className="py-2.5 px-3 font-sans font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                      {row.universalLabel}
                    </td>
                    <td className="py-2.5 px-3 text-[#1C1917] dark:text-[#F5EFE6]">{row.in}</td>
                    <td className="py-2.5 px-3 text-[#1C1917] dark:text-[#F5EFE6]">{row.us}</td>
                    <td className="py-2.5 px-3 text-[#1C1917] dark:text-[#F5EFE6]">{row.uk}</td>
                    <td className="py-2.5 px-3 text-[#1C1917] dark:text-[#F5EFE6]">{row.eu}</td>
                    <td className="py-2.5 px-3 font-sans text-[#6B655E] dark:text-[#B5AAA0]">
                      {row.referenceNote}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Step 9: Comparison History */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#78563C] dark:text-[#C69B74]" />
            <h2 className="font-serif text-2xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
              Saved Comparison History
            </h2>
          </div>
          <span className="text-xs text-[#6B655E] dark:text-[#A89E94] font-mono tabular-nums">
            {sizeComparisonHistory.length} saved
          </span>
        </div>

        {sizeComparisonHistory.length === 0 ? (
          <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-6 text-xs text-[#6B655E] dark:text-[#B5AAA0]">
            Save any cross-brand comparison above to keep a private, timestamped record of recommended sizes across brands.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sizeComparisonHistory.map((entry) => (
              <div
                key={entry.id}
                className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-5 space-y-3 fitora-card-hover"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                      {entry.selectedCategory} · {entry.genderAgeGroup} · {entry.fitPreference} Fit ({entry.sizingSystem})
                    </p>
                    <p className="text-[11px] text-[#6B655E] dark:text-[#A89E94] mt-0.5">
                      {new Date(entry.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                      {entry.savedLocallyOnly ? ' · Session snapshot' : ' · Synced to PostgreSQL'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLoadHistoryEntry(entry)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#78563C] dark:text-[#C69B74] hover:underline"
                    >
                      <span>Reload</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSizeComparisonHistory(entry.id)}
                      aria-label="Delete comparison history entry"
                      className="text-[#6B655E] dark:text-[#A89E94] hover:text-red-600 dark:hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {entry.selectedBrands.map((b) => {
                    const recInfo = entry.recommendedSizes[b.brandId];
                    return (
                      <div
                        key={b.brandId}
                        className="px-2.5 py-1 rounded bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#332C25] text-[11px]"
                      >
                        <span className="font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                          {b.brandName}:
                        </span>{' '}
                        <span className="font-mono text-[#78563C] dark:text-[#C69B74]">
                          {recInfo?.recommendedSize || 'Not available'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
