export type MeasurementUnit = 'cm' | 'in';
export type FitPreference = 'Slim' | 'Regular' | 'Relaxed' | 'Oversized';
export type GenderFocus = 'Men' | 'Women' | 'All';
export type UserRole = 'user' | 'admin';

export type BrandDirectorySection =
  | 'International Fashion'
  | 'Indian Fashion'
  | 'Footwear & Sportswear'
  | 'Luxury & Premium'
  | 'Innerwear & Activewear'
  | 'Kidswear';

export type BrandEntityRole =
  | 'Fashion Brand'
  | 'Footwear & Sportswear Brand'
  | 'Luxury Maison'
  | 'Innerwear & Activewear Brand'
  | 'Kidswear Brand'
  | 'Kidswear Sub-Brand'
  | 'Retail House & Marketplace'
  | 'Marketplace Platform';

export type SizingSystemCode = 'IN' | 'US' | 'UK' | 'EU' | 'JP' | 'CM';
export type GenderAgeGroup = 'Men' | 'Women' | 'Kids' | 'Unisex';

export type BrandVerificationStatus = 'Verified' | 'Pending Verification' | 'Unverified';
export type SizeChartVerificationStatus =
  | 'Verified'
  | 'Partially Available'
  | 'Not Available'
  | 'Needs Verification';

export type PlatformDisplayIntegrationStatus =
  | 'Connected'
  | 'Available – Not Configured'
  | 'External Search Only'
  | 'Unsupported'
  | 'Error';

export type ChartCategoryGroup =
  | 'Tops & Shirts'
  | 'Bottoms & Denim'
  | 'Kurtas & Ethnic'
  | 'Dresses'
  | 'Jackets & Activewear'
  | 'Footwear'
  | 'Innerwear & Lingerie';

export type FitFeedbackType =
  | 'Too tight'
  | 'Too loose'
  | 'Perfect fit'
  | 'Too long'
  | 'Too short'
  | 'Comfortable'
  | 'Not comfortable'
  | 'Uncomfortable'
  | 'Other fit issue';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  fullName?: string;
  fitDnaCode?: string;
  preferredUnit: MeasurementUnit;
  fitPreference: FitPreference;
  genderFocus: GenderFocus;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
}

export type MeasurementCategory = 'Womens' | 'Mens' | 'Footwear';

export interface BodyMeasurementInput {
  unit: MeasurementUnit;
  measurementCategory?: MeasurementCategory;
  heightCm: number | null;
  weightKg: number | null;
  chestCm: number | null;
  bustCm?: number | null;
  underbustCm?: number | null;
  waistCm: number | null;
  hipsCm: number | null;
  shoulderCm: number | null;
  neckCm?: number | null;
  sleeveLengthCm?: number | null;
  armCircumferenceCm?: number | null;
  inseamCm: number | null;
  thighCm?: number | null;
  footLengthCm?: number | null;
  footWidthCm?: number | null;
}

export interface BodyMeasurementDoc extends BodyMeasurementInput {
  uid: string;
  completionPct: number;
  updatedAt?: unknown;
}

export interface MeasurementHistoryEntry {
  id: string;
  userId: string;
  unit: MeasurementUnit;
  measurementCategory?: MeasurementCategory;
  heightCm: number | null;
  weightKg: number | null;
  chestCm: number | null;
  bustCm?: number | null;
  underbustCm?: number | null;
  waistCm: number | null;
  hipsCm: number | null;
  shoulderCm: number | null;
  neckCm?: number | null;
  sleeveLengthCm?: number | null;
  armCircumferenceCm?: number | null;
  inseamCm: number | null;
  thighCm?: number | null;
  footLengthCm?: number | null;
  footWidthCm?: number | null;
  note?: string;
  recordedAt: string;
}

export interface FitFeedbackRecord {
  id: string;
  userId: string;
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
  createdAt: string;
}

export interface WardrobePassportRecord {
  id: string;
  userId: string;
  brandId: string;
  brandName: string;
  platformName?: string;
  category: string;
  productName: string;
  sizeWorn: string;
  fitOutcome: FitFeedbackType;
  officialUrl?: string;
  notes?: string;
  purchasedAt: string;
  createdAt: string;
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  country: string;
  market: 'India' | 'International';
  brandCategory: BrandDirectorySection;
  brandCategories: BrandDirectorySection[];
  entityRole: BrandEntityRole;
  parentBrandId?: string;
  tier:
    | 'Heritage & Ethnic'
    | 'Contemporary & High Street'
    | 'Formal & Tailoring'
    | 'Sportswear & Active'
    | 'Luxury Atelier'
    | 'Innerwear & Lingerie'
    | 'Kidswear & Family';
  categories: string[];
  genderAgeGroups: GenderAgeGroup[];
  sizingSystems: SizingSystemCode[];
  officialUrl: string;
  logoUrl?: string;
  description: string;
  fitNotes: string;
  verifiedUrl: boolean;
  verificationStatus: BrandVerificationStatus;
  lastVerifiedDate: string;
  isDemoMetadata?: boolean;
  isActive?: boolean;
}

