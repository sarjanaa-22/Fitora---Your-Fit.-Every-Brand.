import React, { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Calendar, History, Plus, Ruler, Trash2 } from 'lucide-react';
import { useFitora } from '../context/FitoraContext.tsx';
import { extractReadableError } from '../shared/errorUtils.ts';
import { cmToInches, formatMeasurement, inchesToCm } from '../shared/sizingEngine.ts';
import type { BodyMeasurementInput, MeasurementHistoryEntry, MeasurementUnit } from '../shared/types.ts';

function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recorded';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function renderDelta(
  current: number | null,
  previous: number | null,
  unit: MeasurementUnit,
  isWeight = false
) {
  if (current === null || previous === null) return null;
  const diffRaw = isWeight
    ? Math.round((current - previous) * 10) / 10
    : unit === 'cm'
    ? Math.round((current - previous) * 10) / 10
    : Math.round((cmToInches(current) - cmToInches(previous)) * 10) / 10;

  if (Math.abs(diffRaw) < 0.1) return null;
  const suffix = isWeight ? 'kg' : unit;
  const positive = diffRaw > 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[11px] font-mono tabular-nums ${
        positive
          ? 'text-amber-700 dark:text-amber-400'
          : 'text-emerald-700 dark:text-emerald-400'
      }`}
    >
      {positive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
      {positive ? `+${diffRaw}` : diffRaw} {suffix}
    </span>
  );
}

export function MeasurementHistoryPage() {
  const {
    user,
    emailVerified,
    measurements,
    measurementHistory,
    saveBodyMeasurements,
    deleteMeasurementHistoryEntry,
    navigate,
  } = useFitora();

  const [displayUnit, setDisplayUnit] = useState<MeasurementUnit>(measurements.unit || 'cm');
  const [showAddForm, setShowAddForm] = useState(false);
  const [note, setNote] = useState('');
  const [heightStr, setHeightStr] = useState('');
  const [weightStr, setWeightStr] = useState('');
  const [chestStr, setChestStr] = useState('');
  const [waistStr, setWaistStr] = useState('');
  const [hipsStr, setHipsStr] = useState('');
  const [shoulderStr, setShoulderStr] = useState('');
  const [inseamStr, setInseamStr] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const openSnapshotComposer = () => {
    const toDisplay = (cm: number | null) => {
      if (cm === null || cm <= 0) return '';
      return displayUnit === 'cm' ? String(cm) : String(cmToInches(cm));
    };
    setHeightStr(toDisplay(measurements.heightCm));
    setWeightStr(measurements.weightKg ? String(measurements.weightKg) : '');
    setChestStr(toDisplay(measurements.chestCm));
    setWaistStr(toDisplay(measurements.waistCm));
    setHipsStr(toDisplay(measurements.hipsCm));
    setShoulderStr(toDisplay(measurements.shoulderCm));
    setInseamStr(toDisplay(measurements.inseamCm));
    setNote('');
    setFeedback(null);
    setShowAddForm(true);
  };

  const sortedHistory = useMemo(() => {
    return [...measurementHistory].sort(
      (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
    );
  }, [measurementHistory]);

  if (!user || !emailVerified) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-8 space-y-5 text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
            Protected Workspace
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
            Sign in to view Measurement History
          </h1>
          <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0]">
            Track how your measurements evolve over time and keep sizing calibrated across every brand.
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

  const handleSaveSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const toCm = (raw: string, minCm: number, maxCm: number, label: string): number | null => {
        if (!raw.trim()) return null;
        const n = Number(raw);
        if (!Number.isFinite(n) || n <= 0) {
          throw new Error(`Enter a valid positive number for ${label}.`);
        }
        const cm = displayUnit === 'cm' ? n : inchesToCm(n);
        if (cm < minCm || cm > maxCm) {
          throw new Error(`${label} must fall between ${minCm} and ${maxCm} cm.`);
        }
        return Math.round(cm * 10) / 10;
      };

      const weightNum = weightStr.trim() ? Number(weightStr) : null;
      if (weightNum !== null && (!Number.isFinite(weightNum) || weightNum < 10 || weightNum > 300)) {
        throw new Error('Weight must fall between 10 and 300 kg.');
      }

      const parsedChest = toCm(chestStr, 35, 200, 'Chest / Bust');
      const payload: BodyMeasurementInput = {
        unit: displayUnit,
        measurementCategory: measurements.measurementCategory || 'Womens',
        heightCm: toCm(heightStr, 40, 260, 'Height'),
        weightKg: weightNum ? Math.round(weightNum * 10) / 10 : null,
        chestCm: parsedChest,
        bustCm:
          measurements.measurementCategory === 'Mens'
            ? measurements.bustCm ?? parsedChest
            : parsedChest,
        underbustCm: measurements.underbustCm ?? null,
        waistCm: toCm(waistStr, 30, 200, 'Waist'),
        hipsCm: toCm(hipsStr, 35, 220, 'Hips'),
        shoulderCm: toCm(shoulderStr, 20, 90, 'Shoulder Width'),
        neckCm: measurements.neckCm ?? null,
        sleeveLengthCm: measurements.sleeveLengthCm ?? null,
        armCircumferenceCm: measurements.armCircumferenceCm ?? null,
        inseamCm: toCm(inseamStr, 25, 130, 'Inseam'),
        thighCm: measurements.thighCm ?? null,
        footLengthCm: measurements.footLengthCm ?? null,
        footWidthCm: measurements.footWidthCm ?? null,
      };

      await saveBodyMeasurements(payload, note || 'Manual history check-in');
      setShowAddForm(false);
      setFeedback({ type: 'success', message: 'New measurement snapshot recorded to your timeline.' });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: extractReadableError(err, 'Unable to save measurement snapshot.'),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-8 fitora-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E6DFD3] dark:border-[#332C25] pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
            Measurement Timeline
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
            Measurement History
          </h1>
          <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0] max-w-2xl">
            Every update saved in your profile is timestamped here so you can compare changes over time
            without losing your sizing baseline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start">
          <div className="flex items-center gap-1 p-1 bg-[#F2EDE4] dark:bg-[#231E1A] rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => setDisplayUnit('cm')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                displayUnit === 'cm'
                  ? 'bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#FAF8F4] shadow-sm'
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
                  ? 'bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#FAF8F4] shadow-sm'
                  : 'text-[#6B655E] dark:text-[#A89E94]'
              }`}
            >
              in
            </button>
          </div>

          <button
            type="button"
            onClick={openSnapshotComposer}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-xs font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#D5AE88] transition-colors fitora-pressable"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Check-In</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('measurements')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6] rounded-lg hover:border-[#78563C] dark:hover:border-[#C69B74] transition-colors"
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>Open Full Studio</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 fitora-check-pop'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200 fitora-step-swap'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleSaveSnapshot}
          className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 space-y-5 fitora-step-swap"
        >
          <div className="flex items-center justify-between border-b border-[#E6DFD3] dark:border-[#332C25] pb-3">
            <h2 className="text-base font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
              New Measurement Check-In ({displayUnit})
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-[#6B655E] dark:text-[#A89E94] hover:text-[#1C1917] dark:hover:text-[#FAF8F4]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { id: 'mh-height', label: `Height (${displayUnit})`, val: heightStr, set: setHeightStr },
              { id: 'mh-weight', label: 'Weight (kg)', val: weightStr, set: setWeightStr },
              { id: 'mh-chest', label: `Chest (${displayUnit})`, val: chestStr, set: setChestStr },
              { id: 'mh-waist', label: `Waist (${displayUnit})`, val: waistStr, set: setWaistStr },
              { id: 'mh-hips', label: `Hips (${displayUnit})`, val: hipsStr, set: setHipsStr },
              { id: 'mh-shoulder', label: `Shoulder (${displayUnit})`, val: shoulderStr, set: setShoulderStr },
              { id: 'mh-inseam', label: `Inseam (${displayUnit})`, val: inseamStr, set: setInseamStr },
            ].map((field) => (
              <div key={field.id} className="space-y-1">
                <label htmlFor={field.id} className="block text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6]">
                  {field.label}
                </label>
                <input
                  id={field.id}
                  type="number"
                  step="0.1"
                  value={field.val}
                  onChange={(e) => field.set(e.target.value)}
                  className="w-full px-3 py-2 font-mono text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg tabular-nums text-[#1C1917] dark:text-[#FAF8F4]"
                />
              </div>
            ))}
            <div className="space-y-1">
              <label htmlFor="mh-note" className="block text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6]">
                Check-In Note
              </label>
              <input
                id="mh-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Winter tailoring check"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-xs font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#D5AE88] disabled:opacity-60"
            >
              {saving ? 'Saving Check-In...' : 'Save Snapshot & Update Profile'}
            </button>
          </div>
        </form>
      )}

      {sortedHistory.length === 0 ? (
        <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-10 text-center space-y-4">
          <History className="w-8 h-8 mx-auto text-[#78563C] dark:text-[#C69B74] opacity-80" strokeWidth={1.5} />
          <div className="space-y-1.5">
            <h2 className="font-serif text-2xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
              No saved history snapshots yet
            </h2>
            <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0] max-w-md mx-auto">
              Save your body measurements once or record a check-in above to start tracking measurement deltas across dates.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('measurements')}
            className="px-5 py-2.5 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-xs font-medium rounded-lg"
          >
            Go to Measurements
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedHistory.map((entry: MeasurementHistoryEntry, index: number) => {
            const prevEntry = sortedHistory[index + 1] ?? null;
            return (
              <article
                key={entry.id}
                className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-5 sm:p-6 space-y-4 fitora-card-hover"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F2EDE4] dark:border-[#2D2620] pb-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-[#78563C] dark:text-[#C69B74] font-medium">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{formatTimestamp(entry.recordedAt)}</span>
                      {index === 0 && (
                        <>
                          <span aria-hidden="true" className="text-[#C8BFB2] dark:text-[#4A4036]">·</span>
                          <span className="text-[11px] uppercase tracking-wider font-semibold text-[#78563C] dark:text-[#C69B74]">
                            Latest
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                      {entry.note || 'Saved measurement profile'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      setFeedback(null);
                      try {
                        await deleteMeasurementHistoryEntry(entry.id);
                        setFeedback({
                          type: 'success',
                          message: 'Measurement history snapshot removed.',
                        });
                      } catch (err: unknown) {
                        setFeedback({
                          type: 'error',
                          message: extractReadableError(
                            err,
                            'Unable to delete this measurement snapshot right now.'
                          ),
                        });
                      }
                    }}
                    aria-label="Delete history entry"
                    className="inline-flex items-center gap-1 text-xs text-[#6B655E] dark:text-[#A89E94] hover:text-red-700 dark:hover:text-red-400 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
                  <div>
                    <p className="text-[11px] text-[#6B655E] dark:text-[#A89E94]">Height</p>
                    <p className="font-mono text-sm font-semibold text-[#1C1917] dark:text-[#FAF8F4] tabular-nums">
                      {formatMeasurement(entry.heightCm, displayUnit)}
                    </p>
                    {prevEntry && renderDelta(entry.heightCm, prevEntry.heightCm, displayUnit)}
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6B655E] dark:text-[#A89E94]">Weight</p>
                    <p className="font-mono text-sm font-semibold text-[#1C1917] dark:text-[#FAF8F4] tabular-nums">
                      {entry.weightKg ? `${entry.weightKg} kg` : '—'}
                    </p>
                    {prevEntry && renderDelta(entry.weightKg, prevEntry.weightKg, displayUnit, true)}
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6B655E] dark:text-[#A89E94]">Chest</p>
                    <p className="font-mono text-sm font-semibold text-[#1C1917] dark:text-[#FAF8F4] tabular-nums">
                      {formatMeasurement(entry.chestCm, displayUnit)}
                    </p>
                    {prevEntry && renderDelta(entry.chestCm, prevEntry.chestCm, displayUnit)}
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6B655E] dark:text-[#A89E94]">Waist</p>
                    <p className="font-mono text-sm font-semibold text-[#1C1917] dark:text-[#FAF8F4] tabular-nums">
                      {formatMeasurement(entry.waistCm, displayUnit)}
                    </p>
                    {prevEntry && renderDelta(entry.waistCm, prevEntry.waistCm, displayUnit)}
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6B655E] dark:text-[#A89E94]">Hips</p>
                    <p className="font-mono text-sm font-semibold text-[#1C1917] dark:text-[#FAF8F4] tabular-nums">
                      {formatMeasurement(entry.hipsCm, displayUnit)}
                    </p>
                    {prevEntry && renderDelta(entry.hipsCm, prevEntry.hipsCm, displayUnit)}
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6B655E] dark:text-[#A89E94]">Shoulder</p>
                    <p className="font-mono text-sm font-semibold text-[#1C1917] dark:text-[#FAF8F4] tabular-nums">
                      {formatMeasurement(entry.shoulderCm, displayUnit)}
                    </p>
                    {prevEntry && renderDelta(entry.shoulderCm, prevEntry.shoulderCm, displayUnit)}
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6B655E] dark:text-[#A89E94]">Inseam</p>
                    <p className="font-mono text-sm font-semibold text-[#1C1917] dark:text-[#FAF8F4] tabular-nums">
                      {formatMeasurement(entry.inseamCm, displayUnit)}
                    </p>
                    {prevEntry && renderDelta(entry.inseamCm, prevEntry.inseamCm, displayUnit)}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
