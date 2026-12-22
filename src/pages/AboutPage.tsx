import React from 'react';
import { CheckCircle2, Compass, Dna, Scale, ShieldCheck, Sparkles } from 'lucide-react';
import { RevealOnScroll } from '../components/Motion.tsx';
import { useFitora } from '../context/FitoraContext.tsx';

export function AboutPage() {
  const { brands, platforms, navigate, user, emailVerified } = useFitora();
  const isAuthenticated = Boolean(user && emailVerified);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-14 space-y-14 fitora-fade-in">
      <section className="space-y-5 border-b border-[#E6DFD3] dark:border-[#332C25] pb-10">
        <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
          About FITORA
        </p>
        <h1 className="font-serif text-4xl sm:text-6xl font-normal tracking-tight text-[#1C1917] dark:text-[#FAF8F4] leading-[1.06]">
          Your Fit. <span className="italic text-[#78563C] dark:text-[#C8A684]">Every Brand.</span>
        </h1>
        <p className="text-base text-[#6B655E] dark:text-[#B5AAA0] max-w-3xl leading-relaxed">
          FITORA solves clothing size inconsistency across Indian and global fashion houses. Instead
          of guessing between S, M, L, UK, US, EU, or IN labels every time you shop, enter your
          measurements once and compare them transparently against verified brand charts.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(isAuthenticated ? 'dashboard' : 'auth', undefined, isAuthenticated ? undefined : 'signup')}
            className="px-5 py-2.5 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-xs font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#D5AE88] transition-colors fitora-pressable"
          >
            {isAuthenticated ? 'Open My Dashboard' : 'Get Started Free'}
          </button>
          <button
            type="button"
            onClick={() => navigate('size-finder')}
            className="px-5 py-2.5 border border-[#E6DFD3] dark:border-[#3A322A] bg-white dark:bg-[#1E1A17] text-[#1C1917] dark:text-[#FAF8F4] text-xs font-medium rounded-lg hover:border-[#78563C] dark:hover:border-[#C69B74] transition-colors fitora-pressable"
          >
            Try Size Comparison
          </button>
          <button
            type="button"
            onClick={() => navigate('contact')}
            className="px-5 py-2.5 border border-[#E6DFD3] dark:border-[#3A322A] bg-white dark:bg-[#1E1A17] text-[#1C1917] dark:text-[#FAF8F4] text-xs font-medium rounded-lg hover:border-[#78563C] dark:hover:border-[#C69B74] transition-colors fitora-pressable"
          >
            Contact FITORA
          </button>
        </div>
      </section>

      <RevealOnScroll>
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-6 space-y-2.5 fitora-card-hover">
            <Dna className="w-5 h-5 text-[#78563C] dark:text-[#C69B74]" strokeWidth={1.6} />
            <h2 className="font-serif text-2xl font-medium text-[#1C1917] dark:text-[#FAF8F4]">
              Personal FIT DNA
            </h2>
            <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0] leading-relaxed">
              Store your chest, waist, hips, shoulder, inseam, sleeve, and foot length once in cm or
              inches. Your measurements remain private under your account and are never auto-altered.
            </p>
          </div>

          <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-6 space-y-2.5 fitora-card-hover">
            <Scale className="w-5 h-5 text-[#78563C] dark:text-[#C69B74]" strokeWidth={1.6} />
            <h2 className="font-serif text-2xl font-medium text-[#1C1917] dark:text-[#FAF8F4]">
              {brands.length}+ Brands &amp; {platforms.length}+ Houses
            </h2>
            <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0] leading-relaxed">
              Compare fits side by side across Indian heritage brands, global high-street labels,
              sportswear, footwear, innerwear, luxury maisons, and kidswear with honest chart-source labels.
            </p>
          </div>

          <div className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-6 space-y-2.5 fitora-card-hover">
            <Sparkles className="w-5 h-5 text-[#78563C] dark:text-[#C69B74]" strokeWidth={1.6} />
            <h2 className="font-serif text-2xl font-medium text-[#1C1917] dark:text-[#FAF8F4]">
              Predictions, Assistant &amp; Fit Memory
            </h2>
            <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0] leading-relaxed">
              Pair explainable fit risk alerts with an AI Personal Fashion Assistant and a Fit Memory
              log that refines future recommendations from how garments actually fit you.
            </p>
          </div>
        </section>
      </RevealOnScroll>

      <RevealOnScroll delayMs={80}>
        <section className="bg-[#F2EDE4] dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 sm:p-9 space-y-5">
          <div className="flex items-center gap-2 text-[#78563C] dark:text-[#C69B74]">
            <ShieldCheck className="w-5 h-5" strokeWidth={1.6} />
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1C1917] dark:text-[#FAF8F4]">
              Honest Accuracy &amp; Privacy Commitments
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm text-[#6B655E] dark:text-[#B5AAA0]">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#78563C] dark:text-[#C69B74] shrink-0 mt-0.5" />
              <p>
                <strong className="text-[#1C1917] dark:text-[#FAF8F4]">No guessed sizes:</strong>{' '}
                If required body measurements or an authorized brand chart are missing, FITORA tells
                you clearly rather than returning an unverified guess.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#78563C] dark:text-[#C69B74] shrink-0 mt-0.5" />
              <p>
                <strong className="text-[#1C1917] dark:text-[#FAF8F4]">Explainable fit reasoning:</strong>{' '}
                Every recommendation exposes exact measurement deltas, confidence basis, and tight/loose
                risk alerts before you choose a size.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#78563C] dark:text-[#C69B74] shrink-0 mt-0.5" />
              <p>
                <strong className="text-[#1C1917] dark:text-[#FAF8F4]">Row-Level Security:</strong>{' '}
                Your measurements, Fit Memory logs, comparisons, and stylist conversations are isolated
                in Supabase PostgreSQL behind strict owner policies.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <Compass className="w-4 h-4 text-[#78563C] dark:text-[#C69B74] shrink-0 mt-0.5" />
              <p>
                <strong className="text-[#1C1917] dark:text-[#FAF8F4]">Full Data Control:</strong>{' '}
                Export your complete FITORA archive or delete your account and personal records at any
                time from Account Settings.
              </p>
            </div>
          </div>
        </section>
      </RevealOnScroll>
    </div>
  );
}