export interface ShoppingPlatform {
  id: string;
  slug: string;
  name: string;
  market: 'India' | 'International';
  category: string;
  platformType: string;
  supportedCategories: string[];
  officialUrl: string;
  externalSearchUrl?: string;
  description: string;
  availabilityNote?: string;
  apiAvailable: boolean;
  affiliateIntegrationStatus: string;
  productFeedStatus: string;
  integrationDisplayStatus: PlatformDisplayIntegrationStatus;
  lastCheckedDate: string;
  verifiedUrl: boolean;
  isActive?: boolean;
}

export interface BrandPlatformLink {
  id: string;
  brandId: string;
  platformId: string;
  relationshipType: 'Official Storefront' | 'Authorized Marketplace';
  storefrontUrl?: string;
  verificationStatus: BrandVerificationStatus;
  lastVerifiedDate: string;
  verifiedLink: boolean;
}

export interface ProductCategory {
  id: string;
  slug: string;
  name: string;
  segment: 'Men' | 'Women' | 'Kids' | 'Unisex';
  chartGroup: ChartCategoryGroup;
  description: string;
}

export interface SizeChartRow {
  sizeLabel: string;
  internationalEquiv?: {
    us?: string;
    uk?: string;
    eu?: string;
    in?: string;
    jp?: string;
  };
  chestMinCm?: number;
  chestMaxCm?: number;
  underbustMinCm?: number;
  underbustMaxCm?: number;
  waistMinCm?: number;
  waistMaxCm?: number;
  hipsMinCm?: number;
  hipsMaxCm?: number;
  shoulderMinCm?: number;
  shoulderMaxCm?: number;
  neckMinCm?: number;
  neckMaxCm?: number;
  inseamMinCm?: number;
  inseamMaxCm?: number;
  thighMinCm?: number;
  thighMaxCm?: number;
  footLengthMinCm?: number;
  footLengthMaxCm?: number;
  footWidthMinCm?: number;
  footWidthMaxCm?: number;
  sleeveLengthMinCm?: number;
  sleeveLengthMaxCm?: number;
  armCircumferenceMinCm?: number;
  armCircumferenceMaxCm?: number;
}

export interface BrandSizeChart {
  id: string;
  brandId: string;
  categoryGroup: ChartCategoryGroup;
  clothingCategory?: string;
  gender: GenderAgeGroup;
  fitStandard: string;
  measurementUnit?: MeasurementUnit;
  countrySizingSystem?: string;
  sourceUrl?: string;
  sourceNote: string;
  chartVerificationStatus: SizeChartVerificationStatus;
  lastUpdatedDate?: string;
  isDemoChart: boolean;
  rows: SizeChartRow[];
}

export type ProductSource = 'demonstration_catalog' | 'affiliate_feed' | 'official_api';

export type IntegrationHealthStatus = 'Connected' | 'Not Configured' | 'Error';

export type RetailerIntegrationStatus =
  | 'live_api'
  | 'credentials_required'
  | 'affiliate_network_only'
  | 'unsupported_feed';

export interface ShoppingIntegrationHealth {
  id: string;
  name: string;
  providerType: 'official_api' | 'affiliate_api' | 'affiliate_feed' | 'database_auth';
  status: IntegrationHealthStatus;
  isEnabled: boolean;
  requiredEnvVars: string[];
  missingEnvVars: string[];
  message: string;
  lastCheckedAt: string;
}

export interface RetailerIntegrationInfo {
  id: string;
  slug: string;
  name: string;
  market: 'India' | 'International';
  retailerType: string;
  supportedCategories?: string[];
  officialUrl: string;
  searchUrlTemplate: string;
  apiType: string;
  apiAvailable?: boolean;
  affiliateIntegrationStatus?: string;
  productFeedStatus?: string;
  integrationStatus: RetailerIntegrationStatus;
  adminStatus: IntegrationHealthStatus;
  displayStatus: PlatformDisplayIntegrationStatus;
  isLiveConnected: boolean;
  supportsDirectSearchRedirect: boolean;
  requiredEnvVars?: string[];
  missingEnvVars?: string[];
  authRequirement: string;
  limitationsNote: string;
  disclosureNote: string;
  lastCheckedDate?: string;
}

