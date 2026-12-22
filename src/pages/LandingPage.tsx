import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Dna,
  History,
  MessageSquare,
  Ruler,
  ShieldAlert,
} from 'lucide-react';
import { useFitora } from '../context/FitoraContext.tsx';
import { ResilientImage } from '../components/ResilientImage.tsx';
import { AccordionPanel, RevealOnScroll } from '../components/Motion.tsx';
import { IMG_PATHS } from '../shared/catalogData.ts';
import editorialDrapeImg from '../assets/images/fitora_editorial_drape_1797956320625.jpg';

const DEMO_STEPS = [
  {
    step: 1,
    title: 'Save Your FIT DNA',
    short: 'Enter measurements once',
    icon: Dna,
    heading: 'One private profile saved in centimetres or inches',
    description:
      'Enter chest, waist, hips, shoulder, height, and foot length once, along with how you prefer clothes to drape across your frame.',
    sampleLabel: 'Illustrative demo profile',
    sampleRows: [
      { label: 'Chest', value: '98 cm (38.6 in)' },
      { label: 'Waist', value: '82 cm (32.3 in)' },
      { label: 'Shoulder', value: '45 cm (17.7 in)' },
      { label: 'Preferred Fit', value: 'Regular' },
    ],
  },
  {
    step: 2,
    title: 'Compare Brand Sizes',
    short: 'Across verified charts',
    icon: Ruler,
    heading: 'One body, different letter sizes across brands',
    description:
      'FITORA checks your measurements against real brand size charts across IN, UK, US, and EU formats—and honestly flags charts that are unavailable.',
    sampleLabel: 'Illustrative demo comparison',
    sampleRows: [
      { label: 'Standard Oxford Brand A', value: 'M (Regular)' },
      { label: 'Slim Tailored Brand B', value: 'L (Closer chest cut)' },
      { label: 'Relaxed Casual Brand C', value: 'M (Roomier torso)' },
    ],
  },
  {
    step: 3,
    title: 'Read Fit Risk Alerts',
    short: 'No blind guesses',
    icon: ShieldAlert,
    heading: 'See why a size works—and where it might pull',
    description:
      'Every prediction lists matching metrics, tightness or looseness warnings, missing measurements, and a thoughtful alternative size.',
    sampleLabel: 'Illustrative demo alert',
    sampleRows: [
      { label: 'Chest Match', value: 'Within range (96–101 cm)' },
      { label: 'Risk Alert', value: 'Upper edge of M if shoulders are broad' },
      { label: 'Alternative', value: 'L for extra room' },
    ],
  },
  {
    step: 4,
    title: 'Ask the AI Assistant',
    short: 'Short, direct advice',
    icon: MessageSquare,
    heading: 'Outfit ideas grounded in your actual FIT DNA',
    description:
      'Ask about college, office, interviews, weddings, colour pairing, budget essentials, or Korean-inspired looks—with follow-up memory and no filler.',
    sampleLabel: 'Illustrative demo reply',
    sampleRows: [
      { label: 'Question', value: '“What goes with navy trousers for office?”' },
      { label: 'Reply', value: '“Crisp white or ivory shirt, espresso loafers, matching belt.”' },
    ],
  },
  {
    step: 5,
    title: 'Log Fit Memory',
    short: 'Learns from experience',
    icon: History,
    heading: 'Real feedback sharpens future recommendations',
    description:
      'Record Too Tight, Too Loose, Perfect Fit, Too Long, or Too Short for any brand you wear. Future matches adjust automatically without altering your measurements.',
    sampleLabel: 'Illustrative demo adjustment',
    sampleRows: [
      { label: 'Logged Feedback', value: 'Brand A · Shirt · M — Too Tight' },
      { label: 'Next Prediction', value: 'Shifted up to L with note attached' },
    ],
  },
];

