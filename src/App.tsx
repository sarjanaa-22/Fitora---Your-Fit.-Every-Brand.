import React, { Suspense, lazy, useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { PageTransition } from './components/Motion.tsx';
import { WorkspaceNav } from './components/WorkspaceNav.tsx';
import { FitoraProvider, useFitora, type AppView } from './context/FitoraContext.tsx';
import { LandingPage } from './pages/LandingPage.tsx';

const DEFAULT_SEO = {
  title: 'FITORA — Your Fit. Every Brand.',
  description:
    'Personal fashion and fit intelligence built around FIT DNA, Universal Size Intelligence, Explainable Fit Prediction, AI Personal Fashion Assistant, and Fit Memory.',
};

const ROUTE_SEO: Partial<Record<AppView, { title: string; description: string }>> = {
  landing: DEFAULT_SEO,
  about: {
    title: 'About FITORA — Personal Fit Intelligence',
    description:
      'Learn how FITORA combines FIT DNA, verified brand size charts, explainable fit prediction, AI styling, and Fit Memory.',
  },
  auth: {
    title: 'Login & Sign Up — FITORA',
    description:
      'Sign in or create your private FITORA account with email or Google Sign-In to save your FIT DNA and fit history.',
  },
  dashboard: {
    title: 'Dashboard — FITORA',
    description:
      'Access your FIT DNA summary, five core fit intelligence tools, quick actions, and saved activity.',
  },
  'fit-dna': {
    title: 'FIT DNA — FITORA',
    description:
      'Manage your personal fit identity, body measurements, units, and preferred fit shared across all FITORA tools.',
  },
  measurements: {
    title: 'Body Measurements — FITORA',
    description:
      'Enter and update Women’s, Men’s, and Footwear measurements in cm or inches with accurate conversion.',
  },
  'measurement-history': {
    title: 'Measurement History — FITORA',
    description: 'Track how your recorded body measurements change over time.',
  },
  settings: {
    title: 'Account Settings — FITORA',
    description: 'Manage your profile, units, theme, security, and privacy controls.',
  },
  'size-finder': {
    title: 'Universal Size Intelligence — FITORA',
    description:
      'Compare your saved measurements side by side against verified brand size charts across IN, UK, US, and EU sizing.',
  },
  recommendations: {
    title: 'Fit Prediction & Risk Alerts — FITORA',
    description:
      'Inspect measurement-to-chart breakdowns, tightness and looseness warnings, missing measurements, and alternative sizes.',
  },
  stylist: {
    title: 'AI Personal Fashion Assistant — FITORA',
    description:
      'Short, direct outfit advice for occasions, colour pairing, wardrobe essentials, budget dressing, and style discovery.',
  },
  'saved-outfits': {
    title: 'Saved Looks — FITORA',
    description: 'Review outfit combinations saved from the AI Personal Fashion Assistant.',
  },
  wardrobe: {
    title: 'Fit Memory — FITORA',
    description:
      'Log, edit, and delete real fit feedback (Too Tight, Too Loose, Perfect Fit, Too Long, Too Short) to improve future sizing.',
  },
  privacy: {
    title: 'Privacy Policy — FITORA',
    description:
      'Learn how FITORA protects your private body measurements, FIT DNA, and account deletion rights.',
  },
  terms: {
    title: 'Terms of Service — FITORA',
    description: 'Terms governing FITORA sizing guidance and AI Personal Fashion Assistant.',
  },
  contact: {
    title: 'Contact — FITORA',
    description: 'Get in touch with FITORA regarding your account, privacy, or sizing feedback.',
  },
};

function RouteSeoSync() {
  const { route } = useFitora();

  useEffect(() => {
    const meta = ROUTE_SEO[route.view] || DEFAULT_SEO;
    document.title = meta.title;

    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', meta.description);

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', meta.title);

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', meta.description);

    const twTitle = document.querySelector('meta[name="twitter:title"]');
    if (twTitle) twTitle.setAttribute('content', meta.title);

    const twDesc = document.querySelector('meta[name="twitter:description"]');
    if (twDesc) twDesc.setAttribute('content', meta.description);

    const currentUrl =
      route.view === 'landing' && !route.slug
        ? `${window.location.origin}/`
        : `${window.location.origin}${window.location.pathname}${window.location.search}`;
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) canonicalEl.setAttribute('href', currentUrl);

    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', currentUrl);
  }, [route.view, route.slug]);

  return null;
}