export interface FitDiscoveryGuide {
  id: string;
  brandId: string;
  brandName: string;
  brandSlug: string;
  country: string;
  market: 'India' | 'International';
  category: string;
  chartGroup: ChartCategoryGroup;
  gender: GenderAgeGroup;
  officialUrl: string;
  description: string;
  fitNotes: string;
  retailers: Array<{
    platformId: string;
    platformName: string;
    officialUrl: string;
    relationshipType: 'Official Storefront' | 'Authorized Marketplace';
    searchUrl: string;
  }>;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brandId: string;
  brandName: string;
  platformId: string;
  platformName: string;
  category: string;
  chartGroup: ChartCategoryGroup;
  gender: GenderAgeGroup;
  priceDisplay: string;
  priceNumeric: number;
  currency: 'INR' | 'USD';
  imageUrl: string;
  availableSizes: string[];
  colors?: string[];
  popularityScore?: number;
  comparisonGroupKey?: string;
  sku?: string;
  modelCode?: string;
  material?: string;
  discountDisplay?: string;
  discountPct?: number;
  deliveryInfo?: string;
  rating?: number;
  ratingCount?: number;
  description: string;
  fabricNote: string;
  officialUrl: string;
  isDemoListing: boolean;
  productSource?: ProductSource;
  isLivePrice?: boolean;
  lastUpdatedAt?: string;
}

export interface MeasurementComparisonRow {
  metric: string;
  userCm: number;
  brandMinCm: number;
  brandMaxCm: number;
  deltaCm: number;
  verdict: 'Exact Match' | 'Slightly Snug' | 'Slightly Roomy' | 'Outside Range';
}

export interface SizeRecommendationResult {
  status: 'recommended' | 'insufficient_data';
  brandId: string;
  brandName: string;
  categoryGroup: string;
  fitPreference: FitPreference;
  recommendedSize: string | null;
  originalSizeLabel?: string | null;
  alternativeSize: string | null;
  confidencePct: number;
  confidenceLabel: 'High' | 'Medium' | 'Low' | 'Unavailable';
  confidenceCalibrated: boolean;
  confidenceNote?: string;
  tightAreas: string[];
  looseAreas: string[];
  influencingMeasurements: string[];
  matchingMetrics?: string[];
  outsideRangeMetrics?: string[];
  uncertaintyNotes: string[];
  fitRiskAlerts: string[];
  availableSizeMatched?: boolean;
  feedbackAppliedNote?: string;
  explanation: string;
  missingFields?: string[];
  chartSourceNote?: string;
  officialSizeGuideUrl?: string;
  lastVerifiedDate?: string;
  chartVerificationStatus?: SizeChartVerificationStatus;
  isDemoChart?: boolean;
  internationalConversion?: {
    us?: string;
    uk?: string;
    eu?: string;
    in?: string;
    jp?: string;
  };
  comparison: MeasurementComparisonRow[];
}

export type ThemeMode = 'light' | 'dark';

export interface InAppNotification {
  id: string;
  eventKey: string;
  category:
    | 'profile_completion'
    | 'measurement_update'
    | 'recommendation_available'
    | 'saved_product_update'
    | 'fit_feedback_reminder'
    | 'price_drop_alert'
    | 'support_ticket_update'
    | 'support_reply'
    | 'feedback_confirmation'
    | 'feature_request_update'
    | 'support_announcement';
  title: string;
  message: string;
  actionLabel: string;
  actionView:
    | 'measurements'
    | 'measurement-history'
    | 'recommendations'
    | 'products'
    | 'wardrobe'
    | 'dashboard'
    | 'price-tracker'
    | 'support-tickets'
    | 'feedback'
    | 'feature-requests'
    | 'bug-reports'
    | 'help'
    | 'notifications';
  createdAt: string;
  severity: 'info' | 'action' | 'positive';
  isRead: boolean;
  referenceId?: string;
}

export interface SavedProductRecord {
  id: string;
  uid: string;
  productId: string;
  productName: string;
  brandId?: string;
  brandName: string;
  platformName: string;
  category?: string;
  imageUrl?: string;
  officialUrl: string;
  priceDisplay: string;
  recommendedSize: string;
  notes?: string;
  createdAt?: unknown;
}