const FEATURES = [
  {
    num: '01',
    title: 'FIT DNA',
    subtitle: 'Personal Fit Identity',
    body: 'Keep Women’s, Men’s, and Footwear measurements in cm or inches with exact conversion and your preferred drape—Slim, Regular, Relaxed, or Oversized—shared across every tool.',
    image: IMG_PATHS.womensContemporary,
    view: 'fit-dna' as const,
  },
  {
    num: '02',
    title: 'Universal Size Intelligence',
    subtitle: 'Brand-Specific Chart Matching',
    body: 'Compare your saved measurements side by side against verified brand size charts across IN, UK, US, and EU sizing. Unavailable charts are labeled plainly—never guessed.',
    image: IMG_PATHS.mensTailoring,
    view: 'size-finder' as const,
  },
  {
    num: '03',
    title: 'Fit Prediction & Risk Alerts',
    subtitle: 'Explainable Sizing Decisions',
    body: 'Inspect exact measurement-to-chart rows, potential tightness or looseness warnings, missing inputs, and alternative sizes—no arbitrary percentages or false guarantees.',
    image: IMG_PATHS.activewearSport,
    view: 'recommendations' as const,
  },
  {
    num: '04',
    title: 'AI Personal Fashion Assistant',
    subtitle: 'Concise, Context-Aware Styling',
    body: 'Direct outfit guidance for occasions, colour pairing, budget essentials, and style discovery tailored to your FIT DNA and occasion context.',
    image: IMG_PATHS.indianEthnic,
    view: 'stylist' as const,
  },
  {
    num: '05',
    title: 'Fit Memory',
    subtitle: 'Private Learning Loop',
    body: 'Log how real garments fit—Too Tight, Too Loose, Perfect Fit, Too Long, or Too Short. Edit or delete entries anytime while FITORA refines future matches.',
    image: IMG_PATHS.kidsEssentials,
    view: 'wardrobe' as const,
  },
];

const FAQS = [
  {
    q: 'Are the examples on this page real customer accounts?',
    a: 'No. The five-step walkthrough and sample journey on this page are clearly labeled illustrative demonstrations. Once you sign in, your dashboard displays only your own saved records.',
  },
  {
    q: 'What happens if a brand size chart is missing?',
    a: 'FITORA marks that chart as unavailable rather than inventing measurements or guessing a size.',
  },
  {
    q: 'Can I switch between centimetres and inches?',
    a: 'Yes. Enter and view measurements in either cm or inches with accurate conversion across your entire profile.',
  },
  {
    q: 'Does Fit Memory actually change future recommendations?',
    a: 'Yes. Logging Too Tight or Too Loose for a brand and category shifts future size recommendations up or down one size when matched, and length feedback adds an explicit fit reminder.',
  },
  {
    q: 'Is my body measurement data private?',
    a: 'Yes. Your FIT DNA, size comparisons, Fit Memory, and AI conversation history are scoped privately to your authenticated account using row-level security.',
  },
];

