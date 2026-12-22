import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  History,
  Info,
  Ruler,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useFitora } from '../context/FitoraContext.tsx';
import { ProgressBar } from '../components/Motion.tsx';
import { extractReadableError } from '../shared/errorUtils.ts';
import { cmToInches, formatMeasurement, inchesToCm } from '../shared/sizingEngine.ts';
import type {
  BodyMeasurementInput,
  FitPreference,
  GenderFocus,
  MeasurementCategory,
  MeasurementUnit,
} from '../shared/types.ts';

type NumericMeasurementKey = keyof Omit<BodyMeasurementInput, 'unit' | 'measurementCategory'>;

interface FieldMeta {
  key: NumericMeasurementKey;
  label: string;
  guide: string;
  placeholderCm: string;
  minCm: number;
  maxCm: number;
  svgTarget:
    | 'bust'
    | 'underbust'
    | 'waist'
    | 'hips'
    | 'shoulder'
    | 'neck'
    | 'sleeve'
    | 'arm'
    | 'inseam'
    | 'thigh'
    | 'footLength'
    | 'footWidth'
    | 'height';
}

const ALL_FIELD_META: Record<NumericMeasurementKey, FieldMeta> = {
  bustCm: {
    key: 'bustCm',
    label: 'Bust',
    guide: 'Wrap a flexible tape horizontally around the fullest part of your bust, keeping parallel to the floor.',
    placeholderCm: '90',
    minCm: 45,
    maxCm: 200,
    svgTarget: 'bust',
  },
  chestCm: {
    key: 'chestCm',
    label: 'Chest',
    guide: 'Wrap the tape horizontally around the fullest part of your chest under the arms, relaxed and breathing normally.',
    placeholderCm: '98',
    minCm: 45,
    maxCm: 200,
    svgTarget: 'bust',
  },
  underbustCm: {
    key: 'underbustCm',
    label: 'Underbust',
    guide: 'Measure snugly straight across your ribcage directly underneath the bust line.',
    placeholderCm: '76',
    minCm: 40,
    maxCm: 170,
    svgTarget: 'underbust',
  },
  waistCm: {
    key: 'waistCm',
    label: 'Waist',
    guide: 'Measure around your natural waistline (just above the navel) without pulling the tape tight.',
    placeholderCm: '76',
    minCm: 35,
    maxCm: 190,
    svgTarget: 'waist',
  },
  hipsCm: {
    key: 'hipsCm',
    label: 'Hips',
    guide: 'Stand with feet together and measure around the fullest part of your hips and seat.',
    placeholderCm: '96',
    minCm: 45,
    maxCm: 210,
    svgTarget: 'hips',
  },
  shoulderCm: {
    key: 'shoulderCm',
    label: 'Shoulder',
    guide: 'Measure across your upper back from the outer edge of one shoulder bone to the other.',
    placeholderCm: '42',
    minCm: 20,
    maxCm: 85,
    svgTarget: 'shoulder',
  },
  neckCm: {
    key: 'neckCm',
    label: 'Neck',
    guide: 'Wrap the tape gently around the base of your neck where a shirt collar naturally rests.',
    placeholderCm: '38',
    minCm: 22,
    maxCm: 65,
    svgTarget: 'neck',
  },
  sleeveLengthCm: {
    key: 'sleeveLengthCm',
    label: 'Sleeve length',
    guide: 'With your arm slightly bent, measure from the outer shoulder bone past the elbow down to the wrist bone.',
    placeholderCm: '61',
    minCm: 30,
    maxCm: 105,
    svgTarget: 'sleeve',
  },
  armCircumferenceCm: {
    key: 'armCircumferenceCm',
    label: 'Arm circumference',
    guide: 'Measure around the fullest part of your relaxed upper bicep.',
    placeholderCm: '31',
    minCm: 15,
    maxCm: 75,
    svgTarget: 'arm',
  },
  inseamCm: {
    key: 'inseamCm',
    label: 'Inseam',
    guide: 'Measure from the top inner-thigh seam straight down to your ankle bone.',
    placeholderCm: '78',
    minCm: 25,
    maxCm: 130,
    svgTarget: 'inseam',
  },
  thighCm: {
    key: 'thighCm',
    label: 'Thigh',
    guide: 'Stand upright and measure horizontally around the fullest part of your upper thigh.',
    placeholderCm: '56',
    minCm: 25,
    maxCm: 110,
    svgTarget: 'thigh',
  },
  footLengthCm: {
    key: 'footLengthCm',
    label: 'Foot length',
    guide: 'Stand barefoot with heel lightly against a wall and measure straight to the tip of your longest toe (cm).',
    placeholderCm: '25.5',
    minCm: 10,
    maxCm: 38,
    svgTarget: 'footLength',
  },
  footWidthCm: {
    key: 'footWidthCm',
    label: 'Foot width',
    guide: 'Measure across the widest part of the ball of your foot while standing evenly.',
    placeholderCm: '9.8',
    minCm: 5,
    maxCm: 16,
    svgTarget: 'footWidth',
  },
  heightCm: {
    key: 'heightCm',
    label: 'Height',
    guide: 'Stand barefoot against a wall and measure straight up to the crown of your head.',
    placeholderCm: '170',
    minCm: 45,
    maxCm: 250,
    svgTarget: 'height',
  },
  weightKg: {
    key: 'weightKg',
    label: 'Weight (kg)',
    guide: 'Optional weight reference used alongside height and torso metrics for garment drape.',
    placeholderCm: '68',
    minCm: 10,
    maxCm: 300,
    svgTarget: 'height',
  },
};