export interface RecommendationRecord {
  id: string;
  uid: string;
  brandId: string;
  brandName: string;
  category: string;
  fitPreference: FitPreference;
  recommendedSize: string;
  alternativeSize: string;
  confidencePct: number;
  confidenceLabel: string;
  influencingMetrics?: string[];
  uncertaintyNotes?: string[];
  fitRiskAlerts?: string[];
  explanation: string;
  isPinned: boolean;
  createdAt?: unknown;
}

export interface FitDnaSummary {
  fitDnaId: string;
  measurementCategory: MeasurementCategory;
  completenessPct: number;
  recordedCount: number;
  totalFieldsCount: number;
  recordedLabels: string[];
  missingMeasurements: string[];
  preferredFit: FitPreference;
  frequentlyRecommendedSizes: Array<{ size: string; count: number }>;
  brandSizeSpread: Array<{
    brandId: string;
    brandName: string;
    country: string;
    categoryGroup: string;
    recommendedSize: string;
    confidenceLabel: SizeRecommendationResult['confidenceLabel'];
    isDemoChart: boolean;
    chartVerificationStatus: SizeChartVerificationStatus;
    fitStandard: string;
  }>;
  proportionProfile: Array<{
    key: string;
    label: string;
    valueCm: number | null;
    referenceLowCm: number;
    referenceHighCm: number;
  }>;
}

export type FitResultStatus =
  | 'Suitable'
  | 'May be tight'
  | 'May be loose'
  | 'Borderline'
  | 'Cannot calculate';

export interface CrossBrandComparisonItem {
  brandId: string;
  brandName: string;
  country: string;
  market: 'India' | 'International';
  officialUrl: string;
  officialSizeGuideUrl?: string;
  lastVerifiedDate?: string;
  categoryGroup: ChartCategoryGroup;
  genderAgeGroup: GenderAgeGroup;
  sizingSystem: SizingSystemCode;
  fitPreference: FitPreference;
  chartId: string | null;
  chartGender: GenderAgeGroup | null;
  chartFitStandard: string | null;
  chartCountrySystem: string | null;
  dataStatus: SizeChartVerificationStatus;
  fitResult: FitResultStatus;
  recommendedSize: string;
  originalSizeLabel: string;
  alternativeSize: string | null;
  systemDisplaySize: string;
  confidencePct: number;
  confidenceLabel: 'High' | 'Medium' | 'Low' | 'Unavailable';
  confidenceCalibrated: boolean;
  confidenceNote: string;
  fitMemoryApplied: boolean;
  fitMemoryNote?: string;
  explanation: string;
  matchingMetrics: string[];
  outsideRangeMetrics: string[];
  tightAreas: string[];
  looseAreas: string[];
  uncertaintyNotes: string[];
  fitRiskAlerts: string[];
  missingFields: string[];
  comparison: MeasurementComparisonRow[];
}

export interface CrossBrandComparisonMatrix {
  categoryGroup: ChartCategoryGroup;
  genderAgeGroup: GenderAgeGroup;
  sizingSystem: SizingSystemCode;
  fitPreference: FitPreference;
  measurementsUsed: Record<string, number | null>;
  totalBrandsCompared: number;
  calculatedCount: number;
  unavailableCount: number;
  items: CrossBrandComparisonItem[];
  generatedAt: string;
}

export interface InternationalConversionEntry {
  universalLabel: string;
  in: string;
  us: string;
  uk: string;
  eu: string;
  referenceNote: string;
}

export interface SizeComparisonHistoryRecord {
  id: string;
  userId: string;
  selectedCategory: ChartCategoryGroup;
  genderAgeGroup: GenderAgeGroup;
  sizingSystem: SizingSystemCode;
  fitPreference: FitPreference;
  selectedBrands: Array<{ brandId: string; brandName: string }>;
  recommendedSizes: Record<
    string,
    {
      recommendedSize: string;
      fitResult: FitResultStatus;
      confidenceLabel: string;
      confidencePct: number;
      dataStatus: SizeChartVerificationStatus;
    }
  >;
  measurementReferences: Record<string, number | null>;
  explanations: Record<string, string>;
  dataSources: Record<string, string>;
  createdAt: string;
  savedLocallyOnly?: boolean;
}

// ============================================================
// AI PERSONAL FASHION STYLIST TYPES
// ============================================================