const AuthPage = lazy(() => import('./pages/AuthPage.tsx').then((m) => ({ default: m.AuthPage })));
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage.tsx').then((m) => ({ default: m.DashboardPage }))
);
const FitDnaPage = lazy(() => import('./pages/FitDnaPage.tsx').then((m) => ({ default: m.FitDnaPage })));
const MeasurementHistoryPage = lazy(() =>
  import('./pages/MeasurementHistoryPage.tsx').then((m) => ({ default: m.MeasurementHistoryPage }))
);
const MeasurementsPage = lazy(() =>
  import('./pages/MeasurementsPage.tsx').then((m) => ({ default: m.MeasurementsPage }))
);
const RecommendationsPage = lazy(() =>
  import('./pages/RecommendationsPage.tsx').then((m) => ({ default: m.RecommendationsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage.tsx').then((m) => ({ default: m.SettingsPage }))
);
const SizeFinderPage = lazy(() =>
  import('./pages/SizeFinderPage.tsx').then((m) => ({ default: m.SizeFinderPage }))
);
const StylistPage = lazy(() =>
  import('./pages/StylistPage.tsx').then((m) => ({ default: m.StylistPage }))
);
const WardrobePage = lazy(() =>
  import('./pages/WardrobePage.tsx').then((m) => ({ default: m.WardrobePage }))
);
const AboutPage = lazy(() => import('./pages/AboutPage.tsx').then((m) => ({ default: m.AboutPage })));
const LegalPage = lazy(() => import('./pages/LegalPage.tsx').then((m) => ({ default: m.LegalPage })));

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="max-w-6xl mx-auto px-4 sm:px-8 py-14 space-y-6 animate-pulse"
    >
      <div className="h-5 w-40 rounded bg-[#E6DFD3] dark:bg-[#2A241E]" />
      <div className="h-10 w-72 rounded bg-[#E6DFD3] dark:bg-[#2A241E]" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-40 rounded-xl bg-[#F2EDE4] dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#332C25]" />
        <div className="h-40 rounded-xl bg-[#F2EDE4] dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#332C25]" />
        <div className="h-40 rounded-xl bg-[#F2EDE4] dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#332C25]" />
      </div>
      <span className="sr-only">Loading FITORA view...</span>
    </div>
  );
}

function FitoraRouter() {
  const { route, user } = useFitora();

  let page: React.ReactNode;
  switch (route.view) {
    case 'about':
      page = <AboutPage />;
      break;
    case 'auth':
      page = <AuthPage />;
      break;
    case 'dashboard':
      page = <DashboardPage />;
      break;
    case 'fit-dna':
      page = <FitDnaPage />;
      break;
    case 'measurements':
      page = <MeasurementsPage />;
      break;
    case 'measurement-history':
      page = <MeasurementHistoryPage />;
      break;
    case 'settings':
      page = <SettingsPage />;
      break;
    case 'size-finder':
      page = <SizeFinderPage />;
      break;
    case 'recommendations':
      page = <RecommendationsPage />;
      break;
    case 'stylist':
      page = <StylistPage initialTab="ai-stylist" />;
      break;
    case 'saved-outfits':
      page = <StylistPage initialTab="stylebook" />;
      break;
    case 'wardrobe':
      page = <WardrobePage />;
      break;
    case 'privacy':
      page = <LegalPage section="privacy" />;
      break;
    case 'terms':
      page = <LegalPage section="terms" />;
      break;
    case 'contact':
      page = <LegalPage section="contact" />;
      break;
    case 'landing':
      page = <LandingPage />;
      break;
    default:
      // Gracefully redirect any retired shopping/platform/admin/ticket routes
      page = user ? <DashboardPage /> : <LandingPage />;
      break;
  }

  return <PageTransition routeKey={route.view}>{page}</PageTransition>;
}

function PlatformNoticeBanner() {
  const { publicSettings } = useFitora();
  const notice = publicSettings?.maintenanceNotice?.trim();
  if (!notice) return null;
  return (
    <div
      role="status"
      className="bg-[#F2EDE4] dark:bg-[#1E1A17] border-b border-[#E6DFD3] dark:border-[#3A322A] px-4 py-2 text-center text-xs text-[#1C1917] dark:text-[#FAF8F4]"
    >
      {notice}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FitoraProvider>
        <RouteSeoSync />
        <div className="min-h-screen flex flex-col overflow-x-clip bg-[#FAF8F4] text-[#1C1917] dark:bg-[#141210] dark:text-[#F5EFE6] transition-colors duration-200">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#1C1917] focus:text-[#FAF8F4] focus:text-xs focus:font-medium focus:rounded-lg"
          >
            Skip to main content
          </a>
          <Header />
          <PlatformNoticeBanner />
          <WorkspaceNav />
          <main id="main-content" className="flex-1">
            <Suspense fallback={<RouteFallback />}>
              <FitoraRouter />
            </Suspense>
          </main>
          <Footer />
        </div>
      </FitoraProvider>
    </ErrorBoundary>
  );
}