const CATEGORY_FIELDS: Record<MeasurementCategory, NumericMeasurementKey[]> = {
  Womens: [
    'bustCm',
    'underbustCm',
    'waistCm',
    'hipsCm',
    'shoulderCm',
    'neckCm',
    'sleeveLengthCm',
    'armCircumferenceCm',
    'inseamCm',
    'thighCm',
  ],
  Mens: [
    'chestCm',
    'waistCm',
    'hipsCm',
    'shoulderCm',
    'neckCm',
    'sleeveLengthCm',
    'armCircumferenceCm',
    'inseamCm',
    'thighCm',
  ],
  Footwear: ['footLengthCm', 'footWidthCm'],
};

const CATEGORY_OPTIONS: Array<{ id: MeasurementCategory; label: string; subtitle: string }> = [
  { id: 'Womens', label: "Women's", subtitle: 'Bust, underbust, waist, hips & tailored fit' },
  { id: 'Mens', label: "Men's", subtitle: 'Chest, collar neck, waist, shoulder & leg' },
  { id: 'Footwear', label: 'Footwear', subtitle: 'Foot length & forefoot width' },
];

const CORE_METRICS_BY_CATEGORY: Record<MeasurementCategory, NumericMeasurementKey[]> = {
  Womens: ['bustCm', 'waistCm', 'hipsCm'],
  Mens: ['chestCm', 'waistCm', 'hipsCm'],
  Footwear: ['footLengthCm'],
};

function formatDateLabel(iso: string | null): string {
  if (!iso) return 'Not saved yet';
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Recently saved';
  }
}