export type FashionStyleTag =
  | 'Casual'
  | 'Formal'
  | 'Streetwear'
  | 'Minimalist'
  | 'Smart Casual'
  | 'Ethnic / Traditional'
  | 'Luxury'
  | 'Sporty / Athleisure'
  | 'Business Professional'
  | 'Party Wear'
  | 'Vintage'
  | 'Korean Fashion Inspired';

export type StylingOccasion =
  | 'College'
  | 'Office'
  | 'Interviews'
  | 'Casual outings'
  | 'Parties'
  | 'Weddings'
  | 'Travel'
  | 'Festivals'
  | 'Sports'
  | 'Everyday wear';

export type GarmentSlotType =
  | 'Top'
  | 'Shirt'
  | 'T-shirt'
  | 'Kurti / Kurta'
  | 'Dress'
  | 'Jacket / Layer'
  | 'Bottom / Trousers'
  | 'Leggings / Denim'
  | 'Footwear'
  | 'Accessories';

export interface FashionProfileRecord {
  userId: string;
  preferredStyles: FashionStyleTag[];
  favouriteColours: string[];
  preferredCategories: string[];
  preferredBrandIds: string[];
  preferredOccasions: StylingOccasion[];
  budgetMin: number | null;
  budgetMax: number | null;
  budgetCurrency: 'INR' | 'USD';
  styleNotes: string;
  updatedAt?: string;
  savedLocallyOnly?: boolean;
}

export interface OutfitItemSpec {
  slotLabel: string;
  categoryGroup: ChartCategoryGroup;
  itemTitle: string;
  preferredColor: string;
  colorHex: string;
  brandId: string;
  brandName: string;
  recommendedSize: string;
  alternativeSize?: string | null;
  sizeConfidenceLabel: string;
  sizeStatusNote: string;
  fitGuidance: string;
  matchedProductId?: string | null;
  matchedProductPrice?: string | null;
  matchedProductSource?: 'live_catalog' | 'brand_storefront_guide';
  platformName: string;
  officialUrl: string;
  searchUrl: string;
}

export interface OutfitRecommendationSet {
  id: string;
  title: string;
  occasion: StylingOccasion;
  styles: FashionStyleTag[];
  colourPalette: Array<{ name: string; hex: string }>;
  rationale: string;
  weatherNote: string;
  budgetNote: string;
  items: OutfitItemSpec[];
  source: 'gemini_ai' | 'rule_based_fallback';
}

export interface SavedOutfitRecord {
  id: string;
  userId: string;
  title: string;
  collectionName: string;
  occasion: StylingOccasion;
  styles: FashionStyleTag[];
  colourPalette: Array<{ name: string; hex: string }>;
  items: OutfitItemSpec[];
  notes: string;
  aiGenerated: boolean;
  createdAt: string;
  updatedAt?: string;
  savedLocallyOnly?: boolean;
}

export type StylingHistoryEntryType =
  | 'chat'
  | 'outfit_recommendation'
  | 'occasion_look'
  | 'colour_combination';

export interface StylingHistoryRecord {
  id: string;
  userId: string;
  entryType: StylingHistoryEntryType;
  userPrompt: string;
  assistantReply: string;
  occasion?: StylingOccasion | null;
  styles: FashionStyleTag[];
  recommendedOutfits: OutfitRecommendationSet[];
  isFavourite: boolean;
  aiUsed: boolean;
  createdAt: string;
  savedLocallyOnly?: boolean;
}

export type StyleFeedbackRating = 'helpful' | 'not_helpful' | 'loved';

export interface StyleFeedbackRecord {
  id: string;
  userId: string;
  historyId?: string | null;
  outfitId?: string | null;
  rating: StyleFeedbackRating;
  notes: string;
  createdAt: string;
  savedLocallyOnly?: boolean;
}

export interface ColourPairingOption {
  harmonyType: 'Complementary' | 'Tonal / Monochrome' | 'Neutral Anchor' | 'Contrasting Accent';
  pairingName: string;
  recommendedPieces: string[];
  colors: Array<{ name: string; hex: string }>;
  stylingReason: string;
  bestOccasions: StylingOccasion[];
}

export interface ColourCoordinationResult {
  garmentPiece: string;
  baseColor: { name: string; hex: string };
  pairings: ColourPairingOption[];
  methodologyNote: string;
}

export interface StylistApiResponse {
  reply: string;
  outfits: OutfitRecommendationSet[];
  aiUsed: boolean;
  aiStatus: 'connected' | 'unavailable' | 'rate_limited' | 'error';
  aiError?: string;
  weatherStatus: 'user_supplied' | 'not_connected';
  weatherNote: string;
  groundingSummary: {
    usedMeasurementMetrics: string[];
    usedStyles: FashionStyleTag[];
    usedColours: string[];
    usedFitFeedbackCount: number;
    usedSavedProductsCount: number;
    liveCatalogMatchedCount: number;
  };
}