export function LandingPage() {
  const { navigate, user } = useFitora();
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const currentDemo = DEMO_STEPS[activeStep];

  return (
    <div className="bg-[#FAF8F4] dark:bg-[#141210]">
      {/* Editorial Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-10 pb-16 sm:pt-16 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between gap-10 py-2 lg:py-6">
            <div className="space-y-6">
              <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#78563C] dark:text-[#C8A684]">
                Personal Fashion &amp; Fit Intelligence
              </p>
              <h1 className="font-serif text-[clamp(3rem,6vw,4.75rem)] leading-[0.98] tracking-[-0.02em] text-[#1C1917] dark:text-[#FAF8F4] font-medium">
                Your Fit.
                <br />
                <span className="italic font-normal text-[#78563C] dark:text-[#C8A684]">
                  Every Brand.
                </span>
              </h1>
              <p className="text-[15px] sm:text-base text-[#6B655E] dark:text-[#B8AEA2] max-w-md leading-[1.68]">
                Record your measurements once. Compare verified brand size charts with honest fit
                risk alerts, ask our concise AI fashion assistant, and let Fit Memory learn from
                what you actually wear.
              </p>
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                {user ? (
                  <button
                    type="button"
                    onClick={() => navigate('dashboard')}
                    className="fitora-pressable fitora-arrow-link inline-flex items-center gap-2 px-6 py-3 bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917] text-sm font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#EAE2D6] cursor-pointer"
                  >
                    <span>Open My Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => navigate('auth', undefined, 'signup')}
                      className="fitora-pressable fitora-arrow-link inline-flex items-center gap-2 px-6 py-3 bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917] text-sm font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#EAE2D6] cursor-pointer"
                    >
                      <span>Create Free FIT DNA</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('auth', undefined, 'signin')}
                      className="fitora-pressable px-5 py-3 border border-[#D8CBB8] dark:border-[#4A4036] text-[#1C1917] dark:text-[#FAF8F4] text-sm font-medium rounded-lg hover:bg-[#F2EDE4] dark:hover:bg-[#241F1A] cursor-pointer"
                    >
                      Sign In
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="pt-6 border-t border-[#E6DFD3] dark:border-[#2A241E] grid grid-cols-3 gap-4 text-xs">
              <div>
                <p className="font-mono text-sm font-medium text-[#1C1917] dark:text-[#FAF8F4] tabular-nums">
                  05
                </p>
                <p className="text-[#6B655E] dark:text-[#A3988C] mt-0.5">Focused core tools</p>
              </div>
              <div>
                <p className="font-mono text-sm font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                  cm / in
                </p>
                <p className="text-[#6B655E] dark:text-[#A3988C] mt-0.5">Exact unit conversion</p>
              </div>
              <div>
                <p className="font-mono text-sm font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                  IN · UK · US · EU
                </p>
                <p className="text-[#6B655E] dark:text-[#A3988C] mt-0.5">Cross-system charts</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col gap-3">
            <div className="relative flex-1 min-h-[320px] lg:min-h-[480px] rounded-xl overflow-hidden border border-[#E6DFD3] dark:border-[#332C25] bg-[#F2EDE4] dark:bg-[#1E1A17]">
              <ResilientImage
                src={IMG_PATHS.heroAtelier}
                alt="Sunlit minimalist tailoring studio representing FITORA personal fit intelligence"
                className="w-full h-full object-cover fitora-hero-image"
                eager
              />
            </div>
            <p className="text-[11px] text-[#6B655E] dark:text-[#A3988C] flex items-center justify-between">
              <span>Tailored precision across Indian &amp; international sizing blocks</span>
              <span className="font-mono tabular-nums">Private by default</span>
            </p>
          </div>
        </div>
      </section>

      {/* Interactive 5-Step How FITORA Works */}
      <section
        id="how-it-works"
        className="border-y border-[#E6DFD3] dark:border-[#2A241E] bg-white dark:bg-[#191512] scroll-mt-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-20 sm:py-24 space-y-12">
          <RevealOnScroll className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2.5 max-w-xl">
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#78563C] dark:text-[#C8A684]">
                How FITORA Works
              </p>
              <h2 className="font-serif text-[clamp(2rem,3.4vw,2.75rem)] leading-[1.08] text-[#1C1917] dark:text-[#FAF8F4]">
                Five considered steps from measurements to confident fit
              </h2>
            </div>
            <p className="text-xs text-[#6B655E] dark:text-[#A3988C] self-start sm:self-end">
              Illustrative demonstration · not a live customer account
            </p>
          </RevealOnScroll>

          <RevealOnScroll delayMs={80} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 divide-y divide-[#E6DFD3] dark:divide-[#2A241E] border-y border-[#E6DFD3] dark:border-[#2A241E]">
              {DEMO_STEPS.map((s, idx) => {
                const Icon = s.icon;
                const active = idx === activeStep;
                return (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={`w-full flex items-center gap-4 py-4 px-2 text-left transition-colors cursor-pointer group ${
                      active
                        ? 'bg-[#FAF8F4] dark:bg-[#221D18]'
                        : 'hover:bg-[#FAF8F4]/70 dark:hover:bg-[#1E1A16]'
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] tabular-nums w-6 shrink-0 transition-colors ${
                        active
                          ? 'text-[#78563C] dark:text-[#C8A684] font-semibold'
                          : 'text-[#8C837A] dark:text-[#8E847A]'
                      }`}
                    >
                      0{s.step}
                    </span>
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        active
                          ? 'text-[#1C1917] dark:text-[#FAF8F4]'
                          : 'text-[#8C837A] dark:text-[#8E847A] group-hover:text-[#1C1917] dark:group-hover:text-[#FAF8F4]'
                      }`}
                      strokeWidth={1.6}
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium transition-colors ${
                          active
                            ? 'text-[#1C1917] dark:text-[#FAF8F4]'
                            : 'text-[#524B44] dark:text-[#B8AEA2] group-hover:text-[#1C1917] dark:group-hover:text-[#FAF8F4]'
                        }`}
                      >
                        {s.title}
                      </p>
                      <p className="text-xs text-[#6B655E] dark:text-[#9A8F85]">{s.short}</p>
                    </div>
                    <ArrowRight
                      className={`w-3.5 h-3.5 shrink-0 transition-all duration-200 ${
                        active
                          ? 'opacity-100 translate-x-0 text-[#78563C] dark:text-[#C8A684]'
                          : 'opacity-0 -translate-x-1 text-[#8C837A]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl p-7 sm:p-9 space-y-6">
              <div key={currentDemo.step} className="fitora-step-swap space-y-6">
                <div className="space-y-2">
                  <p className="text-xs text-[#78563C] dark:text-[#C8A684]">
                    Step 0{currentDemo.step} · {currentDemo.sampleLabel}
                  </p>
                  <h3 className="font-serif text-3xl text-[#1C1917] dark:text-[#FAF8F4] leading-tight">
                    {currentDemo.heading}
                  </h3>
                  <p className="text-sm text-[#6B655E] dark:text-[#B8AEA2] leading-relaxed max-w-xl">
                    {currentDemo.description}
                  </p>
                </div>

                <div className="divide-y divide-[#E6DFD3] dark:divide-[#2A241E] border-y border-[#E6DFD3] dark:border-[#2A241E]">
                  {currentDemo.sampleRows.map((row) => (
                    <div
                      key={row.label}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm"
                    >
                      <span className="text-[#6B655E] dark:text-[#A3988C]">{row.label}</span>
                      <span className="font-mono text-xs sm:text-[13px] text-[#1C1917] dark:text-[#FAF8F4] tabular-nums">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setActiveStep((prev) => (prev - 1 + DEMO_STEPS.length) % DEMO_STEPS.length)
                  }
                  className="text-xs font-medium text-[#6B655E] dark:text-[#A3988C] hover:text-[#1C1917] dark:hover:text-[#FAF8F4] transition-colors cursor-pointer"
                >
                  ← Previous step
                </button>
                <span className="font-mono text-[11px] text-[#8C837A] tabular-nums">
                  {activeStep + 1} / {DEMO_STEPS.length}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveStep((prev) => (prev + 1) % DEMO_STEPS.length)}
                  className="fitora-arrow-link inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4] hover:text-[#78563C] dark:hover:text-[#C8A684] transition-colors cursor-pointer"
                >
                  <span>Next step</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* Five Core Features — Asymmetric Editorial Showcase */}
      <section
        id="features"
        className="max-w-7xl mx-auto px-4 sm:px-8 py-20 sm:py-24 space-y-12 scroll-mt-20"
      >
        <RevealOnScroll className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E6DFD3] dark:border-[#2A241E] pb-6">
          <div className="max-w-xl space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#78563C] dark:text-[#C8A684]">
              The Five Flagship Features
            </p>
            <h2 className="font-serif text-[clamp(2rem,3.4vw,2.75rem)] leading-[1.08] text-[#1C1917] dark:text-[#FAF8F4]">
              Built exclusively for better sizing and calmer personal style
            </h2>
          </div>
          <p className="text-sm text-[#6B655E] dark:text-[#B8AEA2] max-w-sm leading-relaxed">
            No cluttered marketplaces or noisy deals. Just five disciplined tools that share one
            private measurement identity.
          </p>
        </RevealOnScroll>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
          {FEATURES.map((feat, idx) => {
            const spanClass =
              idx === 0
                ? 'md:col-span-2 lg:col-span-4'
                : idx === 1
                ? 'lg:col-span-2'
                : 'lg:col-span-2';
            const imgHeight = idx === 0 ? 'h-64 sm:h-72' : 'h-52';
            return (
              <RevealOnScroll
                key={feat.num}
                delayMs={idx * 70}
                className={spanClass}
              >
                <article className="h-full fitora-card-hover fitora-img-zoom bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl overflow-hidden flex flex-col">
                  <div className={`overflow-hidden bg-[#F2EDE4] dark:bg-[#241F1A] ${imgHeight}`}>
                    <ResilientImage
                      src={feat.image}
                      alt={feat.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-2">
                      <p className="text-xs text-[#78563C] dark:text-[#C8A684] font-mono tabular-nums">
                        {feat.num} · {feat.subtitle}
                      </p>
                      <h3 className="font-serif text-[26px] leading-snug text-[#1C1917] dark:text-[#FAF8F4]">
                        {feat.title}
                      </h3>
                      <p className="text-sm text-[#6B655E] dark:text-[#B8AEA2] leading-relaxed">
                        {feat.body}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(user ? feat.view : 'auth', undefined, user ? undefined : 'signup')
                      }
                      className="fitora-arrow-link inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4] hover:text-[#78563C] dark:hover:text-[#C8A684] transition-colors cursor-pointer self-start pt-1"
                    >
                      <span>Explore {feat.title}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              </RevealOnScroll>
            );
          })}
        </div>
      </section>

      {/* Editorial Photography Split — Honest Craft & Sample Journey */}
      <section className="border-y border-[#E6DFD3] dark:border-[#2A241E] bg-[#F2EDE4]/55 dark:bg-[#191512]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-20 sm:py-24 space-y-16">
          <RevealOnScroll className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6 overflow-hidden rounded-xl border border-[#E6DFD3] dark:border-[#332C25] bg-[#EAE2D6] dark:bg-[#241F1A] fitora-img-zoom">
              <ResilientImage
                src={editorialDrapeImg}
                alt="Tailored ivory wool coat and raw linen garments on a brushed brass atelier rail"
                className="w-full h-full object-cover min-h-[300px]"
              />
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="space-y-2.5">
                <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#78563C] dark:text-[#C8A684]">
                  Why FITORA Is Different
                </p>
                <h2 className="font-serif text-[clamp(2rem,3.2vw,2.65rem)] leading-[1.08] text-[#1C1917] dark:text-[#FAF8F4]">
                  Designed for honest fit decisions, never blind guesswork
                </h2>
              </div>

              <div className="divide-y divide-[#DFD6C7] dark:divide-[#2E2720] border-y border-[#DFD6C7] dark:border-[#2E2720] text-sm">
                {[
                  {
                    title: 'One profile everywhere',
                    detail: 'Stop re-measuring or guessing letter sizes across every brand you browse.',
                  },
                  {
                    title: 'Clear fit risk alerts',
                    detail: 'Spot snug shoulders, narrow waist bands, or missing charts before deciding.',
                  },
                  {
                    title: 'Private learning loop',
                    detail: 'Your Fit Memory refines future brand recommendations automatically over time.',
                  },
                  {
                    title: 'Restrained styling advice',
                    detail: 'Short, practical outfit guidance without fluff or pushy shopping links.',
                  },
                ].map((item) => (
                  <div key={item.title} className="py-4 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
                    <span className="font-medium text-[#1C1917] dark:text-[#FAF8F4] sm:w-44 shrink-0">
                      {item.title}
                    </span>
                    <span className="text-[#6B655E] dark:text-[#B8AEA2] leading-relaxed">
                      {item.detail}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </RevealOnScroll>

          {/* Clearly Labeled Illustrative Example Journey */}
          <RevealOnScroll className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl p-7 sm:p-10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-[#E6DFD3] dark:border-[#2A241E]">
              <h3 className="font-serif text-2xl sm:text-3xl text-[#1C1917] dark:text-[#FAF8F4]">
                How a week with FITORA looks
              </h3>
              <span className="text-xs text-[#6B655E] dark:text-[#A3988C]">
                Illustrative demonstration journey
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                {
                  day: 'Monday · Setup',
                  title: 'Saves FIT DNA once',
                  body: 'Aarav enters chest, waist, shoulder, and foot length once in cm and selects a Regular fit preference.',
                },
                {
                  day: 'Wednesday · Comparison',
                  title: 'Checks interview attire',
                  body: 'He compares two shirt brands, spots a snug-chest warning on size M in the slimmer cut, and asks the assistant for shoe pairing.',
                },
                {
                  day: 'Following Week · Feedback',
                  title: 'Logs Fit Memory',
                  body: 'He records the M shirt as Too Tight once. The next time he compares that brand, FITORA automatically guides him toward L.',
                },
              ].map((step) => (
                <div key={step.day} className="space-y-2">
                  <p className="font-mono text-[11px] text-[#78563C] dark:text-[#C8A684]">
                    {step.day}
                  </p>
                  <p className="text-sm font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                    {step.title}
                  </p>
                  <p className="text-[13px] text-[#6B655E] dark:text-[#B8AEA2] leading-relaxed">
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-4 sm:px-8 py-20 sm:py-24 space-y-8">
        <RevealOnScroll className="text-center space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#78563C] dark:text-[#C8A684]">
            Questions
          </p>
          <h2 className="font-serif text-[clamp(2rem,3.2vw,2.6rem)] text-[#1C1917] dark:text-[#FAF8F4]">
            Frequently asked questions
          </h2>
        </RevealOnScroll>

        <RevealOnScroll
          delayMs={60}
          className="divide-y divide-[#E6DFD3] dark:divide-[#2A241E] border-y border-[#E6DFD3] dark:border-[#2A241E]"
        >
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="py-5">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 text-left cursor-pointer group"
                >
                  <span className="text-[15px] font-medium text-[#1C1917] dark:text-[#FAF8F4] group-hover:text-[#78563C] dark:group-hover:text-[#C8A684] transition-colors">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-[#78563C] dark:text-[#C8A684] transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AccordionPanel open={isOpen}>
                  <p className="pt-3 text-sm text-[#6B655E] dark:text-[#B8AEA2] leading-relaxed max-w-2xl">
                    {item.a}
                  </p>
                </AccordionPanel>
              </div>
            );
          })}
        </RevealOnScroll>
      </section>

      {/* Final Editorial CTA */}
      <section className="max-w-6xl mx-auto px-4 sm:px-8 pb-6">
        <RevealOnScroll className="bg-[#1C1917] dark:bg-[#1E1A17] border border-[#1C1917] dark:border-[#3A322A] rounded-2xl px-6 sm:px-14 py-14 sm:py-16 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#C8A684]">
              Private Account · Free to Begin
            </p>
            <h2 className="font-serif text-[clamp(2rem,3.6vw,3rem)] leading-[1.06] text-[#FAF8F4]">
              Build your personal FIT DNA in under three minutes
            </h2>
            <p className="text-sm text-[#C8BCB0] leading-relaxed">
              Save your measurements once, compare real brand charts side by side, and keep your
              entire fit memory private.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate(user ? 'dashboard' : 'auth', undefined, user ? undefined : 'signup')}
              className="fitora-pressable fitora-arrow-link inline-flex items-center gap-2 px-6 py-3 bg-[#FAF8F4] text-[#1C1917] text-sm font-medium rounded-lg hover:bg-[#EAE2D6] cursor-pointer"
            >
              <span>{user ? 'Go to Dashboard' : 'Sign Up Free'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {!user && (
              <button
                type="button"
                onClick={() => navigate('auth', undefined, 'signin')}
                className="fitora-pressable px-6 py-3 border border-[#6B655E] text-[#FAF8F4] text-sm font-medium rounded-lg hover:bg-white/10 cursor-pointer"
              >
                Login
              </button>
            )}
          </div>
        </RevealOnScroll>
      </section>
    </div>
  );
}