export function MeasurementsPage() {
  const {
    user,
    emailVerified,
    isNewRegistrationOnboarding,
    completeOnboarding,
    profile,
    measurements,
    measurementUpdatedAt,
    measurementHistory,
    saveBodyMeasurements,
    deleteMeasurementProfile,
    saveProfilePreferences,
    navigate,
  } = useFitora();

  const activeCategoryFields = useMemo(
    () => CATEGORY_FIELDS[measurements.measurementCategory || 'Womens'],
    [measurements.measurementCategory]
  );

  const hasAnySavedMetrics = useMemo(() => {
    const keys: NumericMeasurementKey[] = [
      'bustCm',
      'chestCm',
      'underbustCm',
      'waistCm',
      'hipsCm',
      'shoulderCm',
      'neckCm',
      'sleeveLengthCm',
      'armCircumferenceCm',
      'inseamCm',
      'thighCm',
      'footLengthCm',
      'footWidthCm',
      'heightCm',
    ];
    return keys.some((k) => {
      const v = measurements[k];
      return typeof v === 'number' && v > 0;
    });
  }, [measurements]);

  const [category, setCategory] = useState<MeasurementCategory>(
    measurements.measurementCategory || 'Womens'
  );
  const [unit, setUnit] = useState<MeasurementUnit>(measurements.unit || 'cm');
  const [fitPreference, setFitPreference] = useState<FitPreference>(
    profile?.fitPreference || 'Regular'
  );
  const [genderFocus, setGenderFocus] = useState<GenderFocus>(profile?.genderFocus || 'All');
  const [fullName, setFullName] = useState(profile?.fullName || profile?.displayName || '');
  const [values, setValues] = useState<Record<string, string>>({});
  const [weightKg, setWeightKg] = useState<string>('');
  const [historyNote, setHistoryNote] = useState('');
  const [activeGuide, setActiveGuide] = useState<NumericMeasurementKey>('bustCm');
  const [isEditing, setIsEditing] = useState<boolean>(!hasAnySavedMetrics);
  const [showContextFields, setShowContextFields] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const syncInputsFromProfile = (
    source: BodyMeasurementInput,
    targetUnit: MeasurementUnit
  ) => {
    const next: Record<string, string> = {};
    const keys: NumericMeasurementKey[] = [
      'bustCm',
      'chestCm',
      'underbustCm',
      'waistCm',
      'hipsCm',
      'shoulderCm',
      'neckCm',
      'sleeveLengthCm',
      'armCircumferenceCm',
      'inseamCm',
      'thighCm',
      'footLengthCm',
      'footWidthCm',
      'heightCm',
    ];
    for (const k of keys) {
      const rawCm =
        k === 'bustCm'
          ? source.bustCm ?? source.chestCm
          : k === 'chestCm'
            ? source.chestCm ?? source.bustCm
            : source[k];
      if (typeof rawCm === 'number' && rawCm > 0) {
        next[k] = targetUnit === 'cm' ? String(rawCm) : String(cmToInches(rawCm));
      } else {
        next[k] = '';
      }
    }
    setValues(next);
    setWeightKg(
      typeof source.weightKg === 'number' && source.weightKg > 0 ? String(source.weightKg) : ''
    );
  };

  useEffect(() => {
    const targetUnit = measurements.unit || 'cm';
    const nextCategory = measurements.measurementCategory || 'Womens';
    setCategory(nextCategory);
    setUnit(targetUnit);
    syncInputsFromProfile(measurements, targetUnit);
    setActiveGuide(CATEGORY_FIELDS[nextCategory][0]);
  }, [measurements]);

  useEffect(() => {
    if (!hasAnySavedMetrics) {
      setIsEditing(true);
    }
  }, [hasAnySavedMetrics]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || profile.displayName);
      setFitPreference(profile.fitPreference);
      setGenderFocus(profile.genderFocus);
    }
  }, [profile]);

  const editorFields = useMemo(
    () => CATEGORY_FIELDS[category].map((k) => ALL_FIELD_META[k]),
    [category]
  );

  const overviewFields = useMemo(
    () => activeCategoryFields.map((k) => ALL_FIELD_META[k]),
    [activeCategoryFields]
  );

  const recordedCountInCategory = useMemo(() => {
    return overviewFields.filter((f) => {
      const val =
        f.key === 'bustCm'
          ? measurements.bustCm ?? measurements.chestCm
          : f.key === 'chestCm'
            ? measurements.chestCm ?? measurements.bustCm
            : measurements[f.key];
      return typeof val === 'number' && val > 0;
    }).length;
  }, [overviewFields, measurements]);

  const missingOverviewLabels = useMemo(() => {
    return overviewFields
      .filter((f) => {
        const val =
          f.key === 'bustCm'
            ? measurements.bustCm ?? measurements.chestCm
            : f.key === 'chestCm'
              ? measurements.chestCm ?? measurements.bustCm
              : measurements[f.key];
        return !(typeof val === 'number' && val > 0);
      })
      .map((f) => f.label);
  }, [overviewFields, measurements]);

  if (!user || !emailVerified) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-8 space-y-5 text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
            Protected Workspace
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
            Sign in to save your Body Measurements
          </h1>
          <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0]">
            Your private measurements are encrypted and stored safely in your FITORA profile.
          </p>
          <button
            type="button"
            onClick={() => navigate('auth')}
            className="px-6 py-3 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-sm font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#D5AE88] transition-colors"
          >
            Sign In / Register
          </button>
        </div>
      </div>
    );
  }

  const handleCategorySwitch = (nextCat: MeasurementCategory) => {
    setCategory(nextCat);
    setActiveGuide(CATEGORY_FIELDS[nextCat][0]);
    setErrorMsg(null);
    if (nextCat === 'Mens') setGenderFocus('Men');
    if (nextCat === 'Womens') setGenderFocus('Women');
  };

  const handleUnitSwitch = (nextUnit: MeasurementUnit) => {
    if (nextUnit === unit) return;
    const converted: Record<string, string> = {};
    for (const key of Object.keys(values)) {
      const rawStr = values[key];
      if (!rawStr || !rawStr.trim()) {
        converted[key] = '';
        continue;
      }
      const num = parseFloat(rawStr);
      if (Number.isFinite(num) && num > 0) {
        const cmVal = unit === 'cm' ? num : inchesToCm(num);
        converted[key] =
          nextUnit === 'cm'
            ? String(Math.round(cmVal * 10) / 10)
            : String(cmToInches(cmVal));
      } else {
        converted[key] = '';
      }
    }
    setValues(converted);
    setUnit(nextUnit);
  };

  const parseFieldCm = (key: NumericMeasurementKey): number | null => {
    const raw = (values[key] ?? '').trim();
    if (!raw) return null;
    const num = Number(raw);
    const meta = ALL_FIELD_META[key];
    if (!Number.isFinite(num) || num <= 0) {
      throw new Error(`Please enter a valid positive number for ${meta.label}.`);
    }
    const cm = unit === 'cm' ? num : inchesToCm(num);
    if (cm < meta.minCm || cm > meta.maxCm) {
      const minDisplay = unit === 'cm' ? `${meta.minCm} cm` : `${cmToInches(meta.minCm)} in`;
      const maxDisplay = unit === 'cm' ? `${meta.maxCm} cm` : `${cmToInches(meta.maxCm)} in`;
      throw new Error(`${meta.label} must be between ${minDisplay} and ${maxDisplay}.`);
    }
    return Math.round(cm * 10) / 10;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setSavedNotice(null);
    setErrorMsg(null);

    try {
      const visibleKeys = CATEGORY_FIELDS[category];
      const parsedMap: Partial<Record<NumericMeasurementKey, number | null>> = {};

      // Parse all visible fields in the active category + optional height
      for (const k of [...visibleKeys, 'heightCm' as NumericMeasurementKey]) {
        parsedMap[k] = parseFieldCm(k);
      }

      const hasCategoryInput = visibleKeys.some((k) => {
        const v = parsedMap[k];
        return typeof v === 'number' && v > 0;
      });

      if (!hasCategoryInput) {
        throw new Error(
          `Please enter at least one ${
            CATEGORY_OPTIONS.find((c) => c.id === category)?.label || category
          } measurement before saving.`
        );
      }

      const weightRaw = weightKg.trim();
      let parsedWeight: number | null = null;
      if (weightRaw) {
        const w = Number(weightRaw);
        if (!Number.isFinite(w) || w < 10 || w > 300) {
          throw new Error('Weight must be between 10 and 300 kg.');
        }
        parsedWeight = Math.round(w * 10) / 10;
      }

      // Preserve non-visible category values already stored unless overwritten cleanly
      const bustOrChestCm =
        category === 'Womens'
          ? parsedMap.bustCm ?? null
          : category === 'Mens'
            ? parsedMap.chestCm ?? null
            : measurements.chestCm ?? null;

      const payload: BodyMeasurementInput = {
        unit,
        measurementCategory: category,
        heightCm: parsedMap.heightCm ?? measurements.heightCm ?? null,
        weightKg: parsedWeight,
        chestCm: bustOrChestCm,
        bustCm:
          category === 'Womens'
            ? parsedMap.bustCm ?? null
            : measurements.bustCm ?? bustOrChestCm,
        underbustCm:
          category === 'Womens'
            ? parsedMap.underbustCm ?? null
            : measurements.underbustCm ?? null,
        waistCm:
          category !== 'Footwear' ? parsedMap.waistCm ?? null : measurements.waistCm ?? null,
        hipsCm:
          category !== 'Footwear' ? parsedMap.hipsCm ?? null : measurements.hipsCm ?? null,
        shoulderCm:
          category !== 'Footwear' ? parsedMap.shoulderCm ?? null : measurements.shoulderCm ?? null,
        neckCm:
          category !== 'Footwear' ? parsedMap.neckCm ?? null : measurements.neckCm ?? null,
        sleeveLengthCm:
          category !== 'Footwear'
            ? parsedMap.sleeveLengthCm ?? null
            : measurements.sleeveLengthCm ?? null,
        armCircumferenceCm:
          category !== 'Footwear'
            ? parsedMap.armCircumferenceCm ?? null
            : measurements.armCircumferenceCm ?? null,
        inseamCm:
          category !== 'Footwear' ? parsedMap.inseamCm ?? null : measurements.inseamCm ?? null,
        thighCm:
          category !== 'Footwear' ? parsedMap.thighCm ?? null : measurements.thighCm ?? null,
        footLengthCm:
          category === 'Footwear'
            ? parsedMap.footLengthCm ?? null
            : measurements.footLengthCm ?? null,
        footWidthCm:
          category === 'Footwear'
            ? parsedMap.footWidthCm ?? null
            : measurements.footWidthCm ?? null,
      };

      await saveBodyMeasurements(
        payload,
        historyNote.trim() || `Saved ${CATEGORY_OPTIONS.find((c) => c.id === category)?.label} profile`
      );

      // Update profile preferences only if changed or name provided
      const targetName = (fullName || profile?.displayName || user.email?.split('@')[0] || 'FITORA Member').trim();
      if (
        targetName !== (profile?.fullName || profile?.displayName) ||
        unit !== profile?.preferredUnit ||
        fitPreference !== profile?.fitPreference ||
        genderFocus !== profile?.genderFocus
      ) {
        await saveProfilePreferences({
          displayName: targetName,
          preferredUnit: unit,
          fitPreference,
          genderFocus,
        });
      }

      setHistoryNote('');

      if (isNewRegistrationOnboarding) {
        completeOnboarding();
        navigate('dashboard');
      } else {
        setIsEditing(false);
        setSavedNotice(
          'Your measurement profile was saved to your account and your FIT DNA & brand sizes are updated.'
        );
      }
    } catch (err: unknown) {
      setErrorMsg(
        extractReadableError(
          err,
          'Unable to save your measurements right now. Please check your numbers and try again.'
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setErrorMsg(null);
    setSavedNotice(null);
    const savedCategory = measurements.measurementCategory || 'Womens';
    const savedUnit = measurements.unit || 'cm';
    setCategory(savedCategory);
    setUnit(savedUnit);
    syncInputsFromProfile(measurements, savedUnit);
    if (hasAnySavedMetrics) {
      setIsEditing(false);
    }
  };

  const handleDeleteProfile = async () => {
    if (deleting) return;
    setDeleting(true);
    setErrorMsg(null);
    setSavedNotice(null);
    try {
      await deleteMeasurementProfile();
      setConfirmDelete(false);
      setValues({});
      setWeightKg('');
      setIsEditing(true);
      setSavedNotice('Your measurement profile was deleted.');
    } catch (err: unknown) {
      setErrorMsg(extractReadableError(err, 'Could not delete your measurement profile.'));
    } finally {
      setDeleting(false);
    }
  };

  const activeFieldMeta = ALL_FIELD_META[activeGuide] || ALL_FIELD_META.bustCm;
  const activeSvgTarget = activeFieldMeta.svgTarget;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-8 fitora-fade-in">
      {isNewRegistrationOnboarding && (
        <div className="bg-[#F2EDE4] dark:bg-[#231D17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
              Welcome to FITORA · First-Time Setup
            </p>
            <p className="text-sm text-[#1C1917] dark:text-[#FAF8F4]">
              Choose your category and enter your measurements once to unlock verified brand sizes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              completeOnboarding();
              navigate('dashboard');
            }}
            className="text-xs font-medium text-[#78563C] dark:text-[#C69B74] hover:underline shrink-0"
          >
            Skip to Dashboard →
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E6DFD3] dark:border-[#332C25] pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
            Measurement Intelligence
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
            Body Measurement Profile
          </h1>
          <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0]">
            Enter your measurements once in centimetres or inches. Every brand size recommendation
            stays synchronized automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start">
          <button
            type="button"
            onClick={() => navigate('measurement-history')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6] hover:border-[#78563C] dark:hover:border-[#C69B74]"
          >
            <History className="w-3.5 h-3.5 text-[#78563C] dark:text-[#C69B74]" />
            <span>History ({measurementHistory.length})</span>
          </button>

          {/* Unit Toggle */}
          <div className="flex items-center gap-1 p-1 bg-[#F2EDE4] dark:bg-[#231E1A] rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => handleUnitSwitch('cm')}
              className={`px-3.5 py-1.5 rounded-md transition-colors ${
                unit === 'cm'
                  ? 'bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#FAF8F4] shadow-sm'
                  : 'text-[#6B655E] dark:text-[#A89E94]'
              }`}
            >
              cm
            </button>
            <button
              type="button"
              onClick={() => handleUnitSwitch('in')}
              className={`px-3.5 py-1.5 rounded-md transition-colors ${
                unit === 'in'
                  ? 'bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#FAF8F4] shadow-sm'
                  : 'text-[#6B655E] dark:text-[#A89E94]'
              }`}
            >
              in
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-900 dark:text-red-200 flex items-start gap-2.5 fitora-step-swap"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {savedNotice && (
        <div
          role="status"
          className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-900 dark:text-emerald-200 flex items-center gap-2.5 fitora-check-pop"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* DEDICATED OVERVIEW DASHBOARD (when saved measurements exist and not editing) */}
      {!isEditing && hasAnySavedMetrics ? (
        <div key="overview-mode" className="space-y-6 fitora-step-swap">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-5 space-y-1.5 fitora-card-hover">
              <p className="text-xs text-[#6B655E] dark:text-[#A89E94]">Selected Category</p>
              <p className="font-serif text-xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                {CATEGORY_OPTIONS.find((c) => c.id === (measurements.measurementCategory || 'Womens'))
                  ?.label || "Women's"}
              </p>
              <ProgressBar
                value={
                  overviewFields.length > 0
                    ? Math.round((recordedCountInCategory / overviewFields.length) * 100)
                    : 0
                }
                ariaLabel="Category measurement completion"
                trackClassName="h-1 bg-[#F2EDE4] dark:bg-[#2A241E]"
              />
              <p className="text-[11px] text-[#78563C] dark:text-[#C69B74] tabular-nums">
                {recordedCountInCategory} of {overviewFields.length} metrics saved
              </p>
            </div>

            <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-5 space-y-1">
              <p className="text-xs text-[#6B655E] dark:text-[#A89E94]">Active Display Unit</p>
              <p className="font-mono text-xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                {unit === 'cm' ? 'Centimetres (cm)' : 'Inches (in)'}
              </p>
              <p className="text-[11px] text-[#6B655E] dark:text-[#B5AAA0]">
                Switch anytime above
              </p>
            </div>

            <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-5 space-y-1">
              <p className="text-xs text-[#6B655E] dark:text-[#A89E94]">Preferred Fit</p>
              <p className="font-serif text-xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                {profile?.fitPreference || 'Regular'}
              </p>
              <p className="text-[11px] text-[#6B655E] dark:text-[#B5AAA0]">
                Applied in Smart Size Finder
              </p>
            </div>

            <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-5 space-y-1">
              <p className="text-xs text-[#6B655E] dark:text-[#A89E94]">Last Updated</p>
              <p className="font-mono text-lg font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                {formatDateLabel(measurementUpdatedAt)}
              </p>
              <p className="text-[11px] text-[#6B655E] dark:text-[#B5AAA0]">
                Synced with FIT DNA
              </p>
            </div>
          </div>

          {/* Saved Measurements Grid */}
          <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6DFD3] dark:border-[#332C25] pb-5">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                  Saved{' '}
                  {CATEGORY_OPTIONS.find(
                    (c) => c.id === (measurements.measurementCategory || 'Womens')
                  )?.label || "Women's"}{' '}
                  Measurements
                </h2>
                <p className="text-xs text-[#6B655E] dark:text-[#B5AAA0] mt-1">
                  All values are stored safely and used directly across brand size charts.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setSavedNotice(null);
                    setIsEditing(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-xs font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#D5AE88] transition-colors fitora-pressable"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Measurements</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('size-finder')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F2EDE4] dark:bg-[#2B241E] text-[#1C1917] dark:text-[#FAF8F4] text-xs font-medium rounded-lg hover:bg-[#E6DFD3] dark:hover:bg-[#3A322A] transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#78563C] dark:text-[#C69B74]" />
                  <span>Smart Size Finder →</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {overviewFields.map((field) => {
                const rawCm =
                  field.key === 'bustCm'
                    ? measurements.bustCm ?? measurements.chestCm
                    : field.key === 'chestCm'
                      ? measurements.chestCm ?? measurements.bustCm
                      : measurements[field.key];
                const isPresent = typeof rawCm === 'number' && rawCm > 0;
                const isCore =
                  CORE_METRICS_BY_CATEGORY[measurements.measurementCategory || 'Womens'].includes(
                    field.key
                  );

                return (
                  <div
                    key={field.key}
                    className={`rounded-xl p-4 border ${
                      isPresent
                        ? 'bg-[#FAF8F4] dark:bg-[#141210] border-[#E6DFD3] dark:border-[#332C25]'
                        : isCore
                          ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/60'
                          : 'bg-[#FAF8F4]/50 dark:bg-[#141210]/50 border-dashed border-[#E6DFD3] dark:border-[#332C25]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#6B655E] dark:text-[#B5AAA0]">
                        {field.label}
                      </span>
                      {!isPresent && (
                        <span className="text-[10px] font-medium text-amber-800 dark:text-amber-300">
                          {isCore ? 'Needed' : 'Missing'}
                        </span>
                      )}
                    </div>
                    <p
                      className={`mt-1.5 font-mono text-lg font-semibold tabular-nums ${
                        isPresent
                          ? 'text-[#1C1917] dark:text-[#FAF8F4]'
                          : 'text-[#6B655E]/70 dark:text-[#A89E94]/70'
                      }`}
                    >
                      {isPresent ? formatMeasurement(rawCm, unit) : 'Not added'}
                    </p>
                  </div>
                );
              })}
            </div>

            {(measurements.heightCm || measurements.weightKg) && (
              <div className="flex flex-wrap items-center gap-6 pt-3 border-t border-[#E6DFD3] dark:border-[#332C25] text-xs text-[#6B655E] dark:text-[#B5AAA0]">
                {measurements.heightCm && (
                  <span>
                    Height:{' '}
                    <strong className="font-mono text-[#1C1917] dark:text-[#FAF8F4]">
                      {formatMeasurement(measurements.heightCm, unit)}
                    </strong>
                  </span>
                )}
                {measurements.weightKg && (
                  <span>
                    Weight:{' '}
                    <strong className="font-mono text-[#1C1917] dark:text-[#FAF8F4]">
                      {measurements.weightKg} kg
                    </strong>
                  </span>
                )}
              </div>
            )}

            {missingOverviewLabels.length > 0 && (
              <div className="rounded-xl bg-[#F2EDE4]/70 dark:bg-[#231D17] border border-[#E6DFD3] dark:border-[#3A322A] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#6B655E] dark:text-[#B5AAA0]">
                  <span className="font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                    Missing measurements:{' '}
                  </span>
                  {missingOverviewLabels.join(', ')}
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="text-xs font-medium text-[#78563C] dark:text-[#C69B74] hover:underline shrink-0"
                >
                  Add missing values →
                </button>
              </div>
            )}

            {/* Delete Profile Section */}
            <div className="pt-4 border-t border-[#E6DFD3] dark:border-[#332C25] flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => navigate('fit-dna')}
                className="text-xs font-medium text-[#78563C] dark:text-[#C69B74] hover:underline"
              >
                View FIT DNA Summary →
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400 hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Measurement Profile</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg px-3.5 py-2">
                  <span className="text-xs text-red-900 dark:text-red-200">
                    Delete all saved measurements from your profile?
                  </span>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDeleteProfile}
                    className="px-3 py-1 bg-red-700 text-white text-xs font-medium rounded-md hover:bg-red-800 disabled:opacity-60"
                  >
                    {deleting ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-1 text-xs text-[#6B655E] dark:text-[#B5AAA0] hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* EDIT / CREATE MODE */
        <div key="edit-mode" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start fitora-step-swap">
          <form
            onSubmit={handleSave}
            className="lg:col-span-8 bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 sm:p-8 space-y-7"
          >
            {/* Category Selector */}
            <div className="space-y-3 border-b border-[#E6DFD3] dark:border-[#332C25] pb-6">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#78563C] dark:text-[#C69B74]">
                  1. Select Measurement Category
                </span>
                {hasAnySavedMetrics && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="text-xs font-medium text-[#6B655E] dark:text-[#B5AAA0] hover:underline"
                  >
                    Back to Overview
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {CATEGORY_OPTIONS.map((opt) => {
                  const selected = category === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleCategorySwitch(opt.id)}
                      className={`text-left p-4 rounded-xl border transition-colors fitora-pressable ${
                        selected
                          ? 'bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] border-[#1C1917] dark:border-[#C69B74]'
                          : 'bg-[#FAF8F4] dark:bg-[#141210] text-[#1C1917] dark:text-[#FAF8F4] border-[#E6DFD3] dark:border-[#3A322A] hover:border-[#78563C]'
                      }`}
                    >
                      <p className="text-sm font-semibold">{opt.label}</p>
                      <p
                        className={`text-[11px] mt-1 ${
                          selected
                            ? 'text-[#FAF8F4]/80 dark:text-[#141210]/80'
                            : 'text-[#6B655E] dark:text-[#A89E94]'
                        }`}
                      >
                        {opt.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category-Specific Measurement Inputs */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#78563C] dark:text-[#C69B74]">
                  2. Enter {CATEGORY_OPTIONS.find((c) => c.id === category)?.label} Measurements (
                  {unit})
                </span>
                <span className="text-xs text-[#6B655E] dark:text-[#B5AAA0]">
                  Leave unknown fields blank — FITORA adapts cleanly.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {editorFields.map((field) => {
                  const placeholder =
                    unit === 'cm'
                      ? field.placeholderCm
                      : String(cmToInches(Number(field.placeholderCm)));
                  const isCore = CORE_METRICS_BY_CATEGORY[category].includes(field.key);
                  const rangeLabel =
                    unit === 'cm'
                      ? `${field.minCm}–${field.maxCm} cm`
                      : `${cmToInches(field.minCm)}–${cmToInches(field.maxCm)} in`;

                  return (
                    <div key={field.key} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`field-${field.key}`}
                          className="text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6] flex items-center gap-2"
                        >
                          <span>
                            {field.label} ({unit})
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[10px] rounded font-medium ${
                              isCore
                                ? 'bg-[#78563C]/12 dark:bg-[#C69B74]/15 text-[#78563C] dark:text-[#C69B74]'
                                : 'bg-[#F2EDE4] dark:bg-[#2B241E] text-[#6B655E] dark:text-[#A89E94]'
                            }`}
                          >
                            {isCore ? 'Recommended' : 'Optional'}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setActiveGuide(field.key)}
                          className="text-[11px] text-[#78563C] dark:text-[#C69B74] hover:underline shrink-0"
                        >
                          Guide
                        </button>
                      </div>
                      <input
                        id={`field-${field.key}`}
                        type="number"
                        step="0.1"
                        min="0"
                        value={values[field.key] ?? ''}
                        onFocus={() => setActiveGuide(field.key)}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        placeholder={`e.g. ${placeholder}`}
                        className="w-full px-3.5 py-2.5 font-mono text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4] focus:outline-none focus:border-[#78563C] tabular-nums"
                      />
                      <p className="text-[11px] text-[#6B655E] dark:text-[#9A8F85]">
                        Valid range: {rangeLabel}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Fit Style & Optional Context */}
            <div className="space-y-5 border-t border-[#E6DFD3] dark:border-[#332C25] pt-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6]">
                    Preferred Fit Style
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-[#F2EDE4] dark:bg-[#231E1A] rounded-lg text-xs font-medium">
                    {(['Slim', 'Regular', 'Relaxed', 'Oversized'] as FitPreference[]).map((fit) => (
                      <button
                        key={fit}
                        type="button"
                        onClick={() => setFitPreference(fit)}
                        className={`py-1.5 px-2 rounded-md transition-colors whitespace-nowrap ${
                          fitPreference === fit
                            ? 'bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#FAF8F4] shadow-sm'
                            : 'text-[#6B655E] dark:text-[#A89E94]'
                        }`}
                      >
                        {fit}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="m-note"
                    className="block text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6]"
                  >
                    Snapshot Note (Optional)
                  </label>
                  <input
                    id="m-note"
                    type="text"
                    value={historyNote}
                    onChange={(e) => setHistoryNote(e.target.value)}
                    placeholder="e.g. Updated waist and hips"
                    className="w-full px-3.5 py-2 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4] focus:outline-none focus:border-[#78563C]"
                  />
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowContextFields((prev) => !prev)}
                  className="text-xs font-medium text-[#78563C] dark:text-[#C69B74] hover:underline"
                >
                  {showContextFields
                    ? 'Hide Height, Weight & Name'
                    : '+ Optional Height, Weight & Profile Name'}
                </button>

                {showContextFields && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 p-4 rounded-xl bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#332C25]">
                    <div className="space-y-1">
                      <label
                        htmlFor="pref-name"
                        className="block text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6]"
                      >
                        Display Name
                      </label>
                      <input
                        id="pref-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="field-heightCm"
                        className="block text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6]"
                      >
                        Height ({unit})
                      </label>
                      <input
                        id="field-heightCm"
                        type="number"
                        step="0.1"
                        min="0"
                        value={values.heightCm ?? ''}
                        onFocus={() => setActiveGuide('heightCm')}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, heightCm: e.target.value }))
                        }
                        placeholder={unit === 'cm' ? 'e.g. 170' : 'e.g. 66.9'}
                        className="w-full px-3 py-2 font-mono text-sm bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="weightKg"
                        className="block text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6]"
                      >
                        Weight (kg)
                      </label>
                      <input
                        id="weightKg"
                        type="number"
                        step="0.1"
                        min="0"
                        value={weightKg}
                        onChange={(e) => setWeightKg(e.target.value)}
                        placeholder="e.g. 68"
                        className="w-full px-3 py-2 font-mono text-sm bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E6DFD3] dark:border-[#332C25]">
              <div className="flex flex-wrap items-center gap-3">
                {hasAnySavedMetrics && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleCancelEdit}
                    className="px-4 py-2.5 bg-[#F2EDE4] dark:bg-[#2B241E] text-[#1C1917] dark:text-[#FAF8F4] text-xs font-medium rounded-lg hover:bg-[#E6DFD3] dark:hover:bg-[#3A322A]"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('size-finder')}
                  className="text-xs font-medium text-[#78563C] dark:text-[#C69B74] hover:underline"
                >
                  Open Smart Size Finder →
                </button>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-sm font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#D5AE88] transition-colors disabled:opacity-60 fitora-pressable"
              >
                {saving
                  ? 'Saving...'
                  : hasAnySavedMetrics
                    ? 'Save Changes'
                    : isNewRegistrationOnboarding
                      ? 'Save & Continue to Dashboard'
                      : 'Save Measurements'}
              </button>
            </div>
          </form>

          {/* Tailor Measurement Guide Sidebar */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-[#F2EDE4] dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#78563C] dark:text-[#C69B74]">
                <Ruler className="w-4 h-4" />
                <span className="text-xs font-medium uppercase tracking-widest">
                  How to Measure
                </span>
              </div>
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
                {activeFieldMeta.label}
              </h2>

              <div className="bg-white dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl p-4 flex items-center justify-center">
                <svg
                  viewBox="0 0 180 240"
                  className="w-40 h-52"
                  role="img"
                  aria-label={`Measurement guide highlighting ${activeFieldMeta.label}`}
                >
                  <circle cx="90" cy="28" r="14" fill="none" stroke="#6B655E" strokeWidth="1.5" />
                  <path
                    d="M62 52 L118 52 L134 102 L120 106 L112 72 L110 132 L118 220 L98 220 L90 148 L82 220 L62 220 L70 132 L68 72 L60 106 L46 102 Z"
                    fill="#FAF8F4"
                    stroke="#6B655E"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <line
                    x1="28"
                    y1="14"
                    x2="28"
                    y2="220"
                    stroke={activeSvgTarget === 'height' ? '#78563C' : '#E6DFD3'}
                    strokeWidth={activeSvgTarget === 'height' ? '2.5' : '1.2'}
                    strokeDasharray="3 3"
                  />
                  <line
                    x1="80"
                    y1="46"
                    x2="100"
                    y2="46"
                    stroke={activeSvgTarget === 'neck' ? '#78563C' : 'transparent'}
                    strokeWidth="3.5"
                  />
                  <line
                    x1="60"
                    y1="52"
                    x2="120"
                    y2="52"
                    stroke={activeSvgTarget === 'shoulder' ? '#78563C' : 'transparent'}
                    strokeWidth="3.5"
                  />
                  <line
                    x1="66"
                    y1="74"
                    x2="114"
                    y2="74"
                    stroke={activeSvgTarget === 'bust' ? '#78563C' : '#E6DFD3'}
                    strokeWidth={activeSvgTarget === 'bust' ? '3.5' : '1.2'}
                  />
                  <line
                    x1="67"
                    y1="85"
                    x2="113"
                    y2="85"
                    stroke={activeSvgTarget === 'underbust' ? '#78563C' : 'transparent'}
                    strokeWidth="3.5"
                  />
                  <line
                    x1="69"
                    y1="102"
                    x2="111"
                    y2="102"
                    stroke={activeSvgTarget === 'waist' ? '#78563C' : '#E6DFD3'}
                    strokeWidth={activeSvgTarget === 'waist' ? '3.5' : '1.2'}
                  />
                  <line
                    x1="67"
                    y1="128"
                    x2="113"
                    y2="128"
                    stroke={activeSvgTarget === 'hips' ? '#78563C' : '#E6DFD3'}
                    strokeWidth={activeSvgTarget === 'hips' ? '3.5' : '1.2'}
                  />
                  <line
                    x1="93"
                    y1="148"
                    x2="101"
                    y2="220"
                    stroke={activeSvgTarget === 'inseam' ? '#78563C' : '#E6DFD3'}
                    strokeWidth={activeSvgTarget === 'inseam' ? '3.5' : '1.2'}
                  />
                  <line
                    x1="93"
                    y1="158"
                    x2="113"
                    y2="158"
                    stroke={activeSvgTarget === 'thigh' ? '#78563C' : 'transparent'}
                    strokeWidth="3.5"
                  />
                  <line
                    x1="118"
                    y1="52"
                    x2="134"
                    y2="102"
                    stroke={activeSvgTarget === 'sleeve' ? '#78563C' : 'transparent'}
                    strokeWidth="3.5"
                  />
                  <line
                    x1="120"
                    y1="78"
                    x2="134"
                    y2="78"
                    stroke={activeSvgTarget === 'arm' ? '#78563C' : 'transparent'}
                    strokeWidth="3.5"
                  />
                  <line
                    x1="60"
                    y1="227"
                    x2="120"
                    y2="227"
                    stroke={
                      activeSvgTarget === 'footLength' || activeSvgTarget === 'footWidth'
                        ? '#78563C'
                        : '#E6DFD3'
                    }
                    strokeWidth={
                      activeSvgTarget === 'footLength' || activeSvgTarget === 'footWidth'
                        ? '3.5'
                        : '1.2'
                    }
                  />
                </svg>
              </div>

              <p className="text-sm text-[#1C1917] dark:text-[#F5EFE6] leading-relaxed">
                {activeFieldMeta.guide}
              </p>
            </div>

            <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-5 space-y-2 text-xs text-[#6B655E] dark:text-[#B5AAA0]">
              <div className="flex items-center gap-2 font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                <Info className="w-4 h-4 text-[#78563C] dark:text-[#C69B74]" />
                <span>Private Account Storage</span>
              </div>
              <p className="leading-relaxed">
                Your body measurements are scoped strictly to your signed-in account and never
                shared publicly.
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