// ============================================================
// SMART SHOPPING INTELLIGENCE & PRICE COMPARISON TYPES
// ============================================================

export interface ExactCrossPlatformMatch {
  productId: string;
  platformId: string;
  platformName: string;
  priceNumeric: number;
  priceDisplay: string;
  currency: 'INR' | 'USD';
  discountDisplay?: string;
  deliveryInfo?: string;
  rating?: number;
  ratingCount?: number;
  officialUrl: string;
  lastUpdatedAt?: string;
  matchConfidence: 'exact_sku' | 'exact_group_key' | 'exact_brand_name';
  matchReason: string;
}

export interface ShoppingScoreFactor {
  key:
    | 'fit_compatibility'
    | 'price_competitiveness'
    | 'verified_quality'
    | 'style_preference'
    | 'budget_compatibility'
    | 'size_availability';
  label: string;
  score: number | null;
  status: 'calculated' | 'unavailable';
  detail: string;
}

export interface ShoppingScoreResult {
  status: 'calculated' | 'insufficient_information';
  totalScore: number | null;
  label: string;
  calculatedFactorCount: number;
  factors: ShoppingScoreFactor[];
  summaryNote: string;
}

export interface SmartAlternativeItem {
  id: string;
  kind: 'live_product' | 'brand_fit_guide';
  title: string;
  brandId: string;
  brandName: string;
  platformName: string;
  category: string;
  chartGroup: ChartCategoryGroup;
  priceDisplay: string | null;
  priceNumeric: number | null;
  currency: 'INR' | 'USD' | null;
  recommendedSize: string;
  hasReliableSizeChart: boolean;
  reasons: string[];
  officialUrl: string;
  searchUrl: string;
}

export interface ComparisonDifferenceHighlights {
  lowestPriceLabel: string | null;
  highestPriceLabel: string | null;
  priceSpreadNote: string | null;
  bestFitLabel: string | null;
  materialDifferences: string[];
  retailerCount: number;
}

export interface PriceWatchlistRecord {
  id: string;
  userId: string;
  productId: string;
  productName: string;
  brandName: string;
  platformName: string;
  targetPrice: number;
  currency: 'INR' | 'USD';
  currentPrice: number | null;
  officialUrl: string;
  status: 'active' | 'paused';
  lastCheckedAt: string | null;
  createdAt: string;
  updatedAt?: string;
  savedLocallyOnly?: boolean;
}

export interface PriceHistoryPoint {
  id: string;
  userId: string;
  watchlistId?: string | null;
  productId: string;
  platformName: string;
  priceNumeric: number;
  currency: 'INR' | 'USD';
  source: 'official_api' | 'affiliate_feed' | 'manual_check';
  recordedAt: string;
  savedLocallyOnly?: boolean;
}

export interface ShoppingAlertRecord {
  id: string;
  userId: string;
  watchlistId?: string | null;
  productId: string;
  productName: string;
  platformName: string;
  targetPrice: number;
  observedPrice: number;
  currency: 'INR' | 'USD';
  message: string;
  isRead: boolean;
  createdAt: string;
  savedLocallyOnly?: boolean;
}

export interface ShoppingCollectionItemRecord {
  id: string;
  collectionId: string;
  userId: string;
  productId: string;
  productName: string;
  brandName: string;
  platformName: string;
  recommendedSize: string;
  priceDisplay: string;
  officialUrl: string;
  notes: string;
  createdAt: string;
  savedLocallyOnly?: boolean;
}

export interface ShoppingCollectionRecord {
  id: string;
  userId: string;
  name: string;
  description: string;
  items: ShoppingCollectionItemRecord[];
  createdAt: string;
  updatedAt?: string;
  savedLocallyOnly?: boolean;
}

export interface RecentlyViewedProductRecord {
  id: string;
  userId: string;
  productId: string;
  productName: string;
  brandName: string;
  platformName: string;
  category: string;
  priceDisplay: string;
  officialUrl: string;
  viewedAt: string;
  savedLocallyOnly?: boolean;
}

export interface ProductComparisonSnapshot {
  id: string;
  userId: string;
  title: string;
  itemIds: string[];
  comparisonMode: 'live_products' | 'brand_guides';
  notes: string;
  createdAt: string;
  savedLocallyOnly?: boolean;
}

