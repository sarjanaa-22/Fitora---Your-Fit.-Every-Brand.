import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  getSupabaseClient,
  getSupabaseConfigError,
  initSupabaseClient,
  mapSupabaseAuthError,
  mapSupabaseDbError,
} from '../lib/supabase.ts';
import { extractReadableError, isMissingColumnOrSchemaError } from '../shared/errorUtils.ts';
import {
  BRAND_PLATFORM_LINKS,
  BRAND_SIZE_CHARTS,
  BRANDS,
  DEMO_PRODUCTS,
  PRODUCT_CATEGORIES,
  SHOPPING_PLATFORMS,
} from '../shared/catalogData.ts';
import {
  buildFitDnaSummary,
  calculateProfileCompletion,
  deriveFallbackFitDnaId,
} from '../shared/sizingEngine.ts';
import {
  RETAILER_REGISTRY_BASE,
  buildSafeRetailerSearchUrl,
  derivePlatformDisplayStatus,
} from '../shared/retailerRegistry.ts';
import { buildRealInAppNotifications } from '../shared/notificationsEngine.ts';
import type {
  BodyMeasurementInput,
  Brand,
  BrandPlatformLink,
  BrandSizeChart,
  CrossBrandComparisonMatrix,
  FashionProfileRecord,
  FashionStyleTag,
  FitDiscoveryGuide,
  FitDnaSummary,
  FitFeedbackRecord,
  FitFeedbackType,
  FitPreference,
  GenderFocus,
  InAppNotification,
  MeasurementCategory,
  MeasurementHistoryEntry,
  MeasurementUnit,
  OutfitItemSpec,
  OutfitRecommendationSet,
  PlatformSettingsConfig,
  PriceHistoryPoint,
  PriceWatchlistRecord,
  Product,
  ProductCategory,
  ProductComparisonSnapshot,
  RecentlyViewedProductRecord,
  RecommendationRecord,
  RetailerIntegrationInfo,
  SavedOutfitRecord,
  SavedProductRecord,
  ShoppingAlertRecord,
  ShoppingCollectionItemRecord,
  ShoppingCollectionRecord,
  ShoppingIntegrationHealth,
  ShoppingPlatform,
  SizeComparisonHistoryRecord,
  StyleFeedbackRating,
  StyleFeedbackRecord,
  StylingHistoryEntryType,
  StylingHistoryRecord,
  StylingOccasion,
  SupportNotificationRecord,
  ThemeMode,
  UserProfile,
  WardrobePassportRecord,
} from '../shared/types.ts';

export type AppView =
  | 'landing'
  | 'about'
  | 'auth'
  | 'dashboard'
  | 'fit-dna'
  | 'measurements'
  | 'measurement-history'
  | 'size-finder'
  | 'stylist'
  | 'saved-outfits'
  | 'settings'
  | 'brands'
  | 'brand-detail'
  | 'platforms'
  | 'platform-detail'
  | 'products'
  | 'product-detail'
  | 'compare'
  | 'shopping-intelligence'
  | 'price-tracker'
  | 'wishlist'
  | 'collections'
  | 'recently-viewed'
  | 'wardrobe'
  | 'recommendations'
  | 'notifications'
  | 'help'
  | 'feedback'
  | 'support-tickets'
  | 'feature-requests'
  | 'bug-reports'
  | 'privacy'
  | 'terms'
  | 'contact';

export interface RouteState {
  view: AppView;
  slug?: string;
  authTab?: 'signin' | 'signup' | 'forgot';
}

const PROTECTED_VIEWS: AppView[] = [
  'dashboard',
  'measurements',
  'measurement-history',
  'fit-dna',
  'wardrobe',
  'recommendations',
  'wishlist',
  'saved-outfits',
  'collections',
  'recently-viewed',
  'price-tracker',
  'notifications',
  'feedback',
  'support-tickets',
  'feature-requests',
  'bug-reports',
  'settings',
];
const THEME_STORAGE_KEY = 'fitora_theme';

const DEFAULT_MEASUREMENTS: BodyMeasurementInput = {
  unit: 'cm',
  measurementCategory: 'Womens',
  heightCm: null,
  weightKg: null,
  chestCm: null,
  bustCm: null,
  underbustCm: null,
  waistCm: null,
  hipsCm: null,
  shoulderCm: null,
  neckCm: null,
  sleeveLengthCm: null,
  armCircumferenceCm: null,
  inseamCm: null,
  thighCm: null,
  footLengthCm: null,
  footWidthCm: null,
};

interface CatalogOverrideEntry {
  id: string;
  entityType: 'brand' | 'platform' | 'brand_platform' | 'category' | 'product' | 'size_chart';
  payload: Record<string, unknown>;
}

interface FitoraContextValue {
  route: RouteState;
  navigate: (view: AppView, slug?: string, authTab?: 'signin' | 'signup' | 'forgot') => void;
  authReady: boolean;
  supabaseConfigured: boolean;
  supabaseConfigError: string | null;
  user: User | null;
  session: Session | null;
  idToken: string | null;
  emailVerified: boolean;
  passwordRecoveryMode: boolean;
  pendingVerificationEmail: string | null;
  authNotice: string | null;
  clearAuthNotice: () => void;
  isNewRegistrationOnboarding: boolean;
  completeOnboarding: () => void;
  profile: UserProfile | null;
  measurements: BodyMeasurementInput;
  measurementUpdatedAt: string | null;
  measurementHistory: MeasurementHistoryEntry[];
  fitFeedbackHistory: FitFeedbackRecord[];
  fitDnaSummary: FitDnaSummary;
  usualSize: string | null;
  completionPct: number;
  savedProducts: SavedProductRecord[];
  wardrobePassport: WardrobePassportRecord[];
  recommendations: RecommendationRecord[];
  sizeComparisonHistory: SizeComparisonHistoryRecord[];
  fashionProfile: FashionProfileRecord | null;
  savedOutfits: SavedOutfitRecord[];
  stylingHistory: StylingHistoryRecord[];
  styleFeedback: StyleFeedbackRecord[];
  priceWatchlists: PriceWatchlistRecord[];
  priceHistory: PriceHistoryPoint[];
  shoppingAlerts: ShoppingAlertRecord[];
  shoppingCollections: ShoppingCollectionRecord[];
  recentlyViewedProducts: RecentlyViewedProductRecord[];
  productComparisonSnapshots: ProductComparisonSnapshot[];
  recentSearches: string[];
  recentlyViewedIds: string[];
  compareProductIds: string[];
  compareGuideIds: string[];
  retailerStatuses: RetailerIntegrationInfo[];
  integrations: ShoppingIntegrationHealth[];
  refreshIntegrations: () => Promise<void>;
  loadingUserData: boolean;
  dbError: string | null;
  // Catalog
  brands: Brand[];
  allBrands: Brand[];
  platforms: ShoppingPlatform[];
  allPlatforms: ShoppingPlatform[];
  brandPlatformLinks: BrandPlatformLink[];
  categories: ProductCategory[];
  products: Product[];
  discoveryGuides: FitDiscoveryGuide[];
  sizeCharts: BrandSizeChart[];
  publicSettings: PlatformSettingsConfig | null;
  // Theme & Notifications
  theme: ThemeMode;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  supportNotifications: SupportNotificationRecord[];
  refreshSupportNotifications: () => Promise<void>;
  notifications: InAppNotification[];
  unreadNotificationCount: number;
  markNotificationRead: (eventKey: string) => void;
  markAllNotificationsRead: () => void;
  // Auth actions
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<{
    redirectUrl?: string;
    iframeExternalLinkRequired?: boolean;
  }>;
  signUpWithEmail: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{ needsEmailVerification: boolean }>;
  sendPasswordReset: (email: string) => Promise<void>;
  updateUserPassword: (newPassword: string) => Promise<void>;
  resendVerificationEmail: (email?: string) => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  exportUserPrivacyData: () => string;
  deleteUserAccount: (confirmationText: string) => Promise<{
    dataPurged: boolean;
    authRecordDeleted: boolean;
    message: string;
  }>;
  // Data actions
  saveProfilePreferences: (updates: {
    displayName: string;
    preferredUnit: MeasurementUnit;
    fitPreference: FitPreference;
    genderFocus: GenderFocus;
  }) => Promise<void>;
  saveBodyMeasurements: (next: BodyMeasurementInput, note?: string) => Promise<void>;
  deleteMeasurementProfile: () => Promise<void>;
  deleteMeasurementHistoryEntry: (id: string) => Promise<void>;
  updateGuestMeasurements: (next: BodyMeasurementInput) => void;
  toggleSaveProduct: (product: Product, recommendedSize: string) => Promise<boolean>;
  toggleSaveGuide: (guide: FitDiscoveryGuide, recommendedSize: string) => Promise<boolean>;
  updateSavedProductNote: (savedRowId: string, notes: string) => Promise<void>;
  removeSavedProduct: (savedRowId: string) => Promise<void>;
  addToWardrobePassport: (input: {
    brandId: string;
    brandName: string;
    platformName?: string;
    category: string;
    productName: string;
    sizeWorn: string;
    fitOutcome: FitFeedbackType;
    officialUrl?: string;
    notes?: string;
    purchasedAt?: string;
    recommendedSize?: string;
    productId?: string;
  }) => Promise<void>;
  updateWardrobeEntry: (
    id: string,
    updates: {
      sizeWorn?: string;
      fitOutcome?: FitFeedbackType;
      notes?: string;
      purchasedAt?: string;
    }
  ) => Promise<void>;
  removeWardrobeEntry: (id: string) => Promise<void>;
  submitProductFitFeedback: (input: {
    brandId: string;
    brandName: string;
    category: string;
    productId?: string;
    productName?: string;
    recommendationId?: string;
    rating?: number | null;
    fitIssueDetail?: string;
    recommendedSize: string;
    wornSize: string;
    feedbackType: FitFeedbackType;
    notes?: string;
  }) => Promise<void>;
  updateFitFeedback: (
    id: string,
    updates: {
      brandId?: string;
      brandName?: string;
      category?: string;
      productName?: string;
      wornSize?: string;
      recommendedSize?: string;
      feedbackType?: FitFeedbackType;
      notes?: string;
    }
  ) => Promise<void>;
  deleteFitFeedback: (id: string) => Promise<void>;
  toggleCompareProduct: (productId: string) => void;
  setCompareProducts: (ids: string[]) => void;
  clearCompareProducts: () => void;
  toggleCompareGuide: (guideId: string) => void;
  setCompareGuides: (ids: string[]) => void;
  clearCompareGuides: () => void;
  recordProductView: (
    productId: string,
    meta?: {
      productName?: string;
      brandName?: string;
      platformName?: string;
      category?: string;
      priceDisplay?: string;
      officialUrl?: string;
    }
  ) => Promise<void>;
  recordSearchTerm: (term: string) => void;
  saveRecommendationRecord: (
    record: Omit<RecommendationRecord, 'id' | 'uid' | 'createdAt'>
  ) => Promise<void>;
  togglePinRecommendation: (id: string, isPinned: boolean) => Promise<void>;
  deleteRecommendationRecord: (id: string) => Promise<void>;
  saveSizeComparisonHistory: (
    matrix: CrossBrandComparisonMatrix
  ) => Promise<SizeComparisonHistoryRecord>;
  deleteSizeComparisonHistory: (id: string) => Promise<void>;
  saveFashionProfile: (
    updates: Omit<FashionProfileRecord, 'userId' | 'updatedAt' | 'savedLocallyOnly'>
  ) => Promise<FashionProfileRecord>;
  saveOutfitToStylebook: (input: {
    title: string;
    collectionName?: string;
    occasion: StylingOccasion;
    styles: FashionStyleTag[];
    colourPalette: Array<{ name: string; hex: string }>;
    items: OutfitItemSpec[];
    notes?: string;
    aiGenerated?: boolean;
  }) => Promise<SavedOutfitRecord>;
  updateSavedOutfit: (
    id: string,
    updates: { title?: string; collectionName?: string; notes?: string }
  ) => Promise<void>;
  deleteSavedOutfit: (id: string) => Promise<void>;
  saveStylingHistoryEntry: (input: {
    entryType: StylingHistoryEntryType;
    userPrompt: string;
    assistantReply: string;
    occasion?: StylingOccasion | null;
    styles: FashionStyleTag[];
    recommendedOutfits: OutfitRecommendationSet[];
    aiUsed: boolean;
  }) => Promise<StylingHistoryRecord>;
  toggleFavouriteHistoryEntry: (id: string, isFavourite: boolean) => Promise<void>;
  deleteStylingHistoryEntry: (id: string) => Promise<void>;
  submitStyleFeedback: (input: {
    historyId?: string | null;
    outfitId?: string | null;
    rating: StyleFeedbackRating;
    notes?: string;
  }) => Promise<void>;
  createShoppingCollection: (input: {
    name: string;
    description?: string;
  }) => Promise<ShoppingCollectionRecord>;
  deleteShoppingCollection: (id: string) => Promise<void>;
  addToShoppingCollection: (input: {
    collectionId: string;
    item: {
      productId: string;
      productName: string;
      brandName: string;
      platformName: string;
      recommendedSize?: string;
      priceDisplay?: string;
      officialUrl?: string;
      notes?: string;
    };
  }) => Promise<void>;
  removeFromShoppingCollection: (collectionId: string, itemId: string) => Promise<void>;
  updateCollectionItemNote: (collectionId: string, itemId: string, notes: string) => Promise<void>;
  addToPriceWatchlist: (input: {
    productId: string;
    productName: string;
    brandName: string;
    platformName: string;
    targetPrice: number;
    currency: 'INR' | 'USD';
    currentPrice?: number | null;
    officialUrl?: string;
  }) => Promise<PriceWatchlistRecord>;
  toggleWatchlistStatus: (id: string) => Promise<void>;
  removeFromPriceWatchlist: (id: string) => Promise<void>;
  manualRefreshWatchlist: () => Promise<{
    checkedCount: number;
    updatedCount: number;
    alertsCreated: number;
    message: string;
    automaticTrackingSupported: boolean;
    liveFeedsConnectedCount: number;
  }>;
  markShoppingAlertRead: (id: string) => Promise<void>;
  saveProductComparisonSnapshot: (input: {
    title: string;
    itemIds: string[];
    comparisonMode: 'live_products' | 'brand_guides';
    notes?: string;
  }) => Promise<ProductComparisonSnapshot>;
  deleteProductComparisonSnapshot: (id: string) => Promise<void>;
}

const FitoraContext = createContext<FitoraContextValue | null>(null);

export function isSafeExternalUrl(url: string | undefined | null): boolean {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const INITIAL_PUBLIC_URL_VIEWS = new Set<AppView>([
  'landing',
  'about',
  'help',
  'auth',
  'products',
  'size-finder',
  'brands',
  'platforms',
  'stylist',
  'compare',
  'shopping-intelligence',
  'privacy',
  'terms',
  'contact',
]);

function readInitialViewFromUrl(): RouteState {
  if (typeof window === 'undefined') return { view: 'landing' };
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.has('code') || params.has('error') || params.get('type') === 'recovery') {
      return { view: 'landing' };
    }
    const requested = params.get('view') as AppView | null;
    if (requested && INITIAL_PUBLIC_URL_VIEWS.has(requested)) {
      const slug = params.get('slug') || undefined;
      return { view: requested, slug };
    }
  } catch {
    // ignore malformed URL
  }
  return { view: 'landing' };
}

