import React from 'react';
import {
  ArrowRight,
  Dna,
  History,
  MessageSquare,
  Ruler,
  ShieldAlert,
} from 'lucide-react';
import { useFitora, type AppView } from '../context/FitoraContext.tsx';
import { AnimatedNumber, ProgressBar, RevealOnScroll } from '../components/Motion.tsx';

export function DashboardPage() {
  const {
    user,
    profile,
    navigate,
    completionPct,
    measurements,
    measurementHistory,
    sizeComparisonHistory,
    stylingHistory,
    fitFeedbackHistory,
    fitDnaSummary,
  } = useFitora();
  const activeFitPreference = profile?.fitPreference || 'Regular';

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-20 text-center space-y-5">
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#78563C] dark:text-[#C8A684]">
          Private Workspace
        </p>
        <h1 className="font-serif text-4xl text-[#1C1917] dark:text-[#FAF8F4]">
          Sign in to access your FITORA dashboard
        </h1>
        <p className="text-sm text-[#6B655E] dark:text-[#B8AEA2] max-w-md mx-auto leading-relaxed">
          Your FIT DNA, size comparisons, Fit Memory, and AI conversations are saved privately to
          your account.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('auth', undefined, 'signin')}
            className="fitora-pressable px-5 py-2.5 bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917] text-sm font-medium rounded-lg cursor-pointer"
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => navigate('auth', undefined, 'signup')}
            className="fitora-pressable px-5 py-2.5 border border-[#D8CBB8] dark:border-[#4A4036] text-[#1C1917] dark:text-[#FAF8F4] text-sm font-medium rounded-lg hover:bg-[#F2EDE4] dark:hover:bg-[#241F1A] cursor-pointer"
          >
            Sign Up
          </button>
        </div>
      </div>
    );
  }

  const displayName =
    profile?.displayName?.trim() ||
    (user.user_metadata?.full_name as string | undefined)?.trim() ||
    user.email?.split('@')[0] ||
    'there';

  const latestMeasurement = measurementHistory[0] || null;
  const latestComparison = sizeComparisonHistory[0] || null;
  const latestChat = stylingHistory[0] || null;
  const latestFeedback = fitFeedbackHistory[0] || null;

  const coreFeatures: Array<{
    num: string;
    title: string;
    desc: string;
    view: AppView;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      num: '01',
      title: 'FIT DNA',
      desc: 'Edit your body measurements, cm/in units, and preferred fit.',
      view: 'fit-dna',
      icon: Dna,
    },
    {
      num: '02',
      title: 'Size Intelligence',
      desc: 'Compare your measurements across verified brand size charts.',
      view: 'size-finder',
      icon: Ruler,
    },
    {
      num: '03',
      title: 'Fit Prediction',
      desc: 'Read chart breakdowns, tightness alerts, and missing metrics.',
      view: 'recommendations',
      icon: ShieldAlert,
    },
    {
      num: '04',
      title: 'AI Assistant',
      desc: 'Get short, direct styling and colour advice for any occasion.',
      view: 'stylist',
      icon: MessageSquare,
    },
    {
      num: '05',
      title: 'Fit Memory',
      desc: 'Log, edit, or delete real fit notes that refine future sizing.',
      view: 'wardrobe',
      icon: History,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-12">
      {/* Welcome */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-7 border-b border-[#E6DFD3] dark:border-[#332C25]">
        <div className="space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#78563C] dark:text-[#C8A684]">
            Personal Fit Workspace
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#1C1917] dark:text-[#FAF8F4] leading-[1.06]">
            Welcome back, {displayName}
          </h1>
          <p className="text-sm text-[#6B655E] dark:text-[#B8AEA2] max-w-xl leading-relaxed">
            Your FIT DNA connects every sizing comparison, risk alert, styling answer, and Fit
            Memory note in one private workspace.
          </p>
        </div>
        <p className="text-xs font-mono text-[#6B655E] dark:text-[#A3988C] tabular-nums shrink-0">
          {fitDnaSummary.fitDnaId} · {activeFitPreference} fit · {measurements.unit}
        </p>
      </section>

      {/* FIT DNA Summary & Quick Actions */}
      <RevealOnScroll immediate className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#78563C] dark:text-[#C8A684]">
                FIT DNA Completion
              </p>
              <h2 className="font-serif text-3xl text-[#1C1917] dark:text-[#FAF8F4]">
                {completionPct >= 100 ? (
                  'Profile complete'
                ) : completionPct > 0 ? (
                  <>
                    <AnimatedNumber value={completionPct} suffix="%" /> complete
                  </>
                ) : (
                  'Not started yet'
                )}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('measurements')}
              className="fitora-pressable fitora-arrow-link inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917] rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#EAE2D6] cursor-pointer"
            >
              <span>{completionPct > 0 ? 'Edit Measurements' : 'Add Measurements'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <ProgressBar
            value={completionPct}
            ariaLabel="FIT DNA profile completion"
            trackClassName="h-2 bg-[#F2EDE4] dark:bg-[#2A241E]"
          />

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#F2EDE4] dark:border-[#2A241E] text-xs">
            <div>
              <p className="text-[#6B655E] dark:text-[#A3988C]">Preferred Fit</p>
              <p className="mt-1 font-medium text-sm text-[#1C1917] dark:text-[#FAF8F4]">
                {activeFitPreference}
              </p>
            </div>
            <div>
              <p className="text-[#6B655E] dark:text-[#A3988C]">Active Units</p>
              <p className="mt-1 font-mono text-sm text-[#1C1917] dark:text-[#FAF8F4]">
                {measurements.unit}
              </p>
            </div>
            <div>
              <p className="text-[#6B655E] dark:text-[#A3988C]">Fit Memory</p>
              <p className="mt-1 font-mono text-sm text-[#1C1917] dark:text-[#FAF8F4]">
                <AnimatedNumber value={fitFeedbackHistory.length} /> saved
              </p>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="lg:col-span-5 bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl p-6 sm:p-7 space-y-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#78563C] dark:text-[#C8A684]">
            Quick Actions
          </p>
          <div className="divide-y divide-[#F2EDE4] dark:divide-[#2A241E]">
            {[
              { label: 'Complete My FIT DNA', view: 'measurements' as AppView },
              { label: 'Find My Size Across Brands', view: 'size-finder' as AppView },
              { label: 'Ask AI Fashion Assistant', view: 'stylist' as AppView },
              { label: 'Log Fit Feedback', view: 'wardrobe' as AppView },
            ].map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={() => navigate(action.view)}
                className="fitora-arrow-link w-full flex items-center justify-between py-3 text-sm font-medium text-[#1C1917] dark:text-[#FAF8F4] hover:text-[#78563C] dark:hover:text-[#C8A684] transition-colors cursor-pointer"
              >
                <span>{action.label}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#78563C] dark:text-[#C8A684]" />
              </button>
            ))}
          </div>
        </div>
      </RevealOnScroll>

      {/* Five Feature Navigation */}
      <RevealOnScroll className="space-y-5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-serif text-3xl text-[#1C1917] dark:text-[#FAF8F4]">
            Your Five FITORA Tools
          </h2>
          <span className="text-xs text-[#6B655E] dark:text-[#A3988C]">Select a workspace</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {coreFeatures.map((feat) => {
            const Icon = feat.icon;
            return (
              <button
                key={feat.view}
                type="button"
                onClick={() => navigate(feat.view)}
                className="fitora-card-hover fitora-arrow-link group text-left p-5 bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl cursor-pointer flex flex-col justify-between gap-5"
              >
                <div className="flex items-center justify-between">
                  <Icon className="w-4 h-4 text-[#78563C] dark:text-[#C8A684]" />
                  <span className="font-mono text-[11px] text-[#8C837A] tabular-nums">
                    {feat.num}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <p className="font-medium text-sm text-[#1C1917] dark:text-[#FAF8F4] flex items-center justify-between gap-2">
                    <span>{feat.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-[#78563C] dark:text-[#C8A684]" />
                  </p>
                  <p className="text-xs text-[#6B655E] dark:text-[#A3988C] leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </RevealOnScroll>

      {/* Recent Activity (strictly real saved user data + honest empty states) */}
      <RevealOnScroll className="space-y-5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-serif text-3xl text-[#1C1917] dark:text-[#FAF8F4]">
            Recent Activity
          </h2>
          <span className="text-xs text-[#6B655E] dark:text-[#A3988C]">Your saved records only</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl p-6 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#6B655E] dark:text-[#A3988C]">
                Measurements
              </p>
              <button
                type="button"
                onClick={() => navigate('measurement-history')}
                className="fitora-nav-link text-xs text-[#78563C] dark:text-[#C8A684] cursor-pointer"
              >
                View history
              </button>
            </div>
            {latestMeasurement ? (
              <p className="text-sm text-[#1C1917] dark:text-[#FAF8F4] leading-relaxed">
                Last saved on{' '}
                <span className="font-mono text-xs tabular-nums">
                  {new Date(latestMeasurement.recordedAt).toLocaleDateString()}
                </span>
                {latestMeasurement.chestCm ? ` · Chest ${latestMeasurement.chestCm} cm` : ''}
                {latestMeasurement.waistCm ? ` · Waist ${latestMeasurement.waistCm} cm` : ''}
              </p>
            ) : (
              <p className="text-xs text-[#6B655E] dark:text-[#A3988C] leading-relaxed">
                No measurement snapshots saved yet. Complete your FIT DNA to record your first
                profile.
              </p>
            )}
          </div>

          <div className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl p-6 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#6B655E] dark:text-[#A3988C]">
                Size Comparisons
              </p>
              <button
                type="button"
                onClick={() => navigate('size-finder')}
                className="fitora-nav-link text-xs text-[#78563C] dark:text-[#C8A684] cursor-pointer"
              >
                Compare brands
              </button>
            </div>
            {latestComparison ? (
              <p className="text-sm text-[#1C1917] dark:text-[#FAF8F4] leading-relaxed">
                {latestComparison.selectedCategory} · {latestComparison.selectedBrands.length}{' '}
                brands ·{' '}
                <span className="font-mono text-xs tabular-nums">
                  {new Date(latestComparison.createdAt).toLocaleDateString()}
                </span>
              </p>
            ) : (
              <p className="text-xs text-[#6B655E] dark:text-[#A3988C] leading-relaxed">
                No saved brand comparisons yet. Run Size Intelligence to compare brands side by
                side.
              </p>
            )}
          </div>

          <div className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl p-6 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#6B655E] dark:text-[#A3988C]">
                AI Assistant Conversations
              </p>
              <button
                type="button"
                onClick={() => navigate('stylist')}
                className="fitora-nav-link text-xs text-[#78563C] dark:text-[#C8A684] cursor-pointer"
              >
                Open assistant
              </button>
            </div>
            {latestChat ? (
              <p className="text-sm text-[#1C1917] dark:text-[#FAF8F4] truncate">
                “{latestChat.userPrompt}”
              </p>
            ) : (
              <p className="text-xs text-[#6B655E] dark:text-[#A3988C] leading-relaxed">
                No AI conversations yet. Ask about an occasion, colour match, or outfit idea.
              </p>
            )}
          </div>

          <div className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl p-6 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#6B655E] dark:text-[#A3988C]">
                Fit Feedback
              </p>
              <button
                type="button"
                onClick={() => navigate('wardrobe')}
                className="fitora-nav-link text-xs text-[#78563C] dark:text-[#C8A684] cursor-pointer"
              >
                Manage Fit Memory
              </button>
            </div>
            {latestFeedback ? (
              <p className="text-sm text-[#1C1917] dark:text-[#FAF8F4]">
                {latestFeedback.brandName} ({latestFeedback.wornSize}) —{' '}
                <strong className="font-medium">{latestFeedback.feedbackType}</strong>
              </p>
            ) : (
              <p className="text-xs text-[#6B655E] dark:text-[#A3988C] leading-relaxed">
                No fit feedback logged yet. Add how a real item fit you so FITORA can learn.
              </p>
            )}
          </div>
        </div>
      </RevealOnScroll>
    </div>
  );
}