export type AccountStatus = 'active' | 'suspended' | 'deactivated';

export interface AdminOverviewMetrics {
  totalRegisteredUsers: number | null;
  activeUsersLast30d: number | null;
  newRegistrationsLast7d: number | null;
  newRegistrationsLast30d: number | null;
  totalBrands: number;
  activeBrands: number;
  verifiedBrands: number;
  verifiedSizeCharts: number;
  totalSizeCharts: number;
  shoppingPlatforms: number;
  liveProductListings: number;
  externalDiscoveryGuides: number;
  sizeComparisonsPerformed: number | null;
  sizeRecommendationsSaved: number | null;
  aiStylistInteractions: number | null;
  savedProductsCount: number | null;
  shoppingActivityCount: number | null;
  openSupportRequests: number | null;
  databaseServiceConnected: boolean;
  dataAvailabilityNote: string;
  generatedAt: string;
}

export interface AdminUserSummary {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  adminRoleName?: 'super_admin' | 'catalog_admin' | 'support_admin' | null;
  accountStatus: AccountStatus;
  fitPreference: FitPreference;
  preferredUnit: MeasurementUnit;
  createdAt: string;
  lastActiveAt: string | null;
  savedCount: number;
  recommendationCount: number;
  stylistCount: number;
}

export type SupportRequestCategory =
  | 'general'
  | 'size_chart_report'
  | 'broken_link'
  | 'account_privacy'
  | 'integration';

export type SupportRequestStatus = 'open' | 'in_review' | 'resolved' | 'closed';