export function FitoraProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<RouteState>(() => readInitialViewFromUrl());
  const [authReady, setAuthReady] = useState(false);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [supabaseConfigError, setSupabaseConfigError] = useState<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState(false);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [isNewRegistrationOnboarding, setIsNewRegistrationOnboarding] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [measurements, setMeasurements] = useState<BodyMeasurementInput>(DEFAULT_MEASUREMENTS);
  const [measurementUpdatedAt, setMeasurementUpdatedAt] = useState<string | null>(null);
  const [measurementHistory, setMeasurementHistory] = useState<MeasurementHistoryEntry[]>([]);
  const [fitFeedbackHistory, setFitFeedbackHistory] = useState<FitFeedbackRecord[]>([]);
  const [savedProducts, setSavedProducts] = useState<SavedProductRecord[]>([]);
  const [wardrobePassport, setWardrobePassport] = useState<WardrobePassportRecord[]>([]);
  const [recommendations, setRecommendations] = useState<RecommendationRecord[]>([]);
  const [sizeComparisonHistory, setSizeComparisonHistory] = useState<SizeComparisonHistoryRecord[]>([]);
  const [fashionProfile, setFashionProfile] = useState<FashionProfileRecord | null>(null);
  const [savedOutfits, setSavedOutfits] = useState<SavedOutfitRecord[]>([]);
  const [stylingHistory, setStylingHistory] = useState<StylingHistoryRecord[]>([]);
  const [styleFeedback, setStyleFeedback] = useState<StyleFeedbackRecord[]>([]);
  const [priceWatchlists, setPriceWatchlists] = useState<PriceWatchlistRecord[]>([]);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryPoint[]>([]);
  const [shoppingAlerts, setShoppingAlerts] = useState<ShoppingAlertRecord[]>([]);
  const [shoppingCollections, setShoppingCollections] = useState<ShoppingCollectionRecord[]>([]);
  const [recentlyViewedProducts, setRecentlyViewedProducts] = useState<RecentlyViewedProductRecord[]>([]);
  const [productComparisonSnapshots, setProductComparisonSnapshots] = useState<
    ProductComparisonSnapshot[]
  >([]);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem('fitora_recent_searches');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed)
        ? parsed.filter((s): s is string => typeof s === 'string').slice(0, 12)
        : [];
    } catch {
      return [];
    }
  });
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [compareProductIds, setCompareProductIds] = useState<string[]>([]);
  const [compareGuideIds, setCompareGuideIds] = useState<string[]>([
    'guide-brand-levis-jeans',
    'guide-brand-hm-shirts',
  ]);
  const [retailerStatuses, setRetailerStatuses] = useState<RetailerIntegrationInfo[]>(() =>
    RETAILER_REGISTRY_BASE.map((r) => ({
      ...r,
      adminStatus: 'Not Configured',
      displayStatus: derivePlatformDisplayStatus(r.integrationStatus, 'Not Configured', r.apiAvailable),
      isLiveConnected: false,
    }))
  );
  const [integrations, setIntegrations] = useState<ShoppingIntegrationHealth[]>([]);
  const [serverProducts, setServerProducts] = useState<Product[]>([]);
  const [catalogOverrides, setCatalogOverrides] = useState<CatalogOverrideEntry[]>([]);
  const [publicSettings, setPublicSettings] = useState<PlatformSettingsConfig | null>(null);
  const [loadingUserData, setLoadingUserData] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [readNotificationKeys, setReadNotificationKeys] = useState<string[]>([]);
  const [supportNotifications, setSupportNotifications] = useState<SupportNotificationRecord[]>([]);

  useEffect(() => {
    try {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage failure
    }
  }, [theme]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    if (!user?.id) {
      setReadNotificationKeys([]);
      return;
    }
    try {
      const raw = window.localStorage.getItem(`fitora_read_notifications_${user.id}`);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      setReadNotificationKeys(
        Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
      );
    } catch {
      setReadNotificationKeys([]);
    }
  }, [user?.id]);

  const justRegisteredRef = useRef(false);
  const currentViewRef = useRef<AppView>('landing');
  currentViewRef.current = route.view;

  const emailVerified = Boolean(user?.email_confirmed_at);

  const navigate = useCallback(
    (view: AppView, slug?: string, authTab?: 'signin' | 'signup' | 'forgot') => {
      if (PROTECTED_VIEWS.includes(view) && (!user || !user.email_confirmed_at)) {
        setAuthNotice(
          user && !user.email_confirmed_at
            ? 'Please verify your email address to access your protected FITORA workspace.'
            : 'Please sign in to access your FITORA account.'
        );
        setRoute({ view: 'auth', authTab: 'signin' });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (view !== 'auth') {
        setAuthNotice(null);
      }
      setRoute({ view, slug, authTab });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user]
  );

  const clearAuthNotice = useCallback(() => setAuthNotice(null), []);
  const completeOnboarding = useCallback(() => setIsNewRegistrationOnboarding(false), []);

  useEffect(() => {
    if (authReady && PROTECTED_VIEWS.includes(route.view) && (!user || !emailVerified)) {
      setAuthNotice(
        user && !emailVerified
          ? 'Please verify your email address to access your protected FITORA workspace.'
          : 'Please sign in to access your FITORA account.'
      );
      setRoute({ view: 'auth', authTab: 'signin' });
    }
  }, [authReady, route.view, user, emailVerified]);

  const loadUserWorkspace = useCallback(async (authUser: User) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

      if (!authUser.email_confirmed_at) {
      setPendingVerificationEmail(authUser.email ?? null);
      setProfile(null);
      setMeasurements(DEFAULT_MEASUREMENTS);
      setMeasurementUpdatedAt(null);
      setMeasurementHistory([]);
      setFitFeedbackHistory([]);
      setSavedProducts([]);
      setWardrobePassport([]);
      setRecommendations([]);
      setSizeComparisonHistory([]);
      setFashionProfile(null);
      setSavedOutfits([]);
      setStylingHistory([]);
      setStyleFeedback([]);
      setSupportNotifications([]);
      return;
    }

    setPendingVerificationEmail(null);
    setLoadingUserData(true);
    setDbError(null);

    try {
      // 1. Load or create user_profiles row
      const { data: profData, error: profError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      if (profError) {
        throw new Error(mapSupabaseDbError(profError));
      }

      if (profData) {
        setProfile({
          uid: profData.id,
          email: profData.email,
          displayName: profData.full_name,
          fullName: profData.full_name,
          fitDnaCode:
            typeof profData.fit_dna_code === 'string' && profData.fit_dna_code.trim()
              ? profData.fit_dna_code
              : deriveFallbackFitDnaId(authUser.id),
          preferredUnit: profData.preferred_unit === 'in' ? 'in' : 'cm',
          fitPreference: (profData.fit_preference as FitPreference) || 'Regular',
          genderFocus: (profData.gender_focus as GenderFocus) || 'All',
          role: profData.role === 'admin' ? 'admin' : 'user',
          createdAt: profData.created_at,
          updatedAt: profData.updated_at,
        });
      } else {
        const rawMetaName =
          typeof authUser.user_metadata?.full_name === 'string' &&
          authUser.user_metadata.full_name.trim()
            ? authUser.user_metadata.full_name.trim()
            : typeof authUser.user_metadata?.name === 'string' &&
              authUser.user_metadata.name.trim()
            ? authUser.user_metadata.name.trim()
            : '';
        const metaName = rawMetaName || authUser.email?.split('@')[0] || 'FITORA Member';

        const { data: inserted, error: insertErr } = await supabase
          .from('user_profiles')
          .upsert(
            {
              id: authUser.id,
              full_name: metaName.slice(0, 100),
              email: authUser.email || '',
            },
            { onConflict: 'id' }
          )
          .select('*')
          .single();

        if (insertErr) {
          throw new Error(mapSupabaseDbError(insertErr));
        }

        setProfile({
          uid: inserted.id,
          email: inserted.email,
          displayName: inserted.full_name,
          fullName: inserted.full_name,
          fitDnaCode:
            typeof inserted.fit_dna_code === 'string' && inserted.fit_dna_code.trim()
              ? inserted.fit_dna_code
              : deriveFallbackFitDnaId(authUser.id),
          preferredUnit: inserted.preferred_unit === 'in' ? 'in' : 'cm',
          fitPreference: (inserted.fit_preference as FitPreference) || 'Regular',
          genderFocus: (inserted.gender_focus as GenderFocus) || 'All',
          role: inserted.role === 'admin' ? 'admin' : 'user',
          createdAt: inserted.created_at,
          updatedAt: inserted.updated_at,
        });
      }

      // 2. Load body_measurements
      const { data: mData, error: mErr } = await supabase
        .from('body_measurements')
        .select('*')
        .eq('user_id', authUser.id)
        .maybeSingle();

      if (mErr) {
        throw new Error(mapSupabaseDbError(mErr));
      }

      if (mData) {
        const rawCategory = mData.measurement_category;
        const parsedCategory: MeasurementCategory =
          rawCategory === 'Mens' || rawCategory === 'Footwear' || rawCategory === 'Womens'
            ? rawCategory
            : mData.foot_length !== null &&
                mData.foot_length !== undefined &&
                mData.chest === null &&
                mData.bust === null &&
                mData.waist === null
              ? 'Footwear'
              : 'Womens';
        const chestVal = mData.chest !== null && mData.chest !== undefined ? Number(mData.chest) : null;
        const bustVal = mData.bust !== null && mData.bust !== undefined ? Number(mData.bust) : chestVal;

        setMeasurements({
          unit: mData.measurement_unit === 'in' ? 'in' : 'cm',
          measurementCategory: parsedCategory,
          heightCm: mData.height !== null && mData.height !== undefined ? Number(mData.height) : null,
          weightKg: mData.weight !== null && mData.weight !== undefined ? Number(mData.weight) : null,
          chestCm: chestVal ?? bustVal,
          bustCm: bustVal,
          underbustCm:
            mData.underbust !== undefined && mData.underbust !== null
              ? Number(mData.underbust)
              : null,
          waistCm: mData.waist !== null && mData.waist !== undefined ? Number(mData.waist) : null,
          hipsCm: mData.hips !== null && mData.hips !== undefined ? Number(mData.hips) : null,
          shoulderCm:
            mData.shoulder !== null && mData.shoulder !== undefined ? Number(mData.shoulder) : null,
          neckCm: mData.neck !== undefined && mData.neck !== null ? Number(mData.neck) : null,
          sleeveLengthCm:
            mData.sleeve_length !== undefined && mData.sleeve_length !== null
              ? Number(mData.sleeve_length)
              : null,
          armCircumferenceCm:
            mData.arm_circumference !== undefined && mData.arm_circumference !== null
              ? Number(mData.arm_circumference)
              : null,
          inseamCm: mData.inseam !== null && mData.inseam !== undefined ? Number(mData.inseam) : null,
          thighCm: mData.thigh !== undefined && mData.thigh !== null ? Number(mData.thigh) : null,
          footLengthCm:
            mData.foot_length !== undefined && mData.foot_length !== null
              ? Number(mData.foot_length)
              : null,
          footWidthCm:
            mData.foot_width !== undefined && mData.foot_width !== null
              ? Number(mData.foot_width)
              : null,
        });
        setMeasurementUpdatedAt(mData.updated_at || mData.created_at || null);
      } else {
        setMeasurements(DEFAULT_MEASUREMENTS);
        setMeasurementUpdatedAt(null);
      }

      // 3. Load saved_products
      const { data: savedRows, error: savedErr } = await supabase
        .from('saved_products')
        .select('*')
        .eq('user_id', authUser.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (!savedErr && savedRows) {
        setSavedProducts(
          savedRows.map((row) => ({
            id: row.id,
            uid: row.user_id,
            productId: row.product_id,
            productName: row.product_name,
            brandName: row.brand_name,
            platformName: row.platform_name,
            officialUrl: row.official_url,
            priceDisplay: row.price_display,
            recommendedSize: row.recommended_size,
            notes: typeof row.notes === 'string' ? row.notes : '',
            createdAt: row.created_at,
          }))
        );
      }

      // 4. Load recommendation_history
      const { data: recRows, error: recErr } = await supabase
        .from('recommendation_history')
        .select('*')
        .eq('user_id', authUser.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (!recErr && recRows) {
        setRecommendations(
          recRows.map((row) => ({
            id: row.id,
            uid: row.user_id,
            brandId: row.brand_id,
            brandName: row.brand_name,
            category: row.category,
            fitPreference: row.fit_preference as FitPreference,
            recommendedSize: row.recommended_size,
            alternativeSize: row.alternative_size,
            confidencePct: row.confidence_pct,
            confidenceLabel: row.confidence_label,
            influencingMetrics: Array.isArray(row.influencing_metrics) ? row.influencing_metrics : [],
            uncertaintyNotes: Array.isArray(row.uncertainty_notes) ? row.uncertainty_notes : [],
            fitRiskAlerts: Array.isArray(row.fit_risk_alerts) ? row.fit_risk_alerts : [],
            explanation: row.explanation,
            isPinned: Boolean(row.is_pinned),
            createdAt: row.created_at,
          }))
        );
      }

      // 5. Load measurement_history (gracefully no-ops if migration 002 not applied yet)
      const { data: histRows, error: histErr } = await supabase
        .from('measurement_history')
        .select('*')
        .eq('user_id', authUser.id)
        .order('recorded_at', { ascending: false })
        .limit(50);

      if (!histErr && histRows) {
        setMeasurementHistory(
          histRows.map((row) => {
            const chestVal = row.chest !== null && row.chest !== undefined ? Number(row.chest) : null;
            const bustVal = row.bust !== undefined && row.bust !== null ? Number(row.bust) : chestVal;
            return {
              id: row.id,
              userId: row.user_id,
              unit: row.measurement_unit === 'in' ? 'in' : 'cm',
              measurementCategory:
                row.measurement_category === 'Mens' ||
                row.measurement_category === 'Footwear' ||
                row.measurement_category === 'Womens'
                  ? row.measurement_category
                  : undefined,
              heightCm: row.height !== null && row.height !== undefined ? Number(row.height) : null,
              weightKg: row.weight !== null && row.weight !== undefined ? Number(row.weight) : null,
              chestCm: chestVal ?? bustVal,
              bustCm: bustVal,
              underbustCm:
                row.underbust !== undefined && row.underbust !== null ? Number(row.underbust) : null,
              waistCm: row.waist !== null && row.waist !== undefined ? Number(row.waist) : null,
              hipsCm: row.hips !== null && row.hips !== undefined ? Number(row.hips) : null,
              shoulderCm:
                row.shoulder !== null && row.shoulder !== undefined ? Number(row.shoulder) : null,
              neckCm: row.neck !== undefined && row.neck !== null ? Number(row.neck) : null,
              sleeveLengthCm:
                row.sleeve_length !== undefined && row.sleeve_length !== null
                  ? Number(row.sleeve_length)
                  : null,
              armCircumferenceCm:
                row.arm_circumference !== undefined && row.arm_circumference !== null
                  ? Number(row.arm_circumference)
                  : null,
              inseamCm: row.inseam !== null && row.inseam !== undefined ? Number(row.inseam) : null,
              thighCm: row.thigh !== undefined && row.thigh !== null ? Number(row.thigh) : null,
              footLengthCm:
                row.foot_length !== undefined && row.foot_length !== null
                  ? Number(row.foot_length)
                  : null,
              footWidthCm:
                row.foot_width !== undefined && row.foot_width !== null
                  ? Number(row.foot_width)
                  : null,
              note: typeof row.note === 'string' ? row.note : '',
              recordedAt: row.recorded_at,
            };
          })
        );
      }

      // 6. Load fit_feedback (gracefully no-ops if migration 002 not applied yet)
      const { data: fbRows, error: fbErr } = await supabase
        .from('fit_feedback')
        .select('*')
        .eq('user_id', authUser.id)
        .order('created_at', { ascending: false })
        .limit(100);

      if (!fbErr && fbRows) {
        setFitFeedbackHistory(
          fbRows.map((row) => ({
            id: row.id,
            userId: row.user_id,
            brandId: row.brand_id,
            brandName: row.brand_name,
            category: row.category,
            productId: row.product_id ?? undefined,
            productName: row.product_name ?? undefined,
            recommendationId:
              typeof row.recommendation_id === 'string' ? row.recommendation_id : undefined,
            rating: typeof row.rating === 'number' ? row.rating : null,
            fitIssueDetail:
              typeof row.fit_issue_detail === 'string' ? row.fit_issue_detail : undefined,
            recommendedSize: row.recommended_size,
            wornSize: row.worn_size,
            feedbackType: row.feedback_type,
            notes: row.notes ?? '',
            createdAt: row.created_at,
          }))
        );
      }

      // 7. Load wardrobe_passport (gracefully no-ops if migration 002 not applied yet)
      const { data: wpRows, error: wpErr } = await supabase
        .from('wardrobe_passport')
        .select('*')
        .eq('user_id', authUser.id)
        .order('purchased_at', { ascending: false })
        .limit(100);

      if (!wpErr && wpRows) {
        setWardrobePassport(
          wpRows.map((row) => ({
            id: row.id,
            userId: row.user_id,
            brandId: row.brand_id,
            brandName: row.brand_name,
            platformName: row.platform_name ?? '',
            category: row.category,
            productName: row.product_name,
            sizeWorn: row.size_worn,
            fitOutcome: row.fit_outcome,
            officialUrl: row.official_url ?? '',
            notes: row.notes ?? '',
            purchasedAt: row.purchased_at,
            createdAt: row.created_at,
          }))
        );
      }

      // 8. Load size_comparison_history (gracefully no-ops if migration 006 not applied yet)
      const { data: cmpRows, error: cmpErr } = await supabase
        .from('size_comparison_history')
        .select('*')
        .eq('user_id', authUser.id)
        .order('created_at', { ascending: false })
        .limit(40);

      if (!cmpErr && cmpRows) {
        setSizeComparisonHistory(
          cmpRows.map((row) => ({
            id: row.id,
            userId: row.user_id,
            selectedCategory: row.selected_category,
            genderAgeGroup: row.gender_age_group,
            sizingSystem: row.sizing_system,
            fitPreference: row.fit_preference,
            selectedBrands: Array.isArray(row.selected_brands) ? row.selected_brands : [],
            recommendedSizes:
              row.recommended_sizes && typeof row.recommended_sizes === 'object'
                ? row.recommended_sizes
                : {},
            measurementReferences:
              row.measurement_references && typeof row.measurement_references === 'object'
                ? row.measurement_references
                : {},
            explanations:
              row.explanations && typeof row.explanations === 'object' ? row.explanations : {},
            dataSources:
              row.data_sources && typeof row.data_sources === 'object' ? row.data_sources : {},
            createdAt: row.created_at,
          }))
        );
      }

      // 9. Load AI Personal Fashion Stylist tables (gracefully no-ops if migration 007 pending)
      const { data: fpRow, error: fpErr } = await supabase
        .from('fashion_profiles')
        .select('*')
        .eq('user_id', authUser.id)
        .maybeSingle();

      if (!fpErr && fpRow) {
        setFashionProfile({
          userId: fpRow.user_id,
          preferredStyles: Array.isArray(fpRow.preferred_styles) ? fpRow.preferred_styles : [],
          favouriteColours: Array.isArray(fpRow.favourite_colours) ? fpRow.favourite_colours : [],
          preferredCategories: Array.isArray(fpRow.preferred_categories)
            ? fpRow.preferred_categories
            : [],
          preferredBrandIds: Array.isArray(fpRow.preferred_brand_ids)
            ? fpRow.preferred_brand_ids
            : [],
          preferredOccasions: Array.isArray(fpRow.preferred_occasions)
            ? fpRow.preferred_occasions
            : [],
          budgetMin: fpRow.budget_min !== null ? Number(fpRow.budget_min) : null,
          budgetMax: fpRow.budget_max !== null ? Number(fpRow.budget_max) : null,
          budgetCurrency: fpRow.budget_currency === 'USD' ? 'USD' : 'INR',
          styleNotes: typeof fpRow.style_notes === 'string' ? fpRow.style_notes : '',
          updatedAt: fpRow.updated_at,
          savedLocallyOnly: false,
        });
      } else if (!fpErr && !fpRow) {
        setFashionProfile(null);
      }

      const { data: outfitRows, error: outfitErr } = await supabase
        .from('saved_outfits')
        .select('*, outfit_items(*)')
        .eq('user_id', authUser.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (!outfitErr && outfitRows) {
        setSavedOutfits(
          outfitRows.map((row) => {
            const rawItems = Array.isArray(row.outfit_items)
              ? (row.outfit_items as Array<Record<string, unknown>>).sort(
                  (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0)
                )
              : [];
            return {
              id: row.id,
              userId: row.user_id,
              title: row.title,
              collectionName: row.collection_name || 'My Looks',
              occasion: (row.occasion as StylingOccasion) || 'Everyday wear',
              styles: Array.isArray(row.styles) ? row.styles : [],
              colourPalette: Array.isArray(row.colour_palette) ? row.colour_palette : [],
              items: rawItems.map((it) => ({
                slotLabel: String(it.slot_label || ''),
                categoryGroup: (it.category_group as OutfitItemSpec['categoryGroup']) || 'Tops & Shirts',
                itemTitle: String(it.item_title || ''),
                preferredColor: String(it.preferred_color || ''),
                colorHex: String(it.color_hex || '#D8CBB8'),
                brandId: String(it.brand_id || ''),
                brandName: String(it.brand_name || ''),
                recommendedSize: String(it.recommended_size || 'Unavailable'),
                alternativeSize:
                  typeof it.alternative_size === 'string' ? it.alternative_size : null,
                sizeConfidenceLabel: String(it.size_confidence_label || 'Unavailable'),
                sizeStatusNote: String(it.size_status_note || ''),
                fitGuidance: String(it.fit_guidance || ''),
                matchedProductId:
                  typeof it.matched_product_id === 'string' ? it.matched_product_id : null,
                matchedProductPrice:
                  typeof it.matched_product_price === 'string' ? it.matched_product_price : null,
                matchedProductSource:
                  it.matched_product_source === 'live_catalog'
                    ? 'live_catalog'
                    : 'brand_storefront_guide',
                platformName: String(it.platform_name || ''),
                officialUrl: String(it.official_url || ''),
                searchUrl: String(it.search_url || ''),
              })),
              notes: row.notes || '',
              aiGenerated: Boolean(row.ai_generated),
              createdAt: row.created_at,
              updatedAt: row.updated_at,
              savedLocallyOnly: false,
            };
          })
        );
      }

      const { data: stHistRows, error: stHistErr } = await supabase
        .from('styling_history')
        .select('*')
        .eq('user_id', authUser.id)
        .order('created_at', { ascending: false })
        .limit(60);

      if (!stHistErr && stHistRows) {
        setStylingHistory(
          stHistRows.map((row) => ({
            id: row.id,
            userId: row.user_id,
            entryType: row.entry_type as StylingHistoryEntryType,
            userPrompt: row.user_prompt,
            assistantReply: row.assistant_reply,
            occasion: (row.occasion as StylingOccasion) || null,
            styles: Array.isArray(row.styles) ? row.styles : [],
            recommendedOutfits: Array.isArray(row.recommended_outfits)
              ? row.recommended_outfits
              : [],
            isFavourite: Boolean(row.is_favourite),
            aiUsed: Boolean(row.ai_used),
            createdAt: row.created_at,
            savedLocallyOnly: false,
          }))
        );
      }

      const { data: stFbRows, error: stFbErr } = await supabase
        .from('style_feedback')
        .select('*')
        .eq('user_id', authUser.id)
        .order('created_at', { ascending: false })
        .limit(60);

      if (!stFbErr && stFbRows) {
        setStyleFeedback(
          stFbRows.map((row) => ({
            id: row.id,
            userId: row.user_id,
            historyId: row.history_id ?? null,
            outfitId: row.outfit_id ?? null,
            rating: row.rating as StyleFeedbackRating,
            notes: row.notes || '',
            createdAt: row.created_at,
            savedLocallyOnly: false,
          }))
        );
      }

      // 10. Load Smart Shopping Intelligence tables (gracefully no-ops if migration 008 pending)
      const [wlRes, phRes, alRes, colRes, rvRes, cmpSnapRes] = await Promise.all([
        supabase
          .from('price_watchlists')
          .select('*')
          .eq('user_id', authUser.id)
          .order('created_at', { ascending: false })
          .limit(60),
        supabase
          .from('price_history')
          .select('*')
          .eq('user_id', authUser.id)
          .order('recorded_at', { ascending: false })
          .limit(120),
        supabase
          .from('shopping_alerts')
          .select('*')
          .eq('user_id', authUser.id)
          .order('created_at', { ascending: false })
          .limit(60),
        supabase
          .from('shopping_collections')
          .select('*, shopping_collection_items(*)')
          .eq('user_id', authUser.id)
          .order('created_at', { ascending: false })
          .limit(40),
        supabase
          .from('recently_viewed_products')
          .select('*')
          .eq('user_id', authUser.id)
          .order('viewed_at', { ascending: false })
          .limit(20),
        supabase
          .from('product_comparisons')
          .select('*')
          .eq('user_id', authUser.id)
          .order('created_at', { ascending: false })
          .limit(30),
      ]);

      if (!wlRes.error && wlRes.data) {
        setPriceWatchlists(
          wlRes.data.map((row) => ({
            id: row.id,
            userId: row.user_id,
            productId: row.product_id,
            productName: row.product_name,
            brandName: row.brand_name,
            platformName: row.platform_name,
            targetPrice: Number(row.target_price),
            currency: row.currency === 'USD' ? 'USD' : 'INR',
            currentPrice: row.current_price !== null ? Number(row.current_price) : null,
            officialUrl: row.official_url || '',
            status: row.status === 'paused' ? 'paused' : 'active',
            lastCheckedAt: row.last_checked_at ?? null,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            savedLocallyOnly: false,
          }))
        );
      }

      if (!phRes.error && phRes.data) {
        setPriceHistory(
          phRes.data.map((row) => ({
            id: row.id,
            userId: row.user_id,
            watchlistId: row.watchlist_id ?? null,
            productId: row.product_id,
            platformName: row.platform_name,
            priceNumeric: Number(row.price_numeric),
            currency: row.currency === 'USD' ? 'USD' : 'INR',
            source:
              row.source === 'official_api' || row.source === 'affiliate_feed'
                ? row.source
                : 'manual_check',
            recordedAt: row.recorded_at,
            savedLocallyOnly: false,
          }))
        );
      }

      if (!alRes.error && alRes.data) {
        setShoppingAlerts(
          alRes.data.map((row) => ({
            id: row.id,
            userId: row.user_id,
            watchlistId: row.watchlist_id ?? null,
            productId: row.product_id,
            productName: row.product_name,
            platformName: row.platform_name,
            targetPrice: Number(row.target_price),
            observedPrice: Number(row.observed_price),
            currency: row.currency === 'USD' ? 'USD' : 'INR',
            message: row.message,
            isRead: Boolean(row.is_read),
            createdAt: row.created_at,
            savedLocallyOnly: false,
          }))
        );
      }

      if (!colRes.error && colRes.data) {
        setShoppingCollections(
          colRes.data.map((row) => {
            const rawItems = Array.isArray(row.shopping_collection_items)
              ? (row.shopping_collection_items as Array<Record<string, unknown>>)
              : [];
            return {
              id: row.id,
              userId: row.user_id,
              name: row.name,
              description: row.description || '',
              items: rawItems.map((it) => ({
                id: String(it.id || ''),
                collectionId: String(it.collection_id || row.id),
                userId: String(it.user_id || row.user_id),
                productId: String(it.product_id || ''),
                productName: String(it.product_name || ''),
                brandName: String(it.brand_name || ''),
                platformName: String(it.platform_name || ''),
                recommendedSize: String(it.recommended_size || ''),
                priceDisplay: String(it.price_display || ''),
                officialUrl: String(it.official_url || ''),
                notes: String(it.notes || ''),
                createdAt: String(it.created_at || row.created_at),
                savedLocallyOnly: false,
              })),
              createdAt: row.created_at,
              updatedAt: row.updated_at,
              savedLocallyOnly: false,
            };
          })
        );
      }

      if (!rvRes.error && rvRes.data) {
        const mappedRv: RecentlyViewedProductRecord[] = rvRes.data.map((row) => ({
          id: row.id,
          userId: row.user_id,
          productId: row.product_id,
          productName: row.product_name,
          brandName: row.brand_name,
          platformName: row.platform_name || '',
          category: row.category || '',
          priceDisplay: row.price_display || '',
          officialUrl: row.official_url || '',
          viewedAt: row.viewed_at,
          savedLocallyOnly: false,
        }));
        setRecentlyViewedProducts(mappedRv);
        setRecentlyViewedIds(mappedRv.map((r) => r.productId).slice(0, 12));
      }

      if (!cmpSnapRes.error && cmpSnapRes.data) {
        setProductComparisonSnapshots(
          cmpSnapRes.data.map((row) => ({
            id: row.id,
            userId: row.user_id,
            title: row.title,
            itemIds: Array.isArray(row.item_ids)
              ? row.item_ids.filter((x: unknown): x is string => typeof x === 'string')
              : [],
            comparisonMode:
              row.comparison_mode === 'live_products' ? 'live_products' : 'brand_guides',
            notes: row.notes || '',
            createdAt: row.created_at,
            savedLocallyOnly: false,
          }))
        );
      }

      // 11. Load persisted support_notifications (optional before migration 011)
      const { data: snRows, error: snErr } = await supabase
        .from('support_notifications')
        .select('*')
        .eq('user_id', authUser.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (!snErr && snRows) {
        setSupportNotifications(
          snRows.map((row) => ({
            id: String(row.id),
            userId: String(row.user_id),
            category: row.category as SupportNotificationRecord['category'],
            title: String(row.title || ''),
            message: String(row.message || ''),
            actionView: (row.action_view || 'notifications') as InAppNotification['actionView'],
            referenceId: String(row.reference_id || ''),
            isRead: Boolean(row.is_read),
            createdAt: String(row.created_at || ''),
          }))
        );
      }
    } catch (err: unknown) {
      setDbError(extractReadableError(err, 'Unable to load your FITORA workspace.'));
    } finally {
      setLoadingUserData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    let subscription: { unsubscribe: () => void } | null = null;

    const bootstrap = async () => {
      // Inspect URL search/hash for OAuth or recovery errors / recovery links before Supabase clears hash
      const searchParams = new URLSearchParams(window.location.search);
      const hashStr = window.location.hash.startsWith('#')
        ? window.location.hash.slice(1)
        : window.location.hash;
      const hashParams = new URLSearchParams(hashStr);

      const urlError =
        searchParams.get('error_description') ||
        hashParams.get('error_description') ||
        searchParams.get('error_code') ||
        hashParams.get('error_code') ||
        searchParams.get('error') ||
        hashParams.get('error');

      const urlType = hashParams.get('type') || searchParams.get('type');
      const hasOAuthOrRecoveryToken = Boolean(
        hashParams.get('access_token') || searchParams.get('code') || urlType === 'recovery'
      );

      if (urlError) {
        setAuthNotice(mapSupabaseAuthError(urlError));
        setRoute({ view: 'auth', authTab: urlType === 'recovery' ? 'forgot' : 'signin' });
        window.history.replaceState({}, document.title, window.location.pathname);
      } else if (urlType === 'recovery') {
        setPasswordRecoveryMode(true);
        setRoute({ view: 'auth' });
      }

      const client = await initSupabaseClient();
      if (!active) return;

      const cfgErr = getSupabaseConfigError();
      setSupabaseConfigError(cfgErr);

      if (!client) {
        setSupabaseConfigured(false);
        setAuthReady(true);
        return;
      }

      setSupabaseConfigured(true);

      try {
        const { data, error } = await client.auth.getSession();
        if (error) {
          setAuthNotice(mapSupabaseAuthError(error));
        }
        if (active && data.session) {
          setSession(data.session);
          setUser(data.session.user);
          await loadUserWorkspace(data.session.user);
          if (hasOAuthOrRecoveryToken && urlType !== 'recovery') {
            setRoute({ view: 'dashboard' });
          }
        }
        if (hasOAuthOrRecoveryToken || searchParams.has('code')) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      } catch (err) {
        if (active) setAuthNotice(mapSupabaseAuthError(err));
      } finally {
        if (active) setAuthReady(true);
      }

      const { data: authListener } = client.auth.onAuthStateChange(async (event, nextSession) => {
        if (!active) return;

        setSession(nextSession);
        setUser(nextSession?.user ?? null);

        if (event === 'PASSWORD_RECOVERY') {
          setPasswordRecoveryMode(true);
          setRoute({ view: 'auth' });
          return;
        }

        if (event === 'SIGNED_OUT') {
          setProfile(null);
          setMeasurements(DEFAULT_MEASUREMENTS);
          setMeasurementUpdatedAt(null);
          setMeasurementHistory([]);
          setFitFeedbackHistory([]);
          setSavedProducts([]);
          setWardrobePassport([]);
          setRecommendations([]);
          setSizeComparisonHistory([]);
          setFashionProfile(null);
          setSavedOutfits([]);
          setStylingHistory([]);
          setStyleFeedback([]);
          setPriceWatchlists([]);
          setPriceHistory([]);
          setShoppingAlerts([]);
          setShoppingCollections([]);
          setRecentlyViewedProducts([]);
          setRecentlyViewedIds([]);
          setProductComparisonSnapshots([]);
          setReadNotificationKeys([]);
          setSupportNotifications([]);
          setPendingVerificationEmail(null);
          setPasswordRecoveryMode(false);
          setIsNewRegistrationOnboarding(false);
          if (PROTECTED_VIEWS.includes(currentViewRef.current)) {
            setRoute({ view: 'landing' });
          }
          return;
        }

        if (nextSession?.user) {
          await loadUserWorkspace(nextSession.user);

          if (event === 'SIGNED_IN' && nextSession.user.email_confirmed_at) {
            if (justRegisteredRef.current) {
              justRegisteredRef.current = false;
              setIsNewRegistrationOnboarding(true);
              setRoute({ view: 'measurements' });
            } else if (currentViewRef.current === 'auth') {
              setIsNewRegistrationOnboarding(false);
              setRoute({ view: 'dashboard' });
            }
          }
        }
      });

      subscription = authListener.subscription;
    };

    void bootstrap();

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [loadUserWorkspace]);

  const refreshIntegrations = useCallback(async () => {
    try {
      const [shopRes, overridesRes, settingsRes] = await Promise.all([
        fetch('/api/shopping/products'),
        fetch('/api/catalog/overrides'),
        fetch('/api/settings/public'),
      ]);
      if (shopRes.ok) {
        const data = (await shopRes.json()) as {
          products?: Product[];
          retailers?: RetailerIntegrationInfo[];
          integrations?: ShoppingIntegrationHealth[];
        };
        if (Array.isArray(data.products)) {
          setServerProducts(data.products);
        }
        if (Array.isArray(data.retailers) && data.retailers.length > 0) {
          setRetailerStatuses(data.retailers);
        }
        if (Array.isArray(data.integrations)) {
          setIntegrations(data.integrations);
        }
      }
      if (overridesRes.ok) {
        const ovData = (await overridesRes.json()) as {
          overrides?: CatalogOverrideEntry[];
        };
        if (Array.isArray(ovData.overrides)) {
          setCatalogOverrides(ovData.overrides);
        }
      }
      if (settingsRes.ok) {
        const stData = (await settingsRes.json()) as {
          settings?: PlatformSettingsConfig;
        };
        if (stData.settings) {
          setPublicSettings(stData.settings);
        }
      }
    } catch {
      // Offline fallback keeps integrations gracefully disabled without blocking
    }
  }, []);

  // Load optional live shopping products, admin catalog overrides, & integration statuses from server
  useEffect(() => {
    void refreshIntegrations();
  }, [refreshIntegrations]);

  // Supabase Realtime: keep FIT DNA, Fit Memory, Size Intelligence & AI Assistant live across tabs/devices
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || !user || !emailVerified) return;

    let debounceTimer: number | null = null;
    const scheduleRefresh = () => {
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        void loadUserWorkspace(user);
      }, 350);
    };

    const userId = user.id;
    const channel = supabase
      .channel(`fitora-user-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'body_measurements', filter: `user_id=eq.${userId}` },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'fit_feedback', filter: `user_id=eq.${userId}` },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'recommendation_history', filter: `user_id=eq.${userId}` },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'size_comparison_history', filter: `user_id=eq.${userId}` },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'styling_history', filter: `user_id=eq.${userId}` },
        scheduleRefresh
      )
      .subscribe();

    return () => {
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      void supabase.removeChannel(channel);
    };
  }, [user, emailVerified, loadUserWorkspace]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        throw new Error(
          'Supabase credentials are not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment secrets.'
        );
      }
      setAuthNotice(null);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        const friendly = mapSupabaseAuthError(error);
        if (error.message.toLowerCase().includes('email not confirmed')) {
          setPendingVerificationEmail(email.trim());
        }
        throw new Error(friendly);
      }

      if (data.user && !data.user.email_confirmed_at) {
        setPendingVerificationEmail(data.user.email ?? email.trim());
        return;
      }

      if (data.user) {
        await loadUserWorkspace(data.user);
        if (justRegisteredRef.current) {
          justRegisteredRef.current = false;
          setIsNewRegistrationOnboarding(true);
          setRoute({ view: 'measurements' });
        } else {
          setIsNewRegistrationOnboarding(false);
          setRoute({ view: 'dashboard' });
        }
      }
    },
    [loadUserWorkspace]
  );

  const signInWithGoogle = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error(
        'Supabase credentials are not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment secrets.'
      );
    }
    setAuthNotice(null);

    const redirectTo = window.location.origin;
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: true,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });

    if (error) {
      throw new Error(mapSupabaseAuthError(error));
    }

    if (!data?.url) {
      throw new Error('Unable to build Google authentication URL.');
    }

    if (window.self === window.top) {
      window.location.assign(data.url);
      return {};
    }

    try {
      window.top?.location.assign(data.url);
      return {};
    } catch {
      // Cross-origin iframe (such as embedded preview) blocks navigating parent frame directly
      return { redirectUrl: data.url, iframeExternalLinkRequired: true };
    }
  }, []);

  const signUpWithEmail = useCallback(
    async (email: string, password: string, fullName: string) => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        throw new Error(
          'Supabase credentials are not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment secrets.'
        );
      }

      setAuthNotice(null);
      const cleanEmail = email.trim();
      const cleanName = fullName.trim().slice(0, 100);

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: cleanName },
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) {
        throw new Error(mapSupabaseAuthError(error));
      }

      // Supabase returns empty identities array when email already exists with confirmation enabled
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new Error(
          'An account with this email already exists. Please sign in or reset your password.'
        );
      }

      justRegisteredRef.current = true;

      if (data.session && data.user?.email_confirmed_at) {
        await loadUserWorkspace(data.user);
        setIsNewRegistrationOnboarding(true);
        setRoute({ view: 'measurements' });
        return { needsEmailVerification: false };
      }

      setPendingVerificationEmail(cleanEmail);
      return { needsEmailVerification: true };
    },
    [loadUserWorkspace]
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase is not configured yet.');
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    });
    if (error) throw new Error(mapSupabaseAuthError(error));
  }, []);

  const updateUserPassword = useCallback(async (newPassword: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase is not configured yet.');
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(mapSupabaseAuthError(error));
    setPasswordRecoveryMode(false);
    setRoute({ view: 'dashboard' });
  }, []);

  const resendVerificationEmail = useCallback(
    async (explicitEmail?: string) => {
      const supabase = getSupabaseClient();
      if (!supabase) throw new Error('Supabase is not configured yet.');
      const targetEmail = explicitEmail || pendingVerificationEmail || user?.email;
      if (!targetEmail) throw new Error('No email address available to resend verification.');
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) throw new Error(mapSupabaseAuthError(error));
    },
    [pendingVerificationEmail, user?.email]
  );

  const refreshVerificationStatus = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return false;
    setUser(data.user);
    if (data.user.email_confirmed_at) {
      setPendingVerificationEmail(null);
      await loadUserWorkspace(data.user);
      if (justRegisteredRef.current) {
        justRegisteredRef.current = false;
        setIsNewRegistrationOnboarding(true);
        setRoute({ view: 'measurements' });
      } else {
        setRoute({ view: 'dashboard' });
      }
      return true;
    }
    return false;
  }, [loadUserWorkspace]);

  const signOutUser = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setProfile(null);
    setMeasurements(DEFAULT_MEASUREMENTS);
    setMeasurementUpdatedAt(null);
    setMeasurementHistory([]);
    setFitFeedbackHistory([]);
    setSavedProducts([]);
    setWardrobePassport([]);
    setRecommendations([]);
    setSizeComparisonHistory([]);
    setFashionProfile(null);
    setSavedOutfits([]);
    setStylingHistory([]);
    setStyleFeedback([]);
    setPriceWatchlists([]);
    setPriceHistory([]);
    setShoppingAlerts([]);
    setShoppingCollections([]);
    setRecentlyViewedProducts([]);
    setRecentlyViewedIds([]);
    setProductComparisonSnapshots([]);
    setReadNotificationKeys([]);
    setSupportNotifications([]);
    setPendingVerificationEmail(null);
    setPasswordRecoveryMode(false);
    setIsNewRegistrationOnboarding(false);
    setRoute({ view: 'landing' });
  }, []);

  const exportUserPrivacyData = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      platform: 'FITORA — Your Fit. Every Brand.',
      account: {
        uid: user?.id ?? null,
        email: profile?.email ?? user?.email ?? null,
        fullName: profile?.fullName ?? profile?.displayName ?? null,
        preferredUnit: profile?.preferredUnit ?? measurements.unit,
        fitPreference: profile?.fitPreference ?? 'Regular',
        genderFocus: profile?.genderFocus ?? 'All',
        fitDnaCode: profile?.fitDnaCode ?? null,
      },
      bodyMeasurements: measurements,
      measurementHistory,
      fitFeedbackHistory,
      wardrobePassport,
      recommendations,
      sizeComparisonHistory,
      fashionProfile,
      savedOutfits,
      stylingHistory,
      savedProducts,
      priceWatchlists,
      shoppingAlerts,
      shoppingCollections,
      recentlyViewedProducts,
      productComparisonSnapshots,
    };
    return JSON.stringify(payload, null, 2);
  }, [
    user?.id,
    user?.email,
    profile,
    measurements,
    measurementHistory,
    fitFeedbackHistory,
    wardrobePassport,
    recommendations,
    sizeComparisonHistory,
    fashionProfile,
    savedOutfits,
    stylingHistory,
    savedProducts,
    priceWatchlists,
    shoppingAlerts,
    shoppingCollections,
    recentlyViewedProducts,
    productComparisonSnapshots,
  ]);

  const deleteUserAccount = useCallback(
    async (confirmationText: string) => {
      if (!user || !session?.access_token) {
        throw new Error('Verified sign-in is required to delete your account.');
      }
      if (confirmationText.trim() !== 'DELETE') {
        throw new Error('Type DELETE in uppercase to confirm account deletion.');
      }

      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ confirmation: 'DELETE' }),
      });

      const body = (await res.json()) as {
        dataPurged?: boolean;
        authRecordDeleted?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(body.error || 'Unable to process account deletion request.');
      }

      try {
        window.localStorage.removeItem(`fitora_read_notifications_${user.id}`);
        window.localStorage.removeItem('fitora_recent_searches');
      } catch {
        // ignore storage errors
      }

      await signOutUser();

      return {
        dataPurged: Boolean(body.dataPurged),
        authRecordDeleted: Boolean(body.authRecordDeleted),
        message:
          body.message ||
          'Your FITORA data has been removed and your session has been signed out.',
      };
    },
    [user, session?.access_token, signOutUser]
  );

  const saveProfilePreferences = useCallback(
    async (updates: {
      displayName: string;
      preferredUnit: MeasurementUnit;
      fitPreference: FitPreference;
      genderFocus: GenderFocus;
    }) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) {
        throw new Error('Verified sign-in is required to update your profile.');
      }

      const cleanName = updates.displayName.trim().slice(0, 100);
      if (!cleanName) throw new Error('Full name cannot be empty.');

      const { data, error } = await supabase
        .from('user_profiles')
        .update({
          full_name: cleanName,
          preferred_unit: updates.preferredUnit,
          fit_preference: updates.fitPreference,
          gender_focus: updates.genderFocus,
        })
        .eq('id', user.id)
        .select('*')
        .single();

      if (error) {
        throw new Error(mapSupabaseDbError(error));
      }

      setProfile({
        uid: data.id,
        email: data.email,
        displayName: data.full_name,
        fullName: data.full_name,
        fitDnaCode:
          typeof data.fit_dna_code === 'string' && data.fit_dna_code.trim()
            ? data.fit_dna_code
            : deriveFallbackFitDnaId(user.id),
        preferredUnit: data.preferred_unit === 'in' ? 'in' : 'cm',
        fitPreference: data.fit_preference as FitPreference,
        genderFocus: data.gender_focus as GenderFocus,
        role: data.role === 'admin' ? 'admin' : 'user',
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      });
    },
    [user, emailVerified]
  );

  const saveBodyMeasurements = useCallback(
    async (next: BodyMeasurementInput, note?: string) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) {
        throw new Error('Verified sign-in is required to save measurements.');
      }

      const category: MeasurementCategory =
        next.measurementCategory === 'Mens' ||
        next.measurementCategory === 'Footwear' ||
        next.measurementCategory === 'Womens'
          ? next.measurementCategory
          : 'Womens';

      const effectiveChest = next.chestCm ?? next.bustCm ?? null;
      const effectiveBust = next.bustCm ?? next.chestCm ?? null;
      const normalizedNext: BodyMeasurementInput = {
        ...next,
        measurementCategory: category,
        chestCm: effectiveChest,
        bustCm: effectiveBust,
      };

      const basePayload = {
        user_id: user.id,
        height: normalizedNext.heightCm ?? null,
        weight: normalizedNext.weightKg ?? null,
        chest: effectiveChest,
        waist: normalizedNext.waistCm ?? null,
        hips: normalizedNext.hipsCm ?? null,
        shoulder: normalizedNext.shoulderCm ?? null,
        inseam: normalizedNext.inseamCm ?? null,
        measurement_unit: normalizedNext.unit,
      };

      const midPayload = {
        ...basePayload,
        foot_length: normalizedNext.footLengthCm ?? null,
        sleeve_length: normalizedNext.sleeveLengthCm ?? null,
      };

      const fullPayload = {
        ...midPayload,
        measurement_category: category,
        bust: effectiveBust,
        underbust: normalizedNext.underbustCm ?? null,
        neck: normalizedNext.neckCm ?? null,
        arm_circumference: normalizedNext.armCircumferenceCm ?? null,
        thigh: normalizedNext.thighCm ?? null,
        foot_width: normalizedNext.footWidthCm ?? null,
      };

      let { data, error } = await supabase
        .from('body_measurements')
        .upsert(fullPayload, { onConflict: 'user_id' })
        .select('*')
        .single();

      if (error && isMissingColumnOrSchemaError(error)) {
        const retryMid = await supabase
          .from('body_measurements')
          .upsert(midPayload, { onConflict: 'user_id' })
          .select('*')
          .single();
        data = retryMid.data;
        error = retryMid.error;
      }

      if (error && isMissingColumnOrSchemaError(error)) {
        const retryBase = await supabase
          .from('body_measurements')
          .upsert(basePayload, { onConflict: 'user_id' })
          .select('*')
          .single();
        data = retryBase.data;
        error = retryBase.error;
      }

      if (error || !data) {
        throw new Error(
          extractReadableError(
            error,
            'Unable to save your body measurements. Please check your entries and try again.'
          )
        );
      }

      const cleanNote = (note || `Updated ${category} measurement profile`).trim().slice(0, 200);

      // Append snapshot to measurement_history (graceful if migration pending)
      const histBase = {
        user_id: user.id,
        height: normalizedNext.heightCm ?? null,
        weight: normalizedNext.weightKg ?? null,
        chest: effectiveChest,
        waist: normalizedNext.waistCm ?? null,
        hips: normalizedNext.hipsCm ?? null,
        shoulder: normalizedNext.shoulderCm ?? null,
        inseam: normalizedNext.inseamCm ?? null,
        measurement_unit: normalizedNext.unit,
        note: cleanNote,
      };

      const histMid = {
        ...histBase,
        foot_length: normalizedNext.footLengthCm ?? null,
        sleeve_length: normalizedNext.sleeveLengthCm ?? null,
      };

      const histFull = {
        ...histMid,
        measurement_category: category,
        bust: effectiveBust,
        underbust: normalizedNext.underbustCm ?? null,
        neck: normalizedNext.neckCm ?? null,
        arm_circumference: normalizedNext.armCircumferenceCm ?? null,
        thigh: normalizedNext.thighCm ?? null,
        foot_width: normalizedNext.footWidthCm ?? null,
      };

      let { data: histInserted, error: histInsertErr } = await supabase
        .from('measurement_history')
        .insert(histFull)
        .select('*')
        .single();

      if (histInsertErr && isMissingColumnOrSchemaError(histInsertErr)) {
        const histRetryMid = await supabase
          .from('measurement_history')
          .insert(histMid)
          .select('*')
          .single();
        histInserted = histRetryMid.data;
        histInsertErr = histRetryMid.error;
      }

      if (histInsertErr && isMissingColumnOrSchemaError(histInsertErr)) {
        const histRetryBase = await supabase
          .from('measurement_history')
          .insert(histBase)
          .select('*')
          .single();
        histInserted = histRetryBase.data;
        histInsertErr = histRetryBase.error;
      }

      if (!histInsertErr && histInserted) {
        setMeasurementHistory((prev) => [
          {
            id: histInserted.id,
            userId: histInserted.user_id,
            unit: histInserted.measurement_unit === 'in' ? 'in' : 'cm',
            measurementCategory: category,
            heightCm: histInserted.height !== null ? Number(histInserted.height) : null,
            weightKg: histInserted.weight !== null ? Number(histInserted.weight) : null,
            chestCm: histInserted.chest !== null ? Number(histInserted.chest) : null,
            bustCm:
              histInserted.bust !== undefined && histInserted.bust !== null
                ? Number(histInserted.bust)
                : normalizedNext.bustCm ?? null,
            underbustCm:
              histInserted.underbust !== undefined && histInserted.underbust !== null
                ? Number(histInserted.underbust)
                : normalizedNext.underbustCm ?? null,
            waistCm: histInserted.waist !== null ? Number(histInserted.waist) : null,
            hipsCm: histInserted.hips !== null ? Number(histInserted.hips) : null,
            shoulderCm: histInserted.shoulder !== null ? Number(histInserted.shoulder) : null,
            neckCm:
              histInserted.neck !== undefined && histInserted.neck !== null
                ? Number(histInserted.neck)
                : normalizedNext.neckCm ?? null,
            sleeveLengthCm:
              histInserted.sleeve_length !== undefined && histInserted.sleeve_length !== null
                ? Number(histInserted.sleeve_length)
                : null,
            armCircumferenceCm:
              histInserted.arm_circumference !== undefined && histInserted.arm_circumference !== null
                ? Number(histInserted.arm_circumference)
                : normalizedNext.armCircumferenceCm ?? null,
            inseamCm: histInserted.inseam !== null ? Number(histInserted.inseam) : null,
            thighCm:
              histInserted.thigh !== undefined && histInserted.thigh !== null
                ? Number(histInserted.thigh)
                : normalizedNext.thighCm ?? null,
            footLengthCm:
              histInserted.foot_length !== undefined && histInserted.foot_length !== null
                ? Number(histInserted.foot_length)
                : null,
            footWidthCm:
              histInserted.foot_width !== undefined && histInserted.foot_width !== null
                ? Number(histInserted.foot_width)
                : normalizedNext.footWidthCm ?? null,
            note: histInserted.note ?? '',
            recordedAt: histInserted.recorded_at,
          },
          ...prev,
        ]);
      }

      setMeasurements(normalizedNext);
      setMeasurementUpdatedAt(data.updated_at || new Date().toISOString());
      setIsNewRegistrationOnboarding(false);
    },
    [user, emailVerified]
  );

  const deleteMeasurementProfile = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase || !user || !emailVerified) {
      throw new Error('Verified sign-in is required to delete your measurement profile.');
    }

    const { error } = await supabase
      .from('body_measurements')
      .delete()
      .eq('user_id', user.id);

    if (error) {
      throw new Error(
        extractReadableError(error, 'Unable to delete your measurement profile right now.')
      );
    }

    setMeasurements({
      ...DEFAULT_MEASUREMENTS,
      unit: measurements.unit,
      measurementCategory: measurements.measurementCategory || 'Womens',
    });
    setMeasurementUpdatedAt(null);
  }, [user, emailVerified, measurements.unit, measurements.measurementCategory]);

  const deleteMeasurementHistoryEntry = useCallback(
    async (id: string) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) return;
      const { error } = await supabase
        .from('measurement_history')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw new Error(extractReadableError(error));
      setMeasurementHistory((prev) => prev.filter((item) => item.id !== id));
    },
    [user, emailVerified]
  );

  const updateGuestMeasurements = useCallback((next: BodyMeasurementInput) => {
    setMeasurements(next);
  }, []);

  const toggleSaveProduct = useCallback(
    async (product: Product, recommendedSize: string) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) return false;

      const existing = savedProducts.find((s) => s.productId === product.id);
      if (existing) {
        const { error } = await supabase
          .from('saved_products')
          .delete()
          .eq('id', existing.id)
          .eq('user_id', user.id);
        if (error) throw new Error(mapSupabaseDbError(error));
        setSavedProducts((prev) => prev.filter((s) => s.id !== existing.id));
        return false;
      }

      const safeUrl = isSafeExternalUrl(product.officialUrl)
        ? product.officialUrl
        : 'https://www.fitora.app';

      const { data, error } = await supabase
        .from('saved_products')
        .insert({
          user_id: user.id,
          product_id: product.id,
          product_name: product.name.slice(0, 200),
          brand_name: product.brandName.slice(0, 120),
          platform_name: product.platformName.slice(0, 120),
          official_url: safeUrl,
          price_display: product.priceDisplay.slice(0, 60),
          recommended_size: (recommendedSize || 'See Chart').slice(0, 40),
        })
        .select('*')
        .single();

      if (error) throw new Error(mapSupabaseDbError(error));

      setSavedProducts((prev) => [
        {
          id: data.id,
          uid: data.user_id,
          productId: data.product_id,
          productName: data.product_name,
          brandName: data.brand_name,
          platformName: data.platform_name,
          officialUrl: data.official_url,
          priceDisplay: data.price_display,
          recommendedSize: data.recommended_size,
          createdAt: data.created_at,
        },
        ...prev,
      ]);
      return true;
    },
    [user, emailVerified, savedProducts]
  );

  const toggleSaveGuide = useCallback(
    async (guide: FitDiscoveryGuide, recommendedSize: string) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) return false;

      const existing = savedProducts.find((s) => s.productId === guide.id);
      if (existing) {
        const { error } = await supabase
          .from('saved_products')
          .delete()
          .eq('id', existing.id)
          .eq('user_id', user.id);
        if (error) throw new Error(mapSupabaseDbError(error));
        setSavedProducts((prev) => prev.filter((s) => s.id !== existing.id));
        return false;
      }

      const primaryStore = guide.retailers[0];
      const targetUrl = isSafeExternalUrl(primaryStore?.searchUrl)
        ? primaryStore.searchUrl
        : isSafeExternalUrl(guide.officialUrl)
        ? guide.officialUrl
        : 'https://www.fitora.app';

      const { data, error } = await supabase
        .from('saved_products')
        .insert({
          user_id: user.id,
          product_id: guide.id,
          product_name: `${guide.brandName} · ${guide.category}`.slice(0, 200),
          brand_name: guide.brandName.slice(0, 120),
          platform_name: (primaryStore?.platformName || `${guide.brandName} Official`).slice(0, 120),
          official_url: targetUrl,
          price_display: 'Check live store',
          recommended_size: (recommendedSize || 'See Chart').slice(0, 40),
        })
        .select('*')
        .single();

      if (error) throw new Error(mapSupabaseDbError(error));

      setSavedProducts((prev) => [
        {
          id: data.id,
          uid: data.user_id,
          productId: data.product_id,
          productName: data.product_name,
          brandId: guide.brandId,
          brandName: data.brand_name,
          platformName: data.platform_name,
          category: guide.category,
          officialUrl: data.official_url,
          priceDisplay: data.price_display,
          recommendedSize: data.recommended_size,
          notes: typeof data.notes === 'string' ? data.notes : '',
          createdAt: data.created_at,
        },
        ...prev,
      ]);
      return true;
    },
    [user, emailVerified, savedProducts]
  );

  const updateSavedProductNote = useCallback(
    async (savedRowId: string, notes: string) => {
      const cleanNote = notes.trim().slice(0, 400);
      setSavedProducts((prev) =>
        prev.map((s) => (s.id === savedRowId ? { ...s, notes: cleanNote } : s))
      );
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) return;
      const { error } = await supabase
        .from('saved_products')
        .update({ notes: cleanNote })
        .eq('id', savedRowId)
        .eq('user_id', user.id);
      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (!msg.includes('does not exist') && !msg.includes('schema cache') && !msg.includes('column')) {
          throw new Error(mapSupabaseDbError(error));
        }
      }
    },
    [user, emailVerified]
  );

  const removeSavedProduct = useCallback(
    async (savedRowId: string) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) return;
      const { error } = await supabase
        .from('saved_products')
        .delete()
        .eq('id', savedRowId)
        .eq('user_id', user.id);
      if (error) throw new Error(mapSupabaseDbError(error));
      setSavedProducts((prev) => prev.filter((s) => s.id !== savedRowId));
    },
    [user, emailVerified]
  );

  const submitProductFitFeedback = useCallback(
    async (input: {
      brandId: string;
      brandName: string;
      category: string;
      productId?: string;
      productName?: string;
      recommendationId?: string;
      rating?: number | null;
      fitIssueDetail?: string;
      recommendedSize: string;
      wornSize: string;
      feedbackType: FitFeedbackType;
      notes?: string;
    }) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) {
        throw new Error('Verified sign-in is required to submit fit feedback.');
      }

      const basePayload = {
        user_id: user.id,
        brand_id: input.brandId,
        brand_name: input.brandName.slice(0, 120),
        category: input.category.slice(0, 80),
        product_id: input.productId ?? null,
        product_name: input.productName ? input.productName.slice(0, 200) : null,
        recommended_size: (input.recommendedSize || 'See Chart').slice(0, 40),
        worn_size: input.wornSize.trim().slice(0, 40),
        feedback_type: input.feedbackType,
        notes: (input.notes || '').trim().slice(0, 400),
      };

      const extendedPayload = {
        ...basePayload,
        recommendation_id: input.recommendationId ? input.recommendationId.slice(0, 80) : null,
        rating:
          typeof input.rating === 'number' && input.rating >= 1 && input.rating <= 5
            ? input.rating
            : null,
        fit_issue_detail: (input.fitIssueDetail || '').trim().slice(0, 240),
      };

      let result = await supabase
        .from('fit_feedback')
        .insert(extendedPayload)
        .select('*')
        .single();

      // Fallback cleanly if migration 011 extended columns are pending
      if (result.error && result.error.message.toLowerCase().includes('column')) {
        result = await supabase.from('fit_feedback').insert(basePayload).select('*').single();
      }

      const { data, error } = result;
      if (error || !data) throw new Error(mapSupabaseDbError(error));

      setFitFeedbackHistory((prev) => [
        {
          id: data.id,
          userId: data.user_id,
          brandId: data.brand_id,
          brandName: data.brand_name,
          category: data.category,
          productId: data.product_id ?? undefined,
          productName: data.product_name ?? undefined,
          recommendationId:
            typeof data.recommendation_id === 'string' ? data.recommendation_id : input.recommendationId,
          rating: typeof data.rating === 'number' ? data.rating : input.rating ?? null,
          fitIssueDetail:
            typeof data.fit_issue_detail === 'string'
              ? data.fit_issue_detail
              : input.fitIssueDetail,
          recommendedSize: data.recommended_size,
          wornSize: data.worn_size,
          feedbackType: data.feedback_type as FitFeedbackType,
          notes: data.notes ?? '',
          createdAt: data.created_at,
        },
        ...prev,
      ]);
    },
    [user, emailVerified]
  );

  const updateFitFeedback = useCallback(
    async (
      id: string,
      updates: {
        brandId?: string;
        brandName?: string;
        category?: string;
        productName?: string;
        wornSize?: string;
        recommendedSize?: string;
        feedbackType?: FitFeedbackType;
        notes?: string;
      }
    ) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) {
        throw new Error('Verified sign-in is required to edit fit feedback.');
      }

      const payload: Record<string, unknown> = {};
      if (updates.brandId !== undefined) payload.brand_id = updates.brandId;
      if (updates.brandName !== undefined) payload.brand_name = updates.brandName.trim().slice(0, 120);
      if (updates.category !== undefined) payload.category = updates.category.trim().slice(0, 80);
      if (updates.productName !== undefined) {
        payload.product_name = updates.productName.trim() ? updates.productName.trim().slice(0, 200) : null;
      }
      if (updates.wornSize !== undefined) payload.worn_size = updates.wornSize.trim().slice(0, 40);
      if (updates.recommendedSize !== undefined) {
        payload.recommended_size = updates.recommendedSize.trim().slice(0, 40);
      }
      if (updates.feedbackType !== undefined) payload.feedback_type = updates.feedbackType;
      if (updates.notes !== undefined) payload.notes = updates.notes.trim().slice(0, 400);

      const { data, error } = await supabase
        .from('fit_feedback')
        .update(payload)
        .eq('id', id)
        .eq('user_id', user.id)
        .select('*')
        .single();

      if (error || !data) {
        throw new Error(mapSupabaseDbError(error));
      }

      setFitFeedbackHistory((prev) =>
        prev.map((row) =>
          row.id === id
            ? {
                ...row,
                brandId: data.brand_id,
                brandName: data.brand_name,
                category: data.category,
                productName: data.product_name ?? undefined,
                recommendedSize: data.recommended_size,
                wornSize: data.worn_size,
                feedbackType: data.feedback_type as FitFeedbackType,
                notes: data.notes ?? '',
              }
            : row
        )
      );
    },
    [user, emailVerified]
  );

  const deleteFitFeedback = useCallback(
    async (id: string) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) {
        throw new Error('Verified sign-in is required to delete fit feedback.');
      }

      const { error } = await supabase
        .from('fit_feedback')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) {
        throw new Error(mapSupabaseDbError(error));
      }

      setFitFeedbackHistory((prev) => prev.filter((row) => row.id !== id));
    },
    [user, emailVerified]
  );

  const addToWardrobePassport = useCallback(
    async (input: {
      brandId: string;
      brandName: string;
      platformName?: string;
      category: string;
      productName: string;
      sizeWorn: string;
      fitOutcome: FitFeedbackType;
      officialUrl?: string;
      notes?: string;
      purchasedAt?: string;
      recommendedSize?: string;
      productId?: string;
    }) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) {
        throw new Error('Verified sign-in is required to record Wardrobe Passport entries.');
      }

      const safeUrl = isSafeExternalUrl(input.officialUrl) ? input.officialUrl : '';
      const cleanDate =
        input.purchasedAt && /^\d{4}-\d{2}-\d{2}$/.test(input.purchasedAt)
          ? input.purchasedAt
          : new Date().toISOString().slice(0, 10);

      const { data, error } = await supabase
        .from('wardrobe_passport')
        .insert({
          user_id: user.id,
          brand_id: input.brandId,
          brand_name: input.brandName.slice(0, 120),
          platform_name: (input.platformName || '').slice(0, 120),
          category: input.category.slice(0, 80),
          product_name: input.productName.trim().slice(0, 200),
          size_worn: input.sizeWorn.trim().slice(0, 40),
          fit_outcome: input.fitOutcome,
          official_url: safeUrl,
          notes: (input.notes || '').trim().slice(0, 400),
          purchased_at: cleanDate,
        })
        .select('*')
        .single();

      if (error) throw new Error(mapSupabaseDbError(error));

      setWardrobePassport((prev) => [
        {
          id: data.id,
          userId: data.user_id,
          brandId: data.brand_id,
          brandName: data.brand_name,
          platformName: data.platform_name ?? '',
          category: data.category,
          productName: data.product_name,
          sizeWorn: data.size_worn,
          fitOutcome: data.fit_outcome as FitFeedbackType,
          officialUrl: data.official_url ?? '',
          notes: data.notes ?? '',
          purchasedAt: data.purchased_at,
          createdAt: data.created_at,
        },
        ...prev,
      ]);

      // Also record post-purchase fit feedback so size intelligence refines for this brand/category
      await submitProductFitFeedback({
        brandId: input.brandId,
        brandName: input.brandName,
        category: input.category,
        productId: input.productId,
        productName: input.productName,
        recommendedSize: input.recommendedSize || input.sizeWorn,
        wornSize: input.sizeWorn,
        feedbackType: input.fitOutcome,
        notes: input.notes,
      });
    },
    [user, emailVerified, submitProductFitFeedback]
  );

  const updateWardrobeEntry = useCallback(
    async (
      id: string,
      updates: {
        sizeWorn?: string;
        fitOutcome?: FitFeedbackType;
        notes?: string;
        purchasedAt?: string;
      }
    ) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) {
        throw new Error('Verified sign-in is required to update Wardrobe entries.');
      }

      const patch: Record<string, unknown> = {};
      if (typeof updates.sizeWorn === 'string' && updates.sizeWorn.trim()) {
        patch.size_worn = updates.sizeWorn.trim().slice(0, 40);
      }
      if (updates.fitOutcome) {
        patch.fit_outcome = updates.fitOutcome;
      }
      if (typeof updates.notes === 'string') {
        patch.notes = updates.notes.trim().slice(0, 400);
      }
      if (updates.purchasedAt && /^\d{4}-\d{2}-\d{2}$/.test(updates.purchasedAt)) {
        patch.purchased_at = updates.purchasedAt;
      }

      const { data, error } = await supabase
        .from('wardrobe_passport')
        .update(patch)
        .eq('id', id)
        .eq('user_id', user.id)
        .select('*')
        .single();

      if (error) throw new Error(mapSupabaseDbError(error));

      setWardrobePassport((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                sizeWorn: data.size_worn,
                fitOutcome: data.fit_outcome as FitFeedbackType,
                notes: data.notes ?? '',
                purchasedAt: data.purchased_at,
              }
            : item
        )
      );
    },
    [user, emailVerified]
  );

  const removeWardrobeEntry = useCallback(
    async (id: string) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) return;
      const { error } = await supabase
        .from('wardrobe_passport')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw new Error(mapSupabaseDbError(error));
      setWardrobePassport((prev) => prev.filter((item) => item.id !== id));
    },
    [user, emailVerified]
  );

  const toggleCompareProduct = useCallback((productId: string) => {
    setCompareProductIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), productId];
      }
      return [...prev, productId];
    });
  }, []);

  const setCompareProducts = useCallback((ids: string[]) => {
    setCompareProductIds(Array.from(new Set(ids)).slice(0, 4));
  }, []);

  const clearCompareProducts = useCallback(() => {
    setCompareProductIds([]);
  }, []);

  const toggleCompareGuide = useCallback((guideId: string) => {
    setCompareGuideIds((prev) => {
      if (prev.includes(guideId)) {
        return prev.filter((id) => id !== guideId);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), guideId];
      }
      return [...prev, guideId];
    });
  }, []);

  const setCompareGuides = useCallback((ids: string[]) => {
    setCompareGuideIds(Array.from(new Set(ids)).slice(0, 4));
  }, []);

  const clearCompareGuides = useCallback(() => {
    setCompareGuideIds([]);
  }, []);

  const recordProductView = useCallback(
    async (
      productId: string,
      meta?: {
        productName?: string;
        brandName?: string;
        platformName?: string;
        category?: string;
        priceDisplay?: string;
        officialUrl?: string;
      }
    ) => {
      setRecentlyViewedIds((prev) =>
        [productId, ...prev.filter((id) => id !== productId)].slice(0, 12)
      );

      if (!meta?.productName) return;
      const nowIso = new Date().toISOString();
      const cleanUrl = isSafeExternalUrl(meta.officialUrl) ? meta.officialUrl! : '';
      const localItem: RecentlyViewedProductRecord = {
        id: `rv-${productId}`,
        userId: user?.id || 'guest',
        productId,
        productName: meta.productName.slice(0, 200),
        brandName: (meta.brandName || '').slice(0, 120),
        platformName: (meta.platformName || '').slice(0, 120),
        category: (meta.category || '').slice(0, 80),
        priceDisplay: (meta.priceDisplay || '').slice(0, 60),
        officialUrl: cleanUrl,
        viewedAt: nowIso,
        savedLocallyOnly: true,
      };
      setRecentlyViewedProducts((prev) =>
        [localItem, ...prev.filter((r) => r.productId !== productId)].slice(0, 20)
      );

      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) return;
      const { data, error } = await supabase
        .from('recently_viewed_products')
        .upsert(
          {
            user_id: user.id,
            product_id: productId,
            product_name: localItem.productName,
            brand_name: localItem.brandName || 'FITORA Brand',
            platform_name: localItem.platformName,
            category: localItem.category,
            price_display: localItem.priceDisplay,
            official_url: cleanUrl,
            viewed_at: nowIso,
          },
          { onConflict: 'user_id,product_id' }
        )
        .select('*')
        .single();

      if (!error && data) {
        setRecentlyViewedProducts((prev) => [
          {
            id: data.id,
            userId: data.user_id,
            productId: data.product_id,
            productName: data.product_name,
            brandName: data.brand_name,
            platformName: data.platform_name || '',
            category: data.category || '',
            priceDisplay: data.price_display || '',
            officialUrl: data.official_url || '',
            viewedAt: data.viewed_at,
            savedLocallyOnly: false,
          },
          ...prev.filter((r) => r.productId !== data.product_id),
        ].slice(0, 20));
      }
    },
    [user, emailVerified]
  );

  const recordSearchTerm = useCallback((term: string) => {
    const clean = term.trim().slice(0, 80);
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(
        0,
        12
      );
      try {
        window.localStorage.setItem('fitora_recent_searches', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const saveRecommendationRecord = useCallback(
    async (record: Omit<RecommendationRecord, 'id' | 'uid' | 'createdAt'>) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) return;

      const { data, error } = await supabase
        .from('recommendation_history')
        .insert({
          user_id: user.id,
          brand_id: record.brandId,
          brand_name: record.brandName.slice(0, 120),
          category: record.category.slice(0, 80),
          fit_preference: record.fitPreference,
          recommended_size: record.recommendedSize.slice(0, 40),
          alternative_size: (record.alternativeSize || '').slice(0, 40),
          confidence_pct: record.confidencePct,
          confidence_label: record.confidenceLabel.slice(0, 40),
          explanation: record.explanation.slice(0, 600),
          is_pinned: Boolean(record.isPinned),
        })
        .select('*')
        .single();

      if (error) throw new Error(mapSupabaseDbError(error));

      setRecommendations((prev) => [
        {
          id: data.id,
          uid: data.user_id,
          brandId: data.brand_id,
          brandName: data.brand_name,
          category: data.category,
          fitPreference: data.fit_preference as FitPreference,
          recommendedSize: data.recommended_size,
          alternativeSize: data.alternative_size,
          confidencePct: data.confidence_pct,
          confidenceLabel: data.confidence_label,
          explanation: data.explanation,
          isPinned: Boolean(data.is_pinned),
          createdAt: data.created_at,
        },
        ...prev,
      ]);
    },
    [user, emailVerified]
  );

  const togglePinRecommendation = useCallback(
    async (id: string, isPinned: boolean) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) return;
      const { error } = await supabase
        .from('recommendation_history')
        .update({ is_pinned: isPinned })
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw new Error(mapSupabaseDbError(error));
      setRecommendations((prev) => prev.map((r) => (r.id === id ? { ...r, isPinned } : r)));
    },
    [user, emailVerified]
  );

  const deleteRecommendationRecord = useCallback(
    async (id: string) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) return;
      const { error } = await supabase
        .from('recommendation_history')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw new Error(mapSupabaseDbError(error));
      setRecommendations((prev) => prev.filter((r) => r.id !== id));
    },
    [user, emailVerified]
  );

  const saveSizeComparisonHistory = useCallback(
    async (matrix: CrossBrandComparisonMatrix): Promise<SizeComparisonHistoryRecord> => {
      const selectedBrands = matrix.items.map((item) => ({
        brandId: item.brandId,
        brandName: item.brandName,
      }));
      const recommendedSizes: SizeComparisonHistoryRecord['recommendedSizes'] = {};
      const explanations: Record<string, string> = {};
      const dataSources: Record<string, string> = {};

      for (const item of matrix.items) {
        recommendedSizes[item.brandId] = {
          recommendedSize: item.recommendedSize,
          fitResult: item.fitResult,
          confidenceLabel: item.confidenceLabel,
          confidencePct: item.confidencePct,
          dataStatus: item.dataStatus,
        };
        explanations[item.brandId] = item.explanation;
        dataSources[item.brandId] = item.chartFitStandard
          ? `${item.dataStatus} · ${item.chartFitStandard}`
          : item.dataStatus;
      }

      const localEntry: SizeComparisonHistoryRecord = {
        id: `cmp-${Date.now()}`,
        userId: user?.id || 'guest',
        selectedCategory: matrix.categoryGroup,
        genderAgeGroup: matrix.genderAgeGroup,
        sizingSystem: matrix.sizingSystem,
        fitPreference: matrix.fitPreference,
        selectedBrands,
        recommendedSizes,
        measurementReferences: matrix.measurementsUsed,
        explanations,
        dataSources,
        createdAt: new Date().toISOString(),
        savedLocallyOnly: true,
      };

      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) {
        setSizeComparisonHistory((prev) => [localEntry, ...prev].slice(0, 40));
        return localEntry;
      }

      const { data, error } = await supabase
        .from('size_comparison_history')
        .insert({
          user_id: user.id,
          selected_category: matrix.categoryGroup,
          gender_age_group: matrix.genderAgeGroup,
          sizing_system: matrix.sizingSystem,
          fit_preference: matrix.fitPreference,
          selected_brands: selectedBrands,
          recommended_sizes: recommendedSizes,
          measurement_references: matrix.measurementsUsed,
          explanations,
          data_sources: dataSources,
        })
        .select('*')
        .single();

      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('does not exist') || msg.includes('schema cache')) {
          setSizeComparisonHistory((prev) => [localEntry, ...prev].slice(0, 40));
          return localEntry;
        }
        throw new Error(mapSupabaseDbError(error));
      }

      const savedRow: SizeComparisonHistoryRecord = {
        id: data.id,
        userId: data.user_id,
        selectedCategory: data.selected_category,
        genderAgeGroup: data.gender_age_group,
        sizingSystem: data.sizing_system,
        fitPreference: data.fit_preference,
        selectedBrands: Array.isArray(data.selected_brands) ? data.selected_brands : selectedBrands,
        recommendedSizes: data.recommended_sizes || recommendedSizes,
        measurementReferences: data.measurement_references || matrix.measurementsUsed,
        explanations: data.explanations || explanations,
        dataSources: data.data_sources || dataSources,
        createdAt: data.created_at,
        savedLocallyOnly: false,
      };

      setSizeComparisonHistory((prev) => [savedRow, ...prev].slice(0, 40));
      return savedRow;
    },
    [user, emailVerified]
  );

  const deleteSizeComparisonHistory = useCallback(
    async (id: string) => {
      const target = sizeComparisonHistory.find((entry) => entry.id === id);
      if (target?.savedLocallyOnly || !user || !emailVerified) {
        setSizeComparisonHistory((prev) => prev.filter((entry) => entry.id !== id));
        return;
      }
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const { error } = await supabase
        .from('size_comparison_history')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (!msg.includes('does not exist') && !msg.includes('schema cache')) {
          throw new Error(mapSupabaseDbError(error));
        }
      }
      setSizeComparisonHistory((prev) => prev.filter((entry) => entry.id !== id));
    },
    [user, emailVerified, sizeComparisonHistory]
  );

  // ============================================================
  // AI PERSONAL FASHION STYLIST PERSISTENCE ACTIONS
  // ============================================================

  const saveFashionProfile = useCallback(
    async (
      updates: Omit<FashionProfileRecord, 'userId' | 'updatedAt' | 'savedLocallyOnly'>
    ): Promise<FashionProfileRecord> => {
      if (
        updates.budgetMin !== null &&
        updates.budgetMax !== null &&
        updates.budgetMin > updates.budgetMax
      ) {
        throw new Error('Minimum budget cannot exceed maximum budget.');
      }

      const localRecord: FashionProfileRecord = {
        userId: user?.id || 'guest',
        preferredStyles: updates.preferredStyles,
        favouriteColours: updates.favouriteColours,
        preferredCategories: updates.preferredCategories,
        preferredBrandIds: updates.preferredBrandIds,
        preferredOccasions: updates.preferredOccasions,
        budgetMin: updates.budgetMin,
        budgetMax: updates.budgetMax,
        budgetCurrency: updates.budgetCurrency,
        styleNotes: updates.styleNotes.trim().slice(0, 400),
        updatedAt: new Date().toISOString(),
        savedLocallyOnly: true,
      };

      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) {
        setFashionProfile(localRecord);
        return localRecord;
      }

      const { data, error } = await supabase
        .from('fashion_profiles')
        .upsert(
          {
            user_id: user.id,
            preferred_styles: localRecord.preferredStyles,
            favourite_colours: localRecord.favouriteColours,
            preferred_categories: localRecord.preferredCategories,
            preferred_brand_ids: localRecord.preferredBrandIds,
            preferred_occasions: localRecord.preferredOccasions,
            budget_min: localRecord.budgetMin,
            budget_max: localRecord.budgetMax,
            budget_currency: localRecord.budgetCurrency,
            style_notes: localRecord.styleNotes,
          },
          { onConflict: 'user_id' }
        )
        .select('*')
        .single();

      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('does not exist') || msg.includes('schema cache')) {
          setFashionProfile(localRecord);
          return localRecord;
        }
        throw new Error(mapSupabaseDbError(error));
      }

      const persisted: FashionProfileRecord = {
        userId: data.user_id,
        preferredStyles: Array.isArray(data.preferred_styles) ? data.preferred_styles : [],
        favouriteColours: Array.isArray(data.favourite_colours) ? data.favourite_colours : [],
        preferredCategories: Array.isArray(data.preferred_categories)
          ? data.preferred_categories
          : [],
        preferredBrandIds: Array.isArray(data.preferred_brand_ids) ? data.preferred_brand_ids : [],
        preferredOccasions: Array.isArray(data.preferred_occasions) ? data.preferred_occasions : [],
        budgetMin: data.budget_min !== null ? Number(data.budget_min) : null,
        budgetMax: data.budget_max !== null ? Number(data.budget_max) : null,
        budgetCurrency: data.budget_currency === 'USD' ? 'USD' : 'INR',
        styleNotes: data.style_notes || '',
        updatedAt: data.updated_at,
        savedLocallyOnly: false,
      };
      setFashionProfile(persisted);
      return persisted;
    },
    [user, emailVerified]
  );

  const saveOutfitToStylebook = useCallback(
    async (input: {
      title: string;
      collectionName?: string;
      occasion: StylingOccasion;
      styles: FashionStyleTag[];
      colourPalette: Array<{ name: string; hex: string }>;
      items: OutfitItemSpec[];
      notes?: string;
      aiGenerated?: boolean;
    }): Promise<SavedOutfitRecord> => {
      const cleanTitle = input.title.trim().slice(0, 160) || `${input.occasion} Look`;
      const cleanCollection = (input.collectionName || 'My Looks').trim().slice(0, 100) || 'My Looks';
      const cleanNotes = (input.notes || '').trim().slice(0, 600);

      const localEntry: SavedOutfitRecord = {
        id: `outfit-${Date.now()}`,
        userId: user?.id || 'guest',
        title: cleanTitle,
        collectionName: cleanCollection,
        occasion: input.occasion,
        styles: input.styles,
        colourPalette: input.colourPalette,
        items: input.items,
        notes: cleanNotes,
        aiGenerated: Boolean(input.aiGenerated),
        createdAt: new Date().toISOString(),
        savedLocallyOnly: true,
      };

      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) {
        setSavedOutfits((prev) => [localEntry, ...prev]);
        return localEntry;
      }

      const { data: outfitRow, error: outfitErr } = await supabase
        .from('saved_outfits')
        .insert({
          user_id: user.id,
          title: cleanTitle,
          collection_name: cleanCollection,
          occasion: input.occasion,
          styles: input.styles,
          colour_palette: input.colourPalette,
          notes: cleanNotes,
          ai_generated: Boolean(input.aiGenerated),
        })
        .select('*')
        .single();

      if (outfitErr) {
        const msg = (outfitErr.message || '').toLowerCase();
        if (msg.includes('does not exist') || msg.includes('schema cache')) {
          setSavedOutfits((prev) => [localEntry, ...prev]);
          return localEntry;
        }
        throw new Error(mapSupabaseDbError(outfitErr));
      }

      if (input.items.length > 0) {
        const { error: itemsErr } = await supabase.from('outfit_items').insert(
          input.items.map((it, idx) => ({
            outfit_id: outfitRow.id,
            user_id: user.id,
            slot_label: it.slotLabel,
            category_group: it.categoryGroup,
            item_title: it.itemTitle,
            preferred_color: it.preferredColor,
            color_hex: it.colorHex,
            brand_id: it.brandId,
            brand_name: it.brandName,
            recommended_size: it.recommendedSize,
            alternative_size: it.alternativeSize ?? null,
            size_confidence_label: it.sizeConfidenceLabel,
            size_status_note: it.sizeStatusNote,
            fit_guidance: it.fitGuidance,
            matched_product_id: it.matchedProductId ?? null,
            matched_product_price: it.matchedProductPrice ?? null,
            matched_product_source: it.matchedProductSource || 'brand_storefront_guide',
            platform_name: it.platformName,
            official_url: it.officialUrl.startsWith('https://') ? it.officialUrl : '',
            search_url: it.searchUrl.startsWith('https://') ? it.searchUrl : '',
            sort_order: idx,
          }))
        );
        if (itemsErr) {
          // Non-fatal: keep parent saved outfit cleanly
          console.warn('Outfit items insert warning:', itemsErr.message);
        }
      }

      const savedRow: SavedOutfitRecord = {
        id: outfitRow.id,
        userId: outfitRow.user_id,
        title: outfitRow.title,
        collectionName: outfitRow.collection_name,
        occasion: outfitRow.occasion as StylingOccasion,
        styles: Array.isArray(outfitRow.styles) ? outfitRow.styles : input.styles,
        colourPalette: Array.isArray(outfitRow.colour_palette)
          ? outfitRow.colour_palette
          : input.colourPalette,
        items: input.items,
        notes: outfitRow.notes || '',
        aiGenerated: Boolean(outfitRow.ai_generated),
        createdAt: outfitRow.created_at,
        updatedAt: outfitRow.updated_at,
        savedLocallyOnly: false,
      };
      setSavedOutfits((prev) => [savedRow, ...prev]);
      return savedRow;
    },
    [user, emailVerified]
  );

  const updateSavedOutfit = useCallback(
    async (
      id: string,
      updates: { title?: string; collectionName?: string; notes?: string }
    ) => {
      const target = savedOutfits.find((o) => o.id === id);
      if (!target) return;

      const nextTitle = updates.title !== undefined ? updates.title.trim().slice(0, 160) : target.title;
      const nextCollection =
        updates.collectionName !== undefined
          ? updates.collectionName.trim().slice(0, 100) || 'My Looks'
          : target.collectionName;
      const nextNotes = updates.notes !== undefined ? updates.notes.trim().slice(0, 600) : target.notes;

      if (target.savedLocallyOnly || !user || !emailVerified) {
        setSavedOutfits((prev) =>
          prev.map((o) =>
            o.id === id
              ? { ...o, title: nextTitle, collectionName: nextCollection, notes: nextNotes }
              : o
          )
        );
        return;
      }

      const supabase = getSupabaseClient();
      if (!supabase) return;
      const { error } = await supabase
        .from('saved_outfits')
        .update({
          title: nextTitle,
          collection_name: nextCollection,
          notes: nextNotes,
        })
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw new Error(mapSupabaseDbError(error));

      setSavedOutfits((prev) =>
        prev.map((o) =>
          o.id === id
            ? {
                ...o,
                title: nextTitle,
                collectionName: nextCollection,
                notes: nextNotes,
                updatedAt: new Date().toISOString(),
              }
            : o
        )
      );
    },
    [user, emailVerified, savedOutfits]
  );

  const deleteSavedOutfit = useCallback(
    async (id: string) => {
      const target = savedOutfits.find((o) => o.id === id);
      if (target?.savedLocallyOnly || !user || !emailVerified) {
        setSavedOutfits((prev) => prev.filter((o) => o.id !== id));
        return;
      }
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const { error } = await supabase
        .from('saved_outfits')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (!msg.includes('does not exist') && !msg.includes('schema cache')) {
          throw new Error(mapSupabaseDbError(error));
        }
      }
      setSavedOutfits((prev) => prev.filter((o) => o.id !== id));
    },
    [user, emailVerified, savedOutfits]
  );

  const saveStylingHistoryEntry = useCallback(
    async (input: {
      entryType: StylingHistoryEntryType;
      userPrompt: string;
      assistantReply: string;
      occasion?: StylingOccasion | null;
      styles: FashionStyleTag[];
      recommendedOutfits: OutfitRecommendationSet[];
      aiUsed: boolean;
    }): Promise<StylingHistoryRecord> => {
      const localEntry: StylingHistoryRecord = {
        id: `sh-${Date.now()}`,
        userId: user?.id || 'guest',
        entryType: input.entryType,
        userPrompt: input.userPrompt.slice(0, 500),
        assistantReply: input.assistantReply.slice(0, 2000),
        occasion: input.occasion ?? null,
        styles: input.styles,
        recommendedOutfits: input.recommendedOutfits,
        isFavourite: false,
        aiUsed: input.aiUsed,
        createdAt: new Date().toISOString(),
        savedLocallyOnly: true,
      };

      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) {
        setStylingHistory((prev) => [localEntry, ...prev].slice(0, 60));
        return localEntry;
      }

      const { data, error } = await supabase
        .from('styling_history')
        .insert({
          user_id: user.id,
          entry_type: localEntry.entryType,
          user_prompt: localEntry.userPrompt,
          assistant_reply: localEntry.assistantReply,
          occasion: localEntry.occasion,
          styles: localEntry.styles,
          recommended_outfits: localEntry.recommendedOutfits,
          is_favourite: false,
          ai_used: localEntry.aiUsed,
        })
        .select('*')
        .single();

      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('does not exist') || msg.includes('schema cache')) {
          setStylingHistory((prev) => [localEntry, ...prev].slice(0, 60));
          return localEntry;
        }
        throw new Error(mapSupabaseDbError(error));
      }

      const savedRow: StylingHistoryRecord = {
        id: data.id,
        userId: data.user_id,
        entryType: data.entry_type as StylingHistoryEntryType,
        userPrompt: data.user_prompt,
        assistantReply: data.assistant_reply,
        occasion: (data.occasion as StylingOccasion) || null,
        styles: Array.isArray(data.styles) ? data.styles : [],
        recommendedOutfits: Array.isArray(data.recommended_outfits)
          ? data.recommended_outfits
          : [],
        isFavourite: Boolean(data.is_favourite),
        aiUsed: Boolean(data.ai_used),
        createdAt: data.created_at,
        savedLocallyOnly: false,
      };
      setStylingHistory((prev) => [savedRow, ...prev].slice(0, 60));
      return savedRow;
    },
    [user, emailVerified]
  );

  const toggleFavouriteHistoryEntry = useCallback(
    async (id: string, isFavourite: boolean) => {
      const target = stylingHistory.find((h) => h.id === id);
      if (target?.savedLocallyOnly || !user || !emailVerified) {
        setStylingHistory((prev) => prev.map((h) => (h.id === id ? { ...h, isFavourite } : h)));
        return;
      }
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const { error } = await supabase
        .from('styling_history')
        .update({ is_favourite: isFavourite })
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (!msg.includes('does not exist') && !msg.includes('schema cache')) {
          throw new Error(mapSupabaseDbError(error));
        }
      }
      setStylingHistory((prev) => prev.map((h) => (h.id === id ? { ...h, isFavourite } : h)));
    },
    [user, emailVerified, stylingHistory]
  );

  const deleteStylingHistoryEntry = useCallback(
    async (id: string) => {
      const target = stylingHistory.find((h) => h.id === id);
      if (target?.savedLocallyOnly || !user || !emailVerified) {
        setStylingHistory((prev) => prev.filter((h) => h.id !== id));
        return;
      }
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const { error } = await supabase
        .from('styling_history')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (!msg.includes('does not exist') && !msg.includes('schema cache')) {
          throw new Error(mapSupabaseDbError(error));
        }
      }
      setStylingHistory((prev) => prev.filter((h) => h.id !== id));
    },
    [user, emailVerified, stylingHistory]
  );

  const submitStyleFeedback = useCallback(
    async (input: {
      historyId?: string | null;
      outfitId?: string | null;
      rating: StyleFeedbackRating;
      notes?: string;
    }) => {
      const localEntry: StyleFeedbackRecord = {
        id: `sfb-${Date.now()}`,
        userId: user?.id || 'guest',
        historyId: input.historyId ?? null,
        outfitId: input.outfitId ?? null,
        rating: input.rating,
        notes: (input.notes || '').trim().slice(0, 300),
        createdAt: new Date().toISOString(),
        savedLocallyOnly: true,
      };

      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) {
        setStyleFeedback((prev) => [localEntry, ...prev].slice(0, 60));
        return;
      }

      const { data, error } = await supabase
        .from('style_feedback')
        .insert({
          user_id: user.id,
          history_id: input.historyId && !input.historyId.startsWith('sh-') ? input.historyId : null,
          outfit_id: input.outfitId && !input.outfitId.startsWith('outfit-') ? input.outfitId : null,
          rating: input.rating,
          notes: localEntry.notes,
        })
        .select('*')
        .single();

      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('does not exist') || msg.includes('schema cache')) {
          setStyleFeedback((prev) => [localEntry, ...prev].slice(0, 60));
          return;
        }
        throw new Error(mapSupabaseDbError(error));
      }

      setStyleFeedback((prev) => [
        {
          id: data.id,
          userId: data.user_id,
          historyId: data.history_id ?? null,
          outfitId: data.outfit_id ?? null,
          rating: data.rating as StyleFeedbackRating,
          notes: data.notes || '',
          createdAt: data.created_at,
          savedLocallyOnly: false,
        },
        ...prev,
      ]);
    },
    [user, emailVerified]
  );

  const mergedCatalog = useMemo(() => {
    const mergeById = <T extends { id: string }>(
      base: T[],
      type: CatalogOverrideEntry['entityType']
    ): T[] => {
      const map = new Map<string, T>();
      for (const item of base) map.set(item.id, item);
      for (const ov of catalogOverrides) {
        if (ov.entityType === type) {
          const item = ov.payload as unknown as T;
          if (item && typeof item.id === 'string') {
            map.set(item.id, item);
          }
        }
      }
      return Array.from(map.values());
    };

    const allBrands = mergeById(BRANDS, 'brand');
    const allPlatforms = mergeById(SHOPPING_PLATFORMS, 'platform');

    return {
      allBrands,
      brands: allBrands.filter((b) => b.isActive !== false),
      allPlatforms,
      platforms: allPlatforms.filter((p) => p.isActive !== false),
      brandPlatformLinks: mergeById(BRAND_PLATFORM_LINKS, 'brand_platform'),
      categories: mergeById(PRODUCT_CATEGORIES, 'category'),
      products: mergeById(serverProducts.length > 0 ? serverProducts : DEMO_PRODUCTS, 'product'),
      sizeCharts: mergeById(BRAND_SIZE_CHARTS, 'size_chart'),
    };
  }, [catalogOverrides, serverProducts]);

  const discoveryGuides = useMemo<FitDiscoveryGuide[]>(() => {
    const guides: FitDiscoveryGuide[] = [];
    for (const brand of mergedCatalog.brands) {
      const links = mergedCatalog.brandPlatformLinks.filter((l) => l.brandId === brand.id);
      for (const catName of brand.categories) {
        const catMeta = mergedCatalog.categories.find(
          (c) => c.name.toLowerCase() === catName.toLowerCase()
        );
        const lowerCat = catName.toLowerCase();
        const inferredGroup: BrandSizeChart['categoryGroup'] = lowerCat.includes('footwear') || lowerCat.includes('shoe') || lowerCat.includes('sneaker')
          ? 'Footwear'
          : lowerCat.includes('innerwear') || lowerCat.includes('lingerie')
          ? 'Innerwear & Lingerie'
          : lowerCat.includes('kurta') || lowerCat.includes('ethnic')
          ? 'Kurtas & Ethnic'
          : lowerCat.includes('dress')
          ? 'Dresses'
          : lowerCat.includes('denim') || lowerCat.includes('jean') || lowerCat.includes('trouser')
          ? 'Bottoms & Denim'
          : lowerCat.includes('jacket') || lowerCat.includes('activewear') || lowerCat.includes('sport')
          ? 'Jackets & Activewear'
          : 'Tops & Shirts';
        const chartGroup: BrandSizeChart['categoryGroup'] =
          catMeta?.chartGroup || inferredGroup;
        const gender = catMeta?.segment || (lowerCat.includes('kid') ? 'Kids' : 'Unisex');
        const slugPart = catMeta?.slug || lowerCat.replace(/[^a-z0-9]+/g, '-');

        const retailers = links
          .map((l) => {
            const plat = mergedCatalog.platforms.find((p) => p.id === l.platformId);
            if (!plat || !isSafeExternalUrl(plat.officialUrl)) return null;
            const reg = retailerStatuses.find((r) => r.id === plat.id);
            const q = `${brand.name} ${catName}`;
            const searchUrl = reg
              ? buildSafeRetailerSearchUrl(reg, q) || plat.officialUrl
              : plat.officialUrl;
            return {
              platformId: plat.id,
              platformName: plat.name,
              officialUrl: plat.officialUrl,
              relationshipType: l.relationshipType,
              searchUrl,
            };
          })
          .filter((r): r is NonNullable<typeof r> => Boolean(r));

        if (
          isSafeExternalUrl(brand.officialUrl) &&
          !retailers.some((r) => r.officialUrl === brand.officialUrl)
        ) {
          retailers.unshift({
            platformId: `official-${brand.id}`,
            platformName: `${brand.name} Official`,
            officialUrl: brand.officialUrl,
            relationshipType: 'Official Storefront',
            searchUrl: brand.officialUrl,
          });
        }

        guides.push({
          id: `guide-${brand.id}-${slugPart}`,
          brandId: brand.id,
          brandName: brand.name,
          brandSlug: brand.slug,
          country: brand.country,
          market: brand.market,
          category: catName,
          chartGroup,
          gender,
          officialUrl: brand.officialUrl,
          description: brand.description,
          fitNotes: brand.fitNotes,
          retailers,
        });
      }
    }
    return guides;
  }, [mergedCatalog, retailerStatuses]);

  // ============================================================
  // SMART SHOPPING INTELLIGENCE ACTIONS (WATCHLISTS, COLLECTIONS, SNAPSHOTS)
  // ============================================================

  const createShoppingCollection = useCallback(
    async (input: { name: string; description?: string }): Promise<ShoppingCollectionRecord> => {
      const cleanName = input.name.trim().slice(0, 100);
      if (!cleanName) throw new Error('Collection name is required.');
      const cleanDesc = (input.description || '').trim().slice(0, 300);

      const localRow: ShoppingCollectionRecord = {
        id: `col-${Date.now()}`,
        userId: user?.id || 'guest',
        name: cleanName,
        description: cleanDesc,
        items: [],
        createdAt: new Date().toISOString(),
        savedLocallyOnly: true,
      };

      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) {
        setShoppingCollections((prev) => [localRow, ...prev]);
        return localRow;
      }

      const { data, error } = await supabase
        .from('shopping_collections')
        .insert({
          user_id: user.id,
          name: cleanName,
          description: cleanDesc,
        })
        .select('*')
        .single();

      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('does not exist') || msg.includes('schema cache')) {
          setShoppingCollections((prev) => [localRow, ...prev]);
          return localRow;
        }
        throw new Error(mapSupabaseDbError(error));
      }

      const persisted: ShoppingCollectionRecord = {
        id: data.id,
        userId: data.user_id,
        name: data.name,
        description: data.description || '',
        items: [],
        createdAt: data.created_at,
        updatedAt: data.updated_at,
        savedLocallyOnly: false,
      };
      setShoppingCollections((prev) => [persisted, ...prev]);
      return persisted;
    },
    [user, emailVerified]
  );

  const deleteShoppingCollection = useCallback(
    async (id: string) => {
      const target = shoppingCollections.find((c) => c.id === id);
      if (target?.savedLocallyOnly || !user || !emailVerified) {
        setShoppingCollections((prev) => prev.filter((c) => c.id !== id));
        return;
      }
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const { error } = await supabase
        .from('shopping_collections')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (!msg.includes('does not exist') && !msg.includes('schema cache')) {
          throw new Error(mapSupabaseDbError(error));
        }
      }
      setShoppingCollections((prev) => prev.filter((c) => c.id !== id));
    },
    [user, emailVerified, shoppingCollections]
  );

  const addToShoppingCollection = useCallback(
    async (input: {
      collectionId: string;
      item: {
        productId: string;
        productName: string;
        brandName: string;
        platformName: string;
        recommendedSize?: string;
        priceDisplay?: string;
        officialUrl?: string;
        notes?: string;
      };
    }) => {
      const targetCol = shoppingCollections.find((c) => c.id === input.collectionId);
      if (!targetCol) throw new Error('Collection not found.');

      const safeUrl = isSafeExternalUrl(input.item.officialUrl) ? input.item.officialUrl! : '';
      const localItem: ShoppingCollectionItemRecord = {
        id: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        collectionId: input.collectionId,
        userId: user?.id || 'guest',
        productId: input.item.productId,
        productName: input.item.productName.slice(0, 200),
        brandName: input.item.brandName.slice(0, 120),
        platformName: input.item.platformName.slice(0, 120),
        recommendedSize: (input.item.recommendedSize || '').slice(0, 40),
        priceDisplay: (input.item.priceDisplay || '').slice(0, 60),
        officialUrl: safeUrl,
        notes: (input.item.notes || '').trim().slice(0, 300),
        createdAt: new Date().toISOString(),
        savedLocallyOnly: true,
      };

      const supabase = getSupabaseClient();
      if (targetCol.savedLocallyOnly || !supabase || !user || !emailVerified) {
        setShoppingCollections((prev) =>
          prev.map((c) =>
            c.id === input.collectionId
              ? {
                  ...c,
                  items: [
                    localItem,
                    ...c.items.filter((it) => it.productId !== input.item.productId),
                  ],
                }
              : c
          )
        );
        return;
      }

      const { data, error } = await supabase
        .from('shopping_collection_items')
        .upsert(
          {
            collection_id: input.collectionId,
            user_id: user.id,
            product_id: localItem.productId,
            product_name: localItem.productName,
            brand_name: localItem.brandName,
            platform_name: localItem.platformName,
            recommended_size: localItem.recommendedSize,
            price_display: localItem.priceDisplay,
            official_url: safeUrl,
            notes: localItem.notes,
          },
          { onConflict: 'collection_id,product_id' }
        )
        .select('*')
        .single();

      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('does not exist') || msg.includes('schema cache')) {
          setShoppingCollections((prev) =>
            prev.map((c) =>
              c.id === input.collectionId
                ? {
                    ...c,
                    items: [
                      localItem,
                      ...c.items.filter((it) => it.productId !== input.item.productId),
                    ],
                  }
                : c
            )
          );
          return;
        }
        throw new Error(mapSupabaseDbError(error));
      }

      const persisted: ShoppingCollectionItemRecord = {
        id: data.id,
        collectionId: data.collection_id,
        userId: data.user_id,
        productId: data.product_id,
        productName: data.product_name,
        brandName: data.brand_name,
        platformName: data.platform_name || '',
        recommendedSize: data.recommended_size || '',
        priceDisplay: data.price_display || '',
        officialUrl: data.official_url || '',
        notes: data.notes || '',
        createdAt: data.created_at,
        savedLocallyOnly: false,
      };
      setShoppingCollections((prev) =>
        prev.map((c) =>
          c.id === input.collectionId
            ? {
                ...c,
                items: [
                  persisted,
                  ...c.items.filter((it) => it.productId !== persisted.productId),
                ],
              }
            : c
        )
      );
    },
    [user, emailVerified, shoppingCollections]
  );

  const removeFromShoppingCollection = useCallback(
    async (collectionId: string, itemId: string) => {
      const col = shoppingCollections.find((c) => c.id === collectionId);
      const item = col?.items.find((i) => i.id === itemId);
      if (item?.savedLocallyOnly || !user || !emailVerified) {
        setShoppingCollections((prev) =>
          prev.map((c) =>
            c.id === collectionId ? { ...c, items: c.items.filter((i) => i.id !== itemId) } : c
          )
        );
        return;
      }
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const { error } = await supabase
        .from('shopping_collection_items')
        .delete()
        .eq('id', itemId)
        .eq('user_id', user.id);
      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (!msg.includes('does not exist') && !msg.includes('schema cache')) {
          throw new Error(mapSupabaseDbError(error));
        }
      }
      setShoppingCollections((prev) =>
        prev.map((c) =>
          c.id === collectionId ? { ...c, items: c.items.filter((i) => i.id !== itemId) } : c
        )
      );
    },
    [user, emailVerified, shoppingCollections]
  );

  const updateCollectionItemNote = useCallback(
    async (collectionId: string, itemId: string, notes: string) => {
      const cleanNote = notes.trim().slice(0, 300);
      setShoppingCollections((prev) =>
        prev.map((c) =>
          c.id === collectionId
            ? { ...c, items: c.items.map((i) => (i.id === itemId ? { ...i, notes: cleanNote } : i)) }
            : c
        )
      );
      const col = shoppingCollections.find((c) => c.id === collectionId);
      const item = col?.items.find((i) => i.id === itemId);
      if (item?.savedLocallyOnly || !user || !emailVerified) return;
      const supabase = getSupabaseClient();
      if (!supabase) return;
      await supabase
        .from('shopping_collection_items')
        .update({ notes: cleanNote })
        .eq('id', itemId)
        .eq('user_id', user.id);
    },
    [user, emailVerified, shoppingCollections]
  );

  const addToPriceWatchlist = useCallback(
    async (input: {
      productId: string;
      productName: string;
      brandName: string;
      platformName: string;
      targetPrice: number;
      currency: 'INR' | 'USD';
      currentPrice?: number | null;
      officialUrl?: string;
    }): Promise<PriceWatchlistRecord> => {
      if (!Number.isFinite(input.targetPrice) || input.targetPrice <= 0) {
        throw new Error('Target price must be greater than zero.');
      }
      const safeUrl = isSafeExternalUrl(input.officialUrl) ? input.officialUrl! : '';
      const nowIso = new Date().toISOString();
      const localEntry: PriceWatchlistRecord = {
        id: `wl-${Date.now()}`,
        userId: user?.id || 'guest',
        productId: input.productId,
        productName: input.productName.slice(0, 200),
        brandName: input.brandName.slice(0, 120),
        platformName: input.platformName.slice(0, 120),
        targetPrice: Number(input.targetPrice),
        currency: input.currency,
        currentPrice:
          input.currentPrice !== null &&
          input.currentPrice !== undefined &&
          Number.isFinite(input.currentPrice)
            ? Number(input.currentPrice)
            : null,
        officialUrl: safeUrl,
        status: 'active',
        lastCheckedAt: input.currentPrice !== null && input.currentPrice !== undefined ? nowIso : null,
        createdAt: nowIso,
        savedLocallyOnly: true,
      };

      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) {
        setPriceWatchlists((prev) => [
          localEntry,
          ...prev.filter((w) => w.productId !== localEntry.productId),
        ]);
        return localEntry;
      }

      const { data, error } = await supabase
        .from('price_watchlists')
        .upsert(
          {
            user_id: user.id,
            product_id: localEntry.productId,
            product_name: localEntry.productName,
            brand_name: localEntry.brandName,
            platform_name: localEntry.platformName,
            target_price: localEntry.targetPrice,
            currency: localEntry.currency,
            current_price: localEntry.currentPrice,
            official_url: safeUrl,
            status: 'active',
            last_checked_at: localEntry.lastCheckedAt,
          },
          { onConflict: 'user_id,product_id' }
        )
        .select('*')
        .single();

      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('does not exist') || msg.includes('schema cache')) {
          setPriceWatchlists((prev) => [
            localEntry,
            ...prev.filter((w) => w.productId !== localEntry.productId),
          ]);
          return localEntry;
        }
        throw new Error(mapSupabaseDbError(error));
      }

      const persisted: PriceWatchlistRecord = {
        id: data.id,
        userId: data.user_id,
        productId: data.product_id,
        productName: data.product_name,
        brandName: data.brand_name,
        platformName: data.platform_name,
        targetPrice: Number(data.target_price),
        currency: data.currency === 'USD' ? 'USD' : 'INR',
        currentPrice: data.current_price !== null ? Number(data.current_price) : null,
        officialUrl: data.official_url || '',
        status: data.status === 'paused' ? 'paused' : 'active',
        lastCheckedAt: data.last_checked_at ?? null,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
        savedLocallyOnly: false,
      };
      setPriceWatchlists((prev) => [
        persisted,
        ...prev.filter((w) => w.productId !== persisted.productId),
      ]);
      return persisted;
    },
    [user, emailVerified]
  );

  const toggleWatchlistStatus = useCallback(
    async (id: string) => {
      const target = priceWatchlists.find((w) => w.id === id);
      if (!target) return;
      const nextStatus: 'active' | 'paused' = target.status === 'active' ? 'paused' : 'active';
      setPriceWatchlists((prev) =>
        prev.map((w) => (w.id === id ? { ...w, status: nextStatus } : w))
      );
      if (target.savedLocallyOnly || !user || !emailVerified) return;
      const supabase = getSupabaseClient();
      if (!supabase) return;
      await supabase
        .from('price_watchlists')
        .update({ status: nextStatus })
        .eq('id', id)
        .eq('user_id', user.id);
    },
    [user, emailVerified, priceWatchlists]
  );

  const removeFromPriceWatchlist = useCallback(
    async (id: string) => {
      const target = priceWatchlists.find((w) => w.id === id);
      if (target?.savedLocallyOnly || !user || !emailVerified) {
        setPriceWatchlists((prev) => prev.filter((w) => w.id !== id));
        return;
      }
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const { error } = await supabase
        .from('price_watchlists')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (!msg.includes('does not exist') && !msg.includes('schema cache')) {
          throw new Error(mapSupabaseDbError(error));
        }
      }
      setPriceWatchlists((prev) => prev.filter((w) => w.id !== id));
    },
    [user, emailVerified, priceWatchlists]
  );

  const manualRefreshWatchlist = useCallback(async () => {
    const liveFeedsConnectedCount = retailerStatuses.filter((r) => r.isLiveConnected).length;
    if (user && emailVerified && session?.access_token) {
      try {
        const res = await fetch('/api/shopping/watchlist/refresh', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
        });
        if (res.ok) {
          const payload = (await res.json()) as {
            checkedCount: number;
            updatedCount: number;
            alertsCreated: number;
            message: string;
            automaticTrackingSupported: boolean;
            liveFeedsConnectedCount: number;
          };
          await loadUserWorkspace(user);
          return payload;
        }
      } catch {
        // Fallback below
      }
    }

    const active = priceWatchlists.filter((w) => w.status === 'active');
    const nowIso = new Date().toISOString();
    let updatedCount = 0;
    let alertsCreated = 0;

    for (const item of active) {
      const match = mergedCatalog.products.find(
        (p) => p.id === item.productId && p.isLivePrice && p.priceNumeric > 0
      );
      if (!match) continue;
      updatedCount++;
      setPriceWatchlists((prev) =>
        prev.map((w) =>
          w.id === item.id
            ? { ...w, currentPrice: match.priceNumeric, lastCheckedAt: nowIso }
            : w
        )
      );
      setPriceHistory((prev) => [
        {
          id: `ph-${Date.now()}-${item.id}`,
          userId: user?.id || 'guest',
          watchlistId: item.id,
          productId: item.productId,
          platformName: match.platformName,
          priceNumeric: match.priceNumeric,
          currency: match.currency,
          source: 'manual_check',
          recordedAt: nowIso,
          savedLocallyOnly: true,
        },
        ...prev,
      ]);
      if (match.priceNumeric <= item.targetPrice) {
        alertsCreated++;
        setShoppingAlerts((prev) => [
          {
            id: `al-${Date.now()}-${item.id}`,
            userId: user?.id || 'guest',
            watchlistId: item.id,
            productId: item.productId,
            productName: item.productName,
            platformName: match.platformName,
            targetPrice: item.targetPrice,
            observedPrice: match.priceNumeric,
            currency: match.currency,
            message: `${match.platformName} listed ${item.productName} at ${match.priceDisplay}, meeting your target of ${item.currency} ${item.targetPrice.toLocaleString()}.`,
            isRead: false,
            createdAt: nowIso,
            savedLocallyOnly: true,
          },
          ...prev,
        ]);
      }
    }

    return {
      checkedCount: active.length,
      updatedCount,
      alertsCreated,
      automaticTrackingSupported: false,
      liveFeedsConnectedCount,
      message:
        liveFeedsConnectedCount === 0 && updatedCount === 0
          ? 'Manual check completed. No authorized retailer price APIs are currently connected, so no live price changes could be fetched.'
          : `Checked ${active.length} active watchlist item(s); updated ${updatedCount} verified price(s) and triggered ${alertsCreated} alert(s).`,
    };
  }, [
    user,
    emailVerified,
    session?.access_token,
    loadUserWorkspace,
    priceWatchlists,
    mergedCatalog.products,
    retailerStatuses,
  ]);

  const markShoppingAlertRead = useCallback(
    async (id: string) => {
      setShoppingAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, isRead: true } : a)));
      const target = shoppingAlerts.find((a) => a.id === id);
      if (target?.savedLocallyOnly || !user || !emailVerified) return;
      const supabase = getSupabaseClient();
      if (!supabase) return;
      await supabase
        .from('shopping_alerts')
        .update({ is_read: true })
        .eq('id', id)
        .eq('user_id', user.id);
    },
    [user, emailVerified, shoppingAlerts]
  );

  const saveProductComparisonSnapshot = useCallback(
    async (input: {
      title: string;
      itemIds: string[];
      comparisonMode: 'live_products' | 'brand_guides';
      notes?: string;
    }): Promise<ProductComparisonSnapshot> => {
      const cleanTitle = input.title.trim().slice(0, 160) || 'Product Comparison';
      const cleanNotes = (input.notes || '').trim().slice(0, 400);
      const localSnap: ProductComparisonSnapshot = {
        id: `pcmp-${Date.now()}`,
        userId: user?.id || 'guest',
        title: cleanTitle,
        itemIds: input.itemIds.slice(0, 4),
        comparisonMode: input.comparisonMode,
        notes: cleanNotes,
        createdAt: new Date().toISOString(),
        savedLocallyOnly: true,
      };

      const supabase = getSupabaseClient();
      if (!supabase || !user || !emailVerified) {
        setProductComparisonSnapshots((prev) => [localSnap, ...prev]);
        return localSnap;
      }

      const { data, error } = await supabase
        .from('product_comparisons')
        .insert({
          user_id: user.id,
          title: cleanTitle,
          item_ids: localSnap.itemIds,
          comparison_mode: input.comparisonMode,
          notes: cleanNotes,
        })
        .select('*')
        .single();

      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('does not exist') || msg.includes('schema cache')) {
          setProductComparisonSnapshots((prev) => [localSnap, ...prev]);
          return localSnap;
        }
        throw new Error(mapSupabaseDbError(error));
      }

      const persisted: ProductComparisonSnapshot = {
        id: data.id,
        userId: data.user_id,
        title: data.title,
        itemIds: Array.isArray(data.item_ids) ? data.item_ids : localSnap.itemIds,
        comparisonMode: data.comparison_mode === 'live_products' ? 'live_products' : 'brand_guides',
        notes: data.notes || '',
        createdAt: data.created_at,
        savedLocallyOnly: false,
      };
      setProductComparisonSnapshots((prev) => [persisted, ...prev]);
      return persisted;
    },
    [user, emailVerified]
  );

  const deleteProductComparisonSnapshot = useCallback(
    async (id: string) => {
      const target = productComparisonSnapshots.find((s) => s.id === id);
      if (target?.savedLocallyOnly || !user || !emailVerified) {
        setProductComparisonSnapshots((prev) => prev.filter((s) => s.id !== id));
        return;
      }
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const { error } = await supabase
        .from('product_comparisons')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (!msg.includes('does not exist') && !msg.includes('schema cache')) {
          throw new Error(mapSupabaseDbError(error));
        }
      }
      setProductComparisonSnapshots((prev) => prev.filter((s) => s.id !== id));
    },
    [user, emailVerified, productComparisonSnapshots]
  );

  const completionPct = useMemo(() => calculateProfileCompletion(measurements), [measurements]);

  const fitDnaSummary = useMemo(
    () =>
      buildFitDnaSummary({
        fitDnaCode: profile?.fitDnaCode,
        uid: user?.id,
        measurements,
        fitPreference: profile?.fitPreference || 'Regular',
        brands: mergedCatalog.brands,
        sizeCharts: mergedCatalog.sizeCharts,
        fitFeedbackHistory,
      }),
    [
      profile?.fitDnaCode,
      profile?.fitPreference,
      user?.id,
      measurements,
      mergedCatalog.brands,
      mergedCatalog.sizeCharts,
      fitFeedbackHistory,
    ]
  );

  const usualSize = fitDnaSummary.frequentlyRecommendedSizes[0]?.size ?? null;

  const refreshSupportNotifications = useCallback(async () => {
    if (!session?.access_token || !emailVerified) return;
    try {
      const res = await fetch('/api/notifications/events', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) return;
      const body = (await res.json()) as { notifications?: SupportNotificationRecord[] };
      if (Array.isArray(body.notifications)) {
        setSupportNotifications(body.notifications);
      }
    } catch {
      // Non-fatal
    }
  }, [session?.access_token, emailVerified]);

  const notifications = useMemo(() => {
    if (!user || !emailVerified) return [];
    return buildRealInAppNotifications({
      userId: user.id,
      emailVerified,
      measurements,
      measurementUpdatedAt,
      recommendations,
      savedProducts,
      liveProducts: mergedCatalog.products,
      fitFeedbackHistory,
      wardrobePassport,
      shoppingAlerts,
      supportNotifications,
      readEventKeys: new Set(readNotificationKeys),
    });
  }, [
    user,
    emailVerified,
    measurements,
    measurementUpdatedAt,
    recommendations,
    savedProducts,
    mergedCatalog.products,
    fitFeedbackHistory,
    wardrobePassport,
    shoppingAlerts,
    supportNotifications,
    readNotificationKeys,
  ]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const markNotificationRead = useCallback(
    (eventKey: string) => {
      if (!user?.id) return;
      setReadNotificationKeys((prev) => {
        if (prev.includes(eventKey)) return prev;
        const next = [...prev, eventKey];
        try {
          window.localStorage.setItem(
            `fitora_read_notifications_${user.id}`,
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        return next;
      });
      if (eventKey.startsWith('support-notif-') && session?.access_token) {
        const snId = eventKey.slice('support-notif-'.length);
        setSupportNotifications((prev) =>
          prev.map((item) => (item.id === snId ? { ...item, isRead: true } : item))
        );
        void fetch('/api/notifications/events/read', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ notificationId: snId }),
        }).catch(() => undefined);
      }
    },
    [user?.id, session?.access_token]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!user?.id) return;
    const allKeys = Array.from(
      new Set([...readNotificationKeys, ...notifications.map((n) => n.eventKey)])
    );
    setReadNotificationKeys(allKeys);
    setSupportNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    try {
      window.localStorage.setItem(
        `fitora_read_notifications_${user.id}`,
        JSON.stringify(allKeys)
      );
    } catch {
      // ignore
    }
    if (session?.access_token) {
      void fetch('/api/notifications/events/read', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({}),
      }).catch(() => undefined);
    }
  }, [user?.id, session?.access_token, readNotificationKeys, notifications]);

  const value: FitoraContextValue = {
    route,
    navigate,
    authReady,
    supabaseConfigured,
    supabaseConfigError,
    user,
    session,
    idToken: session?.access_token ?? null,
    emailVerified,
    passwordRecoveryMode,
    pendingVerificationEmail,
    authNotice,
    clearAuthNotice,
    isNewRegistrationOnboarding,
    completeOnboarding,
    profile,
    measurements,
    measurementUpdatedAt,
    measurementHistory,
    fitFeedbackHistory,
    fitDnaSummary,
    usualSize,
    completionPct,
    savedProducts,
    wardrobePassport,
    recommendations,
    sizeComparisonHistory,
    fashionProfile,
    savedOutfits,
    stylingHistory,
    styleFeedback,
    priceWatchlists,
    priceHistory,
    shoppingAlerts,
    shoppingCollections,
    recentlyViewedProducts,
    productComparisonSnapshots,
    recentSearches,
    recentlyViewedIds,
    compareProductIds,
    compareGuideIds,
    retailerStatuses,
    integrations,
    refreshIntegrations,
    loadingUserData,
    dbError,
    brands: mergedCatalog.brands,
    allBrands: mergedCatalog.allBrands,
    platforms: mergedCatalog.platforms,
    allPlatforms: mergedCatalog.allPlatforms,
    brandPlatformLinks: mergedCatalog.brandPlatformLinks,
    categories: mergedCatalog.categories,
    products: mergedCatalog.products,
    discoveryGuides,
    sizeCharts: mergedCatalog.sizeCharts,
    publicSettings,
    theme,
    setTheme,
    toggleTheme,
    supportNotifications,
    refreshSupportNotifications,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    signInWithEmail,
    signInWithGoogle,
    signUpWithEmail,
    sendPasswordReset,
    updateUserPassword,
    resendVerificationEmail,
    refreshVerificationStatus,
    signOutUser,
    exportUserPrivacyData,
    deleteUserAccount,
    saveProfilePreferences,
    saveBodyMeasurements,
    deleteMeasurementProfile,
    deleteMeasurementHistoryEntry,
    updateGuestMeasurements,
    toggleSaveProduct,
    toggleSaveGuide,
    updateSavedProductNote,
    removeSavedProduct,
    addToWardrobePassport,
    updateWardrobeEntry,
    removeWardrobeEntry,
    submitProductFitFeedback,
    updateFitFeedback,
    deleteFitFeedback,
    toggleCompareProduct,
    setCompareProducts,
    clearCompareProducts,
    toggleCompareGuide,
    setCompareGuides,
    clearCompareGuides,
    recordProductView,
    recordSearchTerm,
    saveRecommendationRecord,
    togglePinRecommendation,
    deleteRecommendationRecord,
    saveSizeComparisonHistory,
    deleteSizeComparisonHistory,
    saveFashionProfile,
    saveOutfitToStylebook,
    updateSavedOutfit,
    deleteSavedOutfit,
    saveStylingHistoryEntry,
    toggleFavouriteHistoryEntry,
    deleteStylingHistoryEntry,
    submitStyleFeedback,
    createShoppingCollection,
    deleteShoppingCollection,
    addToShoppingCollection,
    removeFromShoppingCollection,
    updateCollectionItemNote,
    addToPriceWatchlist,
    toggleWatchlistStatus,
    removeFromPriceWatchlist,
    manualRefreshWatchlist,
    markShoppingAlertRead,
    saveProductComparisonSnapshot,
    deleteProductComparisonSnapshot,
  };

  return <FitoraContext.Provider value={value}>{children}</FitoraContext.Provider>;
}

export function useFitora() {
  const ctx = useContext(FitoraContext);
  if (!ctx) throw new Error('useFitora must be used inside FitoraProvider');
  return ctx;
}
