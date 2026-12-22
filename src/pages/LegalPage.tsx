import React from 'react';
import { FileText, Mail, Scale, ShieldCheck } from 'lucide-react';
import { useFitora, type AppView } from '../context/FitoraContext.tsx';

interface LegalPageProps {
  section: 'privacy' | 'terms' | 'contact';
}

export function LegalPage({ section }: LegalPageProps) {
  const { navigate, user, emailVerified, integrations } = useFitora();

  const tabs: Array<{ id: 'privacy' | 'terms' | 'contact'; label: string; view: AppView }> = [
    { id: 'privacy', label: 'Privacy Policy', view: 'privacy' },
    { id: 'terms', label: 'Terms of Service', view: 'terms' },
    { id: 'contact', label: 'Contact & Affiliate Disclosure', view: 'contact' },
  ];

  const liveShoppingCount = integrations.filter(
    (i) => i.providerType !== 'database_auth' && i.status === 'Connected'
  ).length;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 space-y-8 fitora-fade-in">
      <div className="space-y-2 border-b border-[#E6DFD3] dark:border-[#332C25] pb-6">
        <p className="text-xs font-medium uppercase tracking-widest text-[#78563C] dark:text-[#C69B74]">
          FITORA Governance &amp; Transparency
        </p>
        <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-tight text-[#1C1917] dark:text-[#FAF8F4]">
          {section === 'privacy'
            ? 'Privacy Policy & Data Rights'
            : section === 'terms'
            ? 'Terms of Service'
            : 'Contact Information & Shopping Disclosure'}
        </h1>
        <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0]">
          Clear disclosure of how FITORA processes personal fit data, external retailer links, and
          account controls.
        </p>

        <div className="flex flex-wrap gap-2 pt-3">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => navigate(t.view)}
              className={`px-4 py-2 text-xs font-medium rounded-lg border transition-colors fitora-pressable ${
                section === t.id
                  ? 'bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] border-transparent'
                  : 'bg-white dark:bg-[#1E1A17] border-[#E6DFD3] dark:border-[#3A322A] text-[#6B655E] dark:text-[#B5AAA0] hover:text-[#1C1917] dark:hover:text-[#FAF8F4]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {section === 'privacy' && (
        <article
          key="privacy"
          className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 sm:p-8 space-y-6 text-sm text-[#1C1917] dark:text-[#F5EFE6] leading-relaxed fitora-step-swap"
        >
          <div className="flex items-center gap-2 text-[#78563C] dark:text-[#C69B74]">
            <ShieldCheck className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Personal Fit Data Isolation &amp; Storage
            </span>
          </div>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-semibold">1. Information We Collect</h2>
            <p className="text-xs sm:text-sm text-[#6B655E] dark:text-[#B5AAA0]">
              When you create a FITORA account (via email/password or Google Sign-In through Supabase
              Authentication), FITORA stores your account email, display name, FIT DNA code, and any
              body measurements, measurement history, fit feedback, wardrobe entries, saved products,
              price watchlist alerts, collections, or fashion stylist preferences you choose to enter.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-semibold">2. How Your Measurements Are Used</h2>
            <p className="text-xs sm:text-sm text-[#6B655E] dark:text-[#B5AAA0]">
              Your measurements are used strictly to compute clothing and footwear size matches,
              cross-brand comparisons, and AI Personal Fashion Stylist guidance for your signed-in
              account. FITORA never sells your measurements or transmits your body profile inside
              outbound retailer redirect URLs.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-semibold">3. Security &amp; Access Controls</h2>
            <p className="text-xs sm:text-sm text-[#6B655E] dark:text-[#B5AAA0]">
              User records are stored in PostgreSQL via Supabase with Row Level Security enforcing
              per-user ownership (<code className="font-mono">auth.uid()</code>). Theme appearance
              and recent product search convenience state may be stored locally in browser{' '}
              <code className="font-mono">localStorage</code>; API session tokens and secrets are
              never embedded in public code.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-semibold">4. Your Export &amp; Deletion Rights</h2>
            <p className="text-xs sm:text-sm text-[#6B655E] dark:text-[#B5AAA0]">
              Signed-in members can download a complete JSON copy of their stored FITORA records or
              permanently delete their account and associated records at any time from{' '}
              <button
                type="button"
                onClick={() => navigate(user && emailVerified ? 'settings' : 'auth')}
                className="font-medium text-[#78563C] dark:text-[#C69B74] underline"
              >
                Profile Settings
              </button>
              .
            </p>
          </section>

          <div className="p-4 rounded-xl bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] text-xs text-[#6B655E] dark:text-[#B5AAA0] space-y-1">
            <p className="font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
              Data Controller / Operator Details (To Be Completed Before Public Launch)
            </p>
            <p>Operator / Legal Entity: [To be provided by site owner]</p>
            <p>Privacy Contact Email: [To be provided by site owner]</p>
            <p>Registered Correspondence Address: [To be provided by site owner]</p>
          </div>
        </article>
      )}

      {section === 'terms' && (
        <article
          key="terms"
          className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 sm:p-8 space-y-6 text-sm text-[#1C1917] dark:text-[#F5EFE6] leading-relaxed fitora-step-swap"
        >
          <div className="flex items-center gap-2 text-[#78563C] dark:text-[#C69B74]">
            <Scale className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Service Scope &amp; Sizing Advisory Terms
            </span>
          </div>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-semibold">1. Sizing Advisory Disclaimer</h2>
            <p className="text-xs sm:text-sm text-[#6B655E] dark:text-[#B5AAA0]">
              FITORA calculates size recommendations using published brand chart measurements, user
              fit preferences, and user-provided body measurements. Manufacturing tolerances, fabric
              stretch, wash shrinkage, and seasonal garment cuts vary by retailer. Always verify
              final garment measurements and return policies on the merchant&apos;s official website
              before purchasing.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-semibold">2. External Retail Transactions</h2>
            <p className="text-xs sm:text-sm text-[#6B655E] dark:text-[#B5AAA0]">
              FITORA does not process checkout payments, fulfill orders, or manage retailer returns.
              All purchases, prices, discounts, delivery terms, and refunds occur directly on the
              linked brand or marketplace storefront under their respective terms.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-semibold">3. AI Stylist Guidance</h2>
            <p className="text-xs sm:text-sm text-[#6B655E] dark:text-[#B5AAA0]">
              Outfit suggestions generated by the AI Personal Fashion Stylist are informational
              styling recommendations tailored to your selected styles and FIT DNA profile.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-semibold">4. Acceptable Use</h2>
            <p className="text-xs sm:text-sm text-[#6B655E] dark:text-[#B5AAA0]">
              Automated scraping, abusive API bursts, or unauthorized attempts to access other
              users&apos; records or admin endpoints are prohibited and subject to rate limiting and
              access revocation.
            </p>
          </section>

          <div className="p-4 rounded-xl bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] text-xs text-[#6B655E] dark:text-[#B5AAA0] space-y-1">
            <p className="font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
              Legal Entity &amp; Jurisdiction (To Be Completed Before Public Launch)
            </p>
            <p>Publisher / Legal Entity: [To be provided by site owner]</p>
            <p>Governing Jurisdiction: [To be provided by site owner]</p>
          </div>
        </article>
      )}

      {section === 'contact' && (
        <article
          key="contact"
          className="bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-2xl p-6 sm:p-8 space-y-6 text-sm text-[#1C1917] dark:text-[#F5EFE6] leading-relaxed fitora-step-swap"
        >
          <div className="flex items-center gap-2 text-[#78563C] dark:text-[#C69B74]">
            <Mail className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Publisher Contact &amp; Shopping Integration Disclosure
            </span>
          </div>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-semibold">Shopping &amp; Affiliate Disclosure</h2>
            <p className="text-xs sm:text-sm text-[#6B655E] dark:text-[#B5AAA0]">
              FITORA displays verified brand directories and direct HTTPS search links to official
              brand websites and fashion platforms. Currently,{' '}
              <strong className="text-[#1C1917] dark:text-[#FAF8F4]">
                {liveShoppingCount === 0
                  ? '0 third-party shopping or affiliate product feeds are active'
                  : `${liveShoppingCount} authorized shopping feed integration(s) are active`}
              </strong>
              . If optional affiliate APIs (such as Amazon Creators API or Flipkart Affiliate API) are
              configured in the future, qualifying purchases made through authorized affiliate links
              may earn FITORA a commission at no extra cost to the shopper.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-semibold">Support &amp; Brand Chart Corrections</h2>
            <p className="text-xs sm:text-sm text-[#6B655E] dark:text-[#B5AAA0]">
              To request a brand size chart update, report a broken retailer link, or inquire about
              account data rights, publish your official support channels below before launch:
            </p>
            <div className="p-4 rounded-xl bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] text-xs text-[#6B655E] dark:text-[#B5AAA0] space-y-1.5">
              <p>
                <FileText className="w-3.5 h-3.5 inline mr-1.5 text-[#78563C] dark:text-[#C69B74]" />
                <strong className="text-[#1C1917] dark:text-[#FAF8F4]">Support Email:</strong>{' '}
                [To be provided by site owner]
              </p>
              <p>
                <strong className="text-[#1C1917] dark:text-[#FAF8F4]">Business / Owner Name:</strong>{' '}
                [To be provided by site owner]
              </p>
              <p>
                <strong className="text-[#1C1917] dark:text-[#FAF8F4]">Business Address:</strong>{' '}
                [To be provided by site owner]
              </p>
            </div>
          </section>
        </article>
      )}
    </div>
  );
}