export interface SupportRequestRecord {
  id: string;
  userId: string;
  userEmail: string;
  subject: string;
  category: SupportRequestCategory;
  message: string;
  status: SupportRequestStatus;
  adminNotes: string;
  resolvedBy?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminAnalyticsBundle {
  dateRangeDays: number | null;
  registrationTrend: Array<{ label: string; count: number }>;
  popularBrands: Array<{ name: string; count: number }>;
  popularCategories: Array<{ name: string; count: number }>;
  mostComparedItems: Array<{ label: string; count: number; type: string }>;
  featureUsage: Array<{ feature: string; count: number }>;
  platformUsage: Array<{ name: string; count: number }>;
  dataAvailable: boolean;
  emptyStateReason?: string;
}

export interface AdminServiceIntegrationRecord {
  id: string;
  serviceName: string;
  category: 'Database' | 'Authentication' | 'AI API' | 'Shopping API' | 'Affiliate Feed' | 'Backend';
  status: IntegrationHealthStatus;
  lastSuccessfulCheck: string | null;
  lastError: string | null;
  missingConfig: string[];
  limitations: string;
  checkedAt: string;
}

export interface AdminAuditLogEntry {
  id: string;
  adminUserId: string | null;
  adminEmail: string;
  action: string;
  entityType:
    | 'auth_access'
    | 'user_account'
    | 'admin_role'
    | 'brand'
    | 'platform'
    | 'brand_platform'
    | 'category'
    | 'product'
    | 'size_chart'
    | 'integration'
    | 'support_request'
    | 'support_ticket'
    | 'customer_feedback'
    | 'feature_request'
    | 'bug_report'
    | 'support_announcement'
    | 'platform_settings';
  entityId: string;
  summary: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface AdminCatalogDiagnostics {
  duplicateBrands: Array<{ name: string; ids: string[] }>;
  duplicateProducts: Array<{ key: string; ids: string[] }>;
  missingProductInfo: Array<{ id: string; name: string; missingFields: string[] }>;
  invalidUrls: Array<{ entityType: string; id: string; name: string; url: string }>;
  sizeChartQuality: Array<{
    chartId: string;
    brandId: string;
    brandName: string;
    categoryGroup: ChartCategoryGroup;
    gender: GenderAgeGroup;
    rowCount: number;
    hasSourceUrl: boolean;
    completenessPct: number;
    verificationStatus: SizeChartVerificationStatus;
    lastUpdatedDate: string;
  }>;
}

export interface PlatformSettingsConfig {
  defaultSizingSystem: SizingSystemCode;
  allowNewRegistrations: boolean;
  aiStylistEnabled: boolean;
  maintenanceNotice: string;
  supportContactNote: string;
  showExternalSearchGuides: boolean;
}

// ============================================================
// CUSTOMER EXPERIENCE, SUPPORT, FEEDBACK & BUG REPORTING TYPES
// ============================================================

export type SupportTicketCategory =
  | 'Account & Login'
  | 'Measurement Profile'
  | 'Size Recommendation'
  | 'Brand & Size Chart'
  | 'Product & Shopping'
  | 'AI Stylist'
  | 'Wishlist & Saved Items'
  | 'Payment or Retailer Redirect'
  | 'Technical Issue'
  | 'Other';

export type SupportTicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type SupportTicketStatus =
  | 'Open'
  | 'In Progress'
  | 'Waiting for User'
  | 'Resolved'
  | 'Closed';

export interface SupportAttachmentRecord {
  id: string;
  ticketId?: string | null;
  bugReportId?: string | null;
  userId: string;
  fileName: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  byteSize: number;
  dataUrl: string;
  createdAt: string;
}

export interface SupportMessageRecord {
  id: string;
  ticketId: string;
  senderId?: string | null;
  senderRole: 'user' | 'admin';
  senderLabel: string;
  message: string;
  createdAt: string;
}

export interface SupportTicketRecord {
  id: string;
  ticketCode: string;
  userId: string;
  userEmail: string;
  subject: string;
  category: SupportTicketCategory;
  description: string;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  assignedTo?: string | null;
  assignedEmail?: string;
  firstResponseAt?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  messages?: SupportMessageRecord[];
  attachments?: SupportAttachmentRecord[];
}

export type CustomerFeedbackCategory =
  | 'Overall Experience'
  | 'Size Recommendation Accuracy'
  | 'AI Stylist Usefulness'
  | 'Product Discovery'
  | 'Shopping Experience'
  | 'Website Usability';

export interface CustomerFeedbackRecord {
  id: string;
  userId: string;
  category: CustomerFeedbackCategory;
  rating: number;
  writtenFeedback: string;
  suggestions: string;
  createdAt: string;
}

export type FeatureRequestCategory =
  | 'Size & Fit Intelligence'
  | 'Brand & Size Charts'
  | 'AI Personal Stylist'
  | 'Smart Shopping & Deals'
  | 'Wardrobe & Collections'
  | 'Account & Accessibility'
  | 'Other';

export type FeatureRequestStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Planned'
  | 'In Development'
  | 'Released'
  | 'Not Planned';

export interface FeatureRequestRecord {
  id: string;
  userId: string;
  title: string;
  normalizedTitle?: string;
  problemStatement: string;
  category: FeatureRequestCategory;
  status: FeatureRequestStatus;
  isPublic: boolean;
  voteCount: number;
  hasVoted: boolean;
  adminNotes?: string;
  createdAt: string;
  updatedAt?: string;
}

export type BugReportStatus = 'Open' | 'Investigating' | 'Fixed' | 'Closed';

export interface BugReportDeviceMetadata {
  browserFamily?: string;
  osFamily?: string;
  viewport?: string;
  locale?: string;
}

export interface BugReportRecord {
  id: string;
  userId: string;
  title: string;
  description: string;
  affectedPage: string;
  deviceInfo: BugReportDeviceMetadata;
  deviceConsented: boolean;
  status: BugReportStatus;
  adminNotes?: string;
  createdAt: string;
  updatedAt?: string;
  attachments?: SupportAttachmentRecord[];
}

export type SupportNotificationCategory =
  | 'support_ticket_update'
  | 'support_reply'
  | 'feedback_confirmation'
  | 'feature_request_update'
  | 'support_announcement';

export interface SupportNotificationRecord {
  id: string;
  userId: string;
  category: SupportNotificationCategory;
  title: string;
  message: string;
  actionView: InAppNotification['actionView'];
  referenceId: string;
  isRead: boolean;
  createdAt: string;
}

export interface AdminSupportAnalyticsBundle {
  totalTickets: number | null;
  openTickets: number | null;
  inProgressTickets: number | null;
  waitingTickets: number | null;
  resolvedTickets: number | null;
  closedTickets: number | null;
  averageResolutionHours: number | null;
  averageFirstResponseHours: number | null;
  mostReportedIssues: Array<{ category: string; count: number }>;
  totalFeedbackCount: number | null;
  averageSatisfactionRating: number | null;
  feedbackByCategory: Array<{ category: string; count: number; avgRating: number | null }>;
  commonComplaints: Array<{ topic: string; count: number }>;
  totalFeatureRequests: number | null;
  popularFeatureRequests: Array<{ id: string; title: string; status: FeatureRequestStatus; votes: number }>;
  totalBugReports: number | null;
  openBugReports: number | null;
  dataAvailable: boolean;
  note: string;
  generatedAt: string;
}




