import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BRAND_PLATFORM_LINKS,
  BRAND_SIZE_CHARTS,
  BRANDS,
  DEMO_PRODUCTS,
  PRODUCT_CATEGORIES,
  SHOPPING_PLATFORMS,
} from './src/shared/catalogData.ts';
import {
  buildFitDnaSummary,
  compareBrandSizes,
  computeSizeRecommendation,
  getGeneralInternationalConversions,
} from './src/shared/sizingEngine.ts';
import type {
  BodyMeasurementInput,
  BrandSizeChart,
  ChartCategoryGroup,
  FashionProfileRecord,
  FashionStyleTag,
  FitFeedbackRecord,
  FitPreference,
  GenderAgeGroup,
  SavedProductRecord,
  SizingSystemCode,
  StylingOccasion,
} from './src/shared/types.ts';
import {
  analyzeColourCoordination,
  FASHION_STYLE_CATALOG,
  STYLING_OCCASION_CATALOG,
  type StylistChatTurn,
} from './src/shared/stylistEngine.ts';
import { runServerStylist } from './server/geminiStylist.ts';
import { cleanEnvValue, normalizeSupabaseProjectUrl } from './src/shared/supabaseConfig.ts';
import type { PlatformSettingsConfig, SupportRequestRecord } from './src/shared/types.ts';
import {
  BUG_REPORT_STATUSES,
  createBugReportForUser,
  createFeatureRequestForUser,
  createSupportNotification,
  createUserSupportTicket,
  CUSTOMER_FEEDBACK_CATEGORIES,
  FEATURE_REQUEST_CATEGORIES,
  FEATURE_REQUEST_STATUSES,
  listFeatureRequestsForUser,
  listUserBugReports,
  listUserFeedback,
  listUserSupportNotifications,
  listUserSupportTickets,
  postUserTicketReply,
  sanitizeDeviceMetadata,
  submitUserFeedback,
  SUPPORT_TICKET_CATEGORIES,
  SUPPORT_TICKET_PRIORITIES,
  SUPPORT_TICKET_STATUSES,
  toggleFeatureRequestVoteForUser,
  validateSafeImageAttachment,
} from './server/supportCenter.ts';

dotenv.config({ path: '.env.local' });
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_PUBLIC_PLATFORM_SETTINGS: PlatformSettingsConfig = {
  defaultSizingSystem: 'IN',
  allowNewRegistrations: true,
  aiStylistEnabled: true,
  maintenanceNotice: '',
  supportContactNote: 'Submit support inquiries from Account Settings or Contact page.',
  showExternalSearchGuides: true,
};

async function loadPublicPlatformSettings(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  dbClient: SupabaseClient<any> | null
): Promise<PlatformSettingsConfig> {
  if (!dbClient) return { ...DEFAULT_PUBLIC_PLATFORM_SETTINGS };
  try {
    const { data, error } = await dbClient
      .from('platform_settings')
      .select('value')
      .eq('key', 'global_config')
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      return {
        ...DEFAULT_PUBLIC_PLATFORM_SETTINGS,
        ...(data.value as Partial<PlatformSettingsConfig>),
      };
    }
  } catch {
    // Fallback cleanly to defaults
  }
  return { ...DEFAULT_PUBLIC_PLATFORM_SETTINGS };
}

async function fetchUserSupportRequests(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  dbClient: SupabaseClient<any> | null,
  userId: string
): Promise<{ requests: SupportRequestRecord[]; tablePending: boolean }> {
  if (!dbClient) return { requests: [], tablePending: true };
  try {
    const { data, error } = await dbClient
      .from('support_requests')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) {
      const msg = String(error.message || '').toLowerCase();
      if (msg.includes('does not exist') || msg.includes('schema cache')) {
        return { requests: [], tablePending: true };
      }
      return { requests: [], tablePending: false };
    }
    const mapped: SupportRequestRecord[] = (data || []).map((row) => ({
      id: String(row.id),
      userId: String(row.user_id),
      userEmail: String(row.user_email || ''),
      subject: String(row.subject || ''),
      category: row.category as SupportRequestRecord['category'],
      message: String(row.message || ''),
      status: row.status as SupportRequestRecord['status'],
      adminNotes: String(row.admin_notes || ''),
      resolvedBy: typeof row.resolved_by === 'string' ? row.resolved_by : null,
      resolvedAt: typeof row.resolved_at === 'string' ? row.resolved_at : null,
      createdAt: String(row.created_at || ''),
      updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
    }));
    return { requests: mapped, tablePending: false };
  } catch {
    return { requests: [], tablePending: true };
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let cachedServerClient: SupabaseClient<any> | null = null;
let cachedClientKey = '';

function getServerSupabaseConfig() {
  const rawUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const rawAnon = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
  const urlNorm = normalizeSupabaseProjectUrl(rawUrl);
  const supabaseAnonKey = cleanEnvValue(rawAnon);

  return {
    supabaseUrl: urlNorm.origin || '',
    supabaseAnonKey,
    hadPathStripped: urlNorm.hadPathStripped,
    configError: urlNorm.error,
  };
}

function getReusableServerSupabaseClient() {
  const { supabaseUrl, supabaseAnonKey } = getServerSupabaseConfig();
  if (!supabaseUrl || !supabaseAnonKey) return null;
  const cacheKey = `${supabaseUrl}::${supabaseAnonKey.slice(0, 12)}`;
  if (!cachedServerClient || cachedClientKey !== cacheKey) {
    cachedServerClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    cachedClientKey = cacheKey;
  }
  return cachedServerClient;
}

interface VerifiedUser {
  id: string;
  email: string | null;
  emailVerified: boolean;
}

interface AuthRequest extends Request {
  user?: VerifiedUser;
  accessToken?: string;
}

function getScopedUserSupabaseClient(token: string) {
  const { supabaseUrl, supabaseAnonKey } = getServerSupabaseConfig();
  if (!supabaseUrl || !supabaseAnonKey) return null;
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getServerAdminSupabaseClient() {
  const { supabaseUrl } = getServerSupabaseConfig();
  const serviceRoleKey = cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY || '');
  if (
    !supabaseUrl ||
    !serviceRoleKey ||
    /^(MY_SERVICE_ROLE_KEY|YOUR_SUPABASE_SERVICE_ROLE_KEY|<.*>)$/i.test(serviceRoleKey)
  ) {
    return null;
  }
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

interface RateBucket {
  count: number;
  resetAt: number;
}

function createSlidingRateLimiter(opts: { windowMs: number; max: number; label: string }) {
  const buckets = new Map<string, RateBucket>();
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    // Periodically prune expired buckets to keep memory bounded
    if (buckets.size > 2000) {
      for (const [key, entry] of buckets.entries()) {
        if (entry.resetAt <= now) buckets.delete(key);
      }
    }

    const fwd = req.headers['x-forwarded-for'];
    const rawIp =
      typeof fwd === 'string'
        ? fwd.split(',')[0].trim()
        : Array.isArray(fwd)
        ? fwd[0]
        : req.ip || 'unknown';
    const ipKey = `${opts.label}:${rawIp || 'unknown'}`;

    const existing = buckets.get(ipKey);
    const bucket: RateBucket =
      existing && existing.resetAt > now
        ? existing
        : { count: 0, resetAt: now + opts.windowMs };

    bucket.count += 1;
    buckets.set(ipKey, bucket);

    const remaining = Math.max(0, opts.max - bucket.count);
    res.setHeader('X-RateLimit-Limit', String(opts.max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)));

    if (bucket.count > opts.max) {
      res.status(429).json({
        error: `Too many requests (${opts.label}). Please wait a moment and try again.`,
      });
      return;
    }
    next();
  };
}

function getConfiguredAllowedOrigins(): string[] {
  const raw = cleanEnvValue(process.env.CORS_ALLOWED_ORIGINS || '');
  if (!raw) return [];
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .flatMap((entry) => {
      try {
        const parsed = new URL(entry);
        if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))) {
          return [parsed.origin];
        }
      } catch {
        // ignore invalid origin entries
      }
      return [];
    });
}

function resolvePublicBaseUrl(req: Request): string {
  const configuredAppUrl = cleanEnvValue(process.env.APP_URL || '');
  if (configuredAppUrl && configuredAppUrl !== 'MY_APP_URL') {
    try {
      const parsed = new URL(configuredAppUrl);
      if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))) {
        return parsed.origin;
      }
    } catch {
      // fallback to request host
    }
  }
  const rawHost = (req.headers.host || '').trim();
  if (rawHost) {
    const isLocal = rawHost.startsWith('localhost') || rawHost.startsWith('127.0.0.1');
    const proto = isLocal ? (req.protocol === 'https' ? 'https' : 'http') : 'https';
    return `${proto}://${rawHost}`;
  }
  return 'https://ais-pre-jvzjibw42yiwgsqvxsxxxl-175145887027.asia-northeast1.run.app';
}

function isAllowedCorsOrigin(origin: string, req: Request): boolean {
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const reqHost = (req.headers.host || '').toLowerCase();
    if (reqHost && parsed.host.toLowerCase() === reqHost) return true;

    const configuredAppUrl = cleanEnvValue(process.env.APP_URL || '');
    if (configuredAppUrl && configuredAppUrl !== 'MY_APP_URL') {
      try {
        if (new URL(configuredAppUrl).origin === parsed.origin) return true;
      } catch {
        // ignore invalid APP_URL
      }
    }

    if (getConfiguredAllowedOrigins().includes(parsed.origin)) {
      return true;
    }

    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1') return true;
    if (parsed.protocol === 'https:' && (host.endsWith('.run.app') || host.endsWith('.aistudio.google.com'))) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function isValidPublicHttpsUrl(raw: unknown): boolean {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

interface CatalogOverrideEntry {
  id: string;
  entityType: 'brand' | 'platform' | 'brand_platform' | 'category' | 'product' | 'size_chart';
  payload: Record<string, unknown>;
  updatedAt?: string;
}

const serverCatalogOverrides = new Map<string, CatalogOverrideEntry>();

const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { supabaseUrl, supabaseAnonKey, configError } = getServerSupabaseConfig();
  if (!supabaseUrl || !supabaseAnonKey) {
    res.status(503).json({
      error: configError || 'Supabase authentication is not configured yet in environment variables.',
    });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Invalid authorization header' });
    return;
  }

  try {
    const supabase = getReusableServerSupabaseClient();
    if (!supabase) {
      res.status(503).json({ error: 'Supabase client unavailable' });
      return;
    }
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) {
      res.status(401).json({ error: 'Invalid or expired authentication token' });
      return;
    }

    req.user = {
      id: data.user.id,
      email: data.user.email ?? null,
      emailVerified: Boolean(data.user.email_confirmed_at),
    };
    req.accessToken = token;
    next();
  } catch {
    res.status(401).json({ error: 'Unable to verify authentication session' });
  }
};

async function loadMergedCatalogOverrides(): Promise<CatalogOverrideEntry[]> {
  const merged = new Map<string, CatalogOverrideEntry>();
  const supabase = getReusableServerSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('catalog_overrides')
        .select('id, entity_type, payload, updated_at')
        .order('updated_at', { ascending: true })
        .limit(400);
      if (!error && Array.isArray(data)) {
        for (const row of data as Array<{
          id?: unknown;
          entity_type?: unknown;
          payload?: unknown;
          updated_at?: unknown;
        }>) {
          if (
            typeof row.id === 'string' &&
            typeof row.entity_type === 'string' &&
            row.payload &&
            typeof row.payload === 'object'
          ) {
            merged.set(row.id, {
              id: row.id,
              entityType: row.entity_type as CatalogOverrideEntry['entityType'],
              payload: row.payload as Record<string, unknown>,
              updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
            });
          }
        }
      }
    } catch {
      // catalog_overrides optional before migration 004
    }
  }
  for (const [id, entry] of serverCatalogOverrides.entries()) {
    merged.set(id, entry);
  }
  return Array.from(merged.values());
}

function applyOverridesByType<T extends { id: string }>(
  base: T[],
  overrides: CatalogOverrideEntry[],
  entityType: CatalogOverrideEntry['entityType']
): T[] {
  const map = new Map<string, T>();
  for (const item of base) map.set(item.id, item);
  for (const ov of overrides) {
    if (ov.entityType === entityType) {
      const candidate = ov.payload as unknown as T;
      if (candidate && typeof candidate.id === 'string') {
        map.set(candidate.id, candidate);
      }
    }
  }
  return Array.from(map.values());
}

function sanitizeSearch(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase().slice(0, 80) : '';
}

function parseMeasurementPayload(raw: unknown): BodyMeasurementInput | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const clampNum = (v: unknown, min: number, max: number): number | null => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < min || n > max) return null;
    return Math.round(n * 10) / 10;
  };

  const rawCat = obj.measurementCategory;
  const measurementCategory =
    rawCat === 'Womens' || rawCat === 'Mens' || rawCat === 'Footwear' ? rawCat : undefined;

  return {
    unit: obj.unit === 'in' ? 'in' : 'cm',
    measurementCategory,
    heightCm: clampNum(obj.heightCm, 40, 260),
    weightKg: clampNum(obj.weightKg, 10, 300),
    chestCm: clampNum(obj.chestCm, 35, 200),
    bustCm: clampNum(obj.bustCm, 35, 200),
    underbustCm: clampNum(obj.underbustCm, 35, 180),
    waistCm: clampNum(obj.waistCm, 30, 200),
    hipsCm: clampNum(obj.hipsCm, 35, 220),
    shoulderCm: clampNum(obj.shoulderCm, 20, 90),
    neckCm: clampNum(obj.neckCm, 20, 70),
    sleeveLengthCm: clampNum(obj.sleeveLengthCm, 30, 105),
    armCircumferenceCm: clampNum(obj.armCircumferenceCm, 14, 80),
    inseamCm: clampNum(obj.inseamCm, 25, 130),
    thighCm: clampNum(obj.thighCm, 25, 120),
    footLengthCm: clampNum(obj.footLengthCm, 10, 38),
    footWidthCm: clampNum(obj.footWidthCm, 5, 18),
  };
}

function isValidFitPreference(v: unknown): v is FitPreference {
  return v === 'Slim' || v === 'Regular' || v === 'Relaxed' || v === 'Oversized';
}

function sanitizeFitFeedbackList(raw: unknown): FitFeedbackRecord[] {
  if (!Array.isArray(raw)) return [];
  const validTypes = new Set([
    'Too tight',
    'Too loose',
    'Perfect fit',
    'Too long',
    'Too short',
    'Comfortable',
    'Not comfortable',
    'Uncomfortable',
    'Other fit issue',
  ]);
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 100)
    .map((item, idx) => ({
      id: typeof item.id === 'string' ? item.id : `fb-${idx}`,
      userId: typeof item.userId === 'string' ? item.userId : '',
      brandId: typeof item.brandId === 'string' ? item.brandId : '',
      brandName: typeof item.brandName === 'string' ? item.brandName : '',
      category: typeof item.category === 'string' ? item.category : '',
      recommendedSize: typeof item.recommendedSize === 'string' ? item.recommendedSize : '',
      wornSize: typeof item.wornSize === 'string' ? item.wornSize : '',
      feedbackType: validTypes.has(String(item.feedbackType))
        ? (item.feedbackType as FitFeedbackRecord['feedbackType'])
        : 'Perfect fit',
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
    }))
    .filter((f) => f.brandId && f.category);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security response headers (preserving AI Studio iframe compatibility & OAuth popups)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  // Origin-aware CORS policy for /api routes
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (typeof origin === 'string' && isAllowedCorsOrigin(origin, req)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // General & endpoint-specific rate limiting
  const apiRateLimiter = createSlidingRateLimiter({ windowMs: 60_000, max: 180, label: 'api' });
  const stylistRateLimiter = createSlidingRateLimiter({
    windowMs: 60_000,
    max: 24,
    label: 'stylist',
  });
  const sensitiveAccountLimiter = createSlidingRateLimiter({
    windowMs: 60_000,
    max: 15,
    label: 'account',
  });
  const monitoringLimiter = createSlidingRateLimiter({
    windowMs: 60_000,
    max: 20,
    label: 'monitoring',
  });
  app.use('/api', apiRateLimiter);
  app.use('/api/stylist/chat', stylistRateLimiter);
  app.use('/api/stylist/recommend', stylistRateLimiter);
  app.use('/api/account', sensitiveAccountLimiter);
  app.use('/api/monitoring', monitoringLimiter);

  app.use(express.json({ limit: '768kb' }));

  // Readiness & optional deep connectivity health endpoint (returns zero secrets or PII)
  app.get('/api/health', async (req, res) => {
    const { supabaseUrl, supabaseAnonKey, configError } = getServerSupabaseConfig();
    const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey && !configError);
    const supabaseAdminConfigured = Boolean(getServerAdminSupabaseClient());
    const rawGemini = cleanEnvValue(process.env.GEMINI_API_KEY || '');
    const geminiConfigured = Boolean(rawGemini && rawGemini !== 'MY_GEMINI_API_KEY');

    let databaseReachable: boolean | undefined;
    let schemaReady: boolean | undefined;
    let missingTables: string[] | undefined;

    if (req.query.deep === '1') {
      const client = getReusableServerSupabaseClient();
      if (!client) {
        databaseReachable = false;
        schemaReady = false;
      } else {
        const coreTables: Array<{ name: string; pk: string }> = [
          { name: 'user_profiles', pk: 'id' },
          { name: 'body_measurements', pk: 'id' },
          { name: 'measurement_history', pk: 'id' },
          { name: 'fit_feedback', pk: 'id' },
          { name: 'wardrobe_passport', pk: 'id' },
          { name: 'recommendation_history', pk: 'id' },
          { name: 'size_comparison_history', pk: 'id' },
          { name: 'fashion_profiles', pk: 'user_id' },
          { name: 'saved_outfits', pk: 'id' },
          { name: 'styling_history', pk: 'id' },
        ];
        const missing: string[] = [];
        let reachedApi = false;

        try {
          const results = await Promise.all(
            coreTables.map(async ({ name, pk }) => {
              const { error } = await client.from(name).select(pk).limit(1);
              return { tableName: name, error };
            })
          );

          for (const { tableName, error } of results) {
            if (!error) {
              reachedApi = true;
              continue;
            }
            const code = typeof error.code === 'string' ? error.code : '';
            const msg = typeof error.message === 'string' ? error.message.toLowerCase() : '';
            if (
              code === 'PGRST205' ||
              code === '42P01' ||
              msg.includes('could not find the table') ||
              msg.includes('does not exist')
            ) {
              reachedApi = true;
              missing.push(tableName);
            } else if (code === '42501' || msg.includes('permission denied') || msg.includes('row-level security')) {
              // RLS protected table exists and responded cleanly
              reachedApi = true;
            }
          }

          databaseReachable = reachedApi;
          schemaReady = reachedApi && missing.length === 0;
          missingTables = missing;
        } catch {
          databaseReachable = false;
          schemaReady = false;
        }
      }
    }

    const healthy = databaseReachable !== false && schemaReady !== false;
    res.status(healthy ? 200 : 503).json({
      status: healthy ? 'ok' : 'degraded',
      brand: 'FITORA',
      environment: process.env.NODE_ENV === 'production' ? 'production' : 'development',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      checks: {
        supabaseConfigured,
        supabaseAdminConfigured,
        geminiConfigured,
        catalogBrands: BRANDS.length,
        ...(databaseReachable !== undefined ? { databaseReachable } : {}),
        ...(schemaReady !== undefined ? { schemaReady } : {}),
        ...(missingTables !== undefined ? { missingTables } : {}),
      },
    });
  });

  // Privacy-safe lightweight client crash monitoring (logs sanitized metadata without PII)
  app.post('/api/monitoring/client-error', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : null;
    if (!body || typeof body.message !== 'string' || !body.message.trim()) {
      res.status(400).json({ error: 'Invalid error report payload.' });
      return;
    }

    const allowedTypes = new Set(['react-boundary', 'window-error', 'unhandled-rejection']);
    const errorType =
      typeof body.errorType === 'string' && allowedTypes.has(body.errorType)
        ? body.errorType
        : 'window-error';
    const view =
      typeof body.view === 'string'
        ? body.view.replace(/[^a-z0-9_-]/gi, '').slice(0, 48) || 'app'
        : 'app';
    const sanitizedMessage = body.message
      .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, '[redacted-token]')
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
      .replace(/https?:\/\/[^\s?]+\?[^\s]+/gi, (match) => match.split('?')[0])
      .trim()
      .slice(0, 200);

    console.error(
      JSON.stringify({
        event: 'FITORA_CLIENT_ERROR',
        timestamp: new Date().toISOString(),
        errorType,
        view,
        message: sanitizedMessage,
      })
    );

    res.status(200).json({ recorded: true });
  });

  // Public Supabase client configuration (exposes ONLY root public URL + Anon Key, never service role key)
  app.get('/api/config/public', (_req, res) => {
    const { supabaseUrl, supabaseAnonKey, configError } = getServerSupabaseConfig();
    res.json({
      supabaseUrl: supabaseUrl || '',
      supabaseAnonKey: supabaseAnonKey || '',
      configured: Boolean(supabaseUrl && supabaseAnonKey),
      configError: configError || null,
    });
  });

  // Authenticated session identity verification
  app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    res.json({
      uid: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
    });
  });

  // Public non-secret platform configuration
  app.get('/api/settings/public', async (_req, res) => {
    const settings = await loadPublicPlatformSettings(getReusableServerSupabaseClient());
    res.json({ settings });
  });

  // User support requests (authenticated users create & track their own inquiries)
  app.get('/api/support-requests/mine', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }
    const { requests, tablePending } = await fetchUserSupportRequests(scopedClient, req.user.id);
    res.json({
      requests,
      tablePending,
    });
  });

  app.post('/api/support-requests', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 160) : '';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : '';
    const allowedCats = new Set([
      'general',
      'size_chart_report',
      'broken_link',
      'account_privacy',
      'integration',
    ]);
    const category =
      typeof body.category === 'string' && allowedCats.has(body.category)
        ? body.category
        : 'general';

    if (subject.length < 3 || message.length < 5) {
      res.status(400).json({ error: 'Subject (min 3 chars) and details (min 5 chars) are required.' });
      return;
    }

    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }

    const { data, error } = await scopedClient
      .from('support_requests')
      .insert({
        user_id: req.user.id,
        user_email: req.user.email || '',
        subject,
        category,
        message,
        status: 'open',
      })
      .select('*')
      .single();

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('does not exist') || msg.includes('schema cache')) {
        res.status(503).json({
          error: 'Support requests table is not initialized yet. Apply supabase/migrations/013_fitora_complete_database_repair.sql in Supabase.',
        });
        return;
      }
      res.status(500).json({ error: 'Unable to submit support request.' });
      return;
    }

    res.status(201).json({
      request: {
        id: String(data.id),
        userId: String(data.user_id),
        userEmail: String(data.user_email || ''),
        subject: String(data.subject || ''),
        category: data.category,
        message: String(data.message || ''),
        status: data.status,
        adminNotes: String(data.admin_notes || ''),
        createdAt: String(data.created_at),
      },
    });
  });

  // ============================================================
  // CUSTOMER EXPERIENCE, SUPPORT TICKETS, FEEDBACK, FEATURE REQUESTS & BUG REPORTS
  // ============================================================

  app.get('/api/support/tickets', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }
    try {
      const result = await listUserSupportTickets(scopedClient, req.user.id);
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Unable to load your support tickets.' });
    }
  });

  app.post('/api/support/tickets', requireAuth, sensitiveAccountLimiter, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 180) : '';
    const description =
      typeof body.description === 'string' ? body.description.trim().slice(0, 4000) : '';
    const category = SUPPORT_TICKET_CATEGORIES.includes(
      body.category as (typeof SUPPORT_TICKET_CATEGORIES)[number]
    )
      ? (body.category as (typeof SUPPORT_TICKET_CATEGORIES)[number])
      : null;
    const priority = SUPPORT_TICKET_PRIORITIES.includes(
      body.priority as (typeof SUPPORT_TICKET_PRIORITIES)[number]
    )
      ? (body.priority as (typeof SUPPORT_TICKET_PRIORITIES)[number])
      : 'Medium';

    if (subject.length < 3) {
      res.status(400).json({ error: 'Ticket subject must be at least 3 characters.' });
      return;
    }
    if (!category) {
      res.status(400).json({ error: 'Please select a valid support ticket category.' });
      return;
    }
    if (description.length < 10) {
      res.status(400).json({ error: 'Please provide at least 10 characters describing the issue.' });
      return;
    }

    const attachmentCheck = validateSafeImageAttachment(body.attachment);
    if (!attachmentCheck.valid) {
      res.status(400).json({ error: attachmentCheck.error || 'Invalid attachment.' });
      return;
    }

    try {
      const ticket = await createUserSupportTicket(scopedClient, {
        userId: req.user.id,
        userEmail: req.user.email || '',
        subject,
        category,
        description,
        priority,
        attachment: attachmentCheck.attachment,
      });
      res.status(201).json({ ticket });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('does not exist') || msg.includes('schema cache')) {
        res.status(503).json({
          error: 'Support tickets table is not initialized yet. Apply supabase/migrations/013_fitora_complete_database_repair.sql in Supabase.',
        });
        return;
      }
      res.status(500).json({ error: 'Unable to submit support ticket.' });
    }
  });

  app.post('/api/support/tickets/:id/messages', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const ticketId = typeof req.params.id === 'string' ? req.params.id.trim().slice(0, 80) : '';
    const body = (req.body || {}) as Record<string, unknown>;
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 3000) : '';
    if (!ticketId || message.length < 1) {
      res.status(400).json({ error: 'Ticket id and non-empty message are required.' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }
    try {
      const reply = await postUserTicketReply(scopedClient, {
        userId: req.user.id,
        userLabel: req.user.email?.split('@')[0] || 'Member',
        ticketId,
        message,
      });
      res.status(201).json({ message: reply });
    } catch (err: unknown) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to post ticket reply.',
      });
    }
  });

  app.get('/api/feedback', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }
    try {
      const result = await listUserFeedback(scopedClient, req.user.id);
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Unable to load your feedback history.' });
    }
  });

  app.post('/api/feedback', requireAuth, sensitiveAccountLimiter, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const category = CUSTOMER_FEEDBACK_CATEGORIES.includes(
      body.category as (typeof CUSTOMER_FEEDBACK_CATEGORIES)[number]
    )
      ? (body.category as (typeof CUSTOMER_FEEDBACK_CATEGORIES)[number])
      : null;
    const rating = Number(body.rating);
    const writtenFeedback =
      typeof body.writtenFeedback === 'string' ? body.writtenFeedback.trim().slice(0, 2500) : '';
    const suggestions =
      typeof body.suggestions === 'string' ? body.suggestions.trim().slice(0, 1500) : '';

    if (!category) {
      res.status(400).json({ error: 'Please choose a valid feedback category.' });
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Please select a star rating between 1 and 5.' });
      return;
    }
    if (writtenFeedback.length < 3) {
      res.status(400).json({ error: 'Please share at least a brief written comment (min 3 characters).' });
      return;
    }

    try {
      const feedback = await submitUserFeedback(scopedClient, {
        userId: req.user.id,
        category,
        rating,
        writtenFeedback,
        suggestions,
      });
      res.status(201).json({ feedback });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('does not exist') || msg.includes('schema cache')) {
        res.status(503).json({ error: 'Feedback table is not initialized yet. Apply supabase/migrations/013_fitora_complete_database_repair.sql in Supabase.' });
        return;
      }
      res.status(500).json({ error: 'Unable to save feedback.' });
    }
  });

  app.get('/api/feature-requests', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }
    try {
      const result = await listFeatureRequestsForUser(scopedClient, req.user.id);
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Unable to load feature requests.' });
    }
  });

  app.post('/api/feature-requests', requireAuth, sensitiveAccountLimiter, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 160) : '';
    const problemStatement =
      typeof body.problemStatement === 'string' ? body.problemStatement.trim().slice(0, 2500) : '';
    const category = FEATURE_REQUEST_CATEGORIES.includes(
      body.category as (typeof FEATURE_REQUEST_CATEGORIES)[number]
    )
      ? (body.category as (typeof FEATURE_REQUEST_CATEGORIES)[number])
      : 'Other';

    if (title.length < 4 || problemStatement.length < 10) {
      res.status(400).json({
        error: 'Feature title (min 4 chars) and problem explanation (min 10 chars) are required.',
      });
      return;
    }

    try {
      const result = await createFeatureRequestForUser(
        scopedClient,
        getServerAdminSupabaseClient(),
        {
          userId: req.user.id,
          title,
          problemStatement,
          category,
        }
      );
      if (result.error) {
        res.status(result.duplicateId ? 409 : 400).json({
          error: result.error,
          duplicateId: result.duplicateId || null,
        });
        return;
      }
      res.status(201).json({ request: result.request });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('does not exist') || msg.includes('schema cache')) {
        res.status(503).json({ error: 'Feature requests table is not initialized yet. Apply supabase/migrations/013_fitora_complete_database_repair.sql in Supabase.' });
        return;
      }
      res.status(500).json({ error: 'Unable to submit feature request.' });
    }
  });

  app.post('/api/feature-requests/:id/vote', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const requestId = typeof req.params.id === 'string' ? req.params.id.trim().slice(0, 80) : '';
    if (!requestId) {
      res.status(400).json({ error: 'Feature request id required.' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }
    try {
      const outcome = await toggleFeatureRequestVoteForUser(scopedClient, {
        userId: req.user.id,
        requestId,
      });
      res.json(outcome);
    } catch (err: unknown) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to update vote.',
      });
    }
  });

  app.get('/api/bug-reports', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }
    try {
      const result = await listUserBugReports(scopedClient, req.user.id);
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Unable to load bug reports.' });
    }
  });

  app.post('/api/bug-reports', requireAuth, sensitiveAccountLimiter, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 180) : '';
    const description =
      typeof body.description === 'string' ? body.description.trim().slice(0, 4000) : '';
    const affectedPage =
      typeof body.affectedPage === 'string' ? body.affectedPage.trim().slice(0, 120) : '';
    const deviceConsented = body.deviceConsented === true;
    const deviceInfo = sanitizeDeviceMetadata(body.deviceInfo, deviceConsented);

    if (title.length < 4 || description.length < 10 || affectedPage.length < 2) {
      res.status(400).json({
        error: 'Bug title (min 4 chars), affected page, and description (min 10 chars) are required.',
      });
      return;
    }

    const attachmentCheck = validateSafeImageAttachment(body.attachment);
    if (!attachmentCheck.valid) {
      res.status(400).json({ error: attachmentCheck.error || 'Invalid screenshot attachment.' });
      return;
    }

    try {
      const report = await createBugReportForUser(scopedClient, {
        userId: req.user.id,
        title,
        description,
        affectedPage,
        deviceConsented,
        deviceInfo,
        attachment: attachmentCheck.attachment,
      });
      res.status(201).json({ report });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('does not exist') || msg.includes('schema cache')) {
        res.status(503).json({ error: 'Bug reports table is not initialized yet. Apply supabase/migrations/013_fitora_complete_database_repair.sql in Supabase.' });
        return;
      }
      res.status(500).json({ error: 'Unable to submit bug report.' });
    }
  });

  app.get('/api/notifications/events', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }
    try {
      const result = await listUserSupportNotifications(scopedClient, req.user.id);
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Unable to fetch notification events.' });
    }
  });

  app.post('/api/notifications/events/read', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const notificationId =
      typeof body.notificationId === 'string' ? body.notificationId.trim().slice(0, 80) : null;
    try {
      let query = scopedClient
        .from('support_notifications')
        .update({ is_read: true })
        .eq('user_id', req.user.id);
      if (notificationId) {
        query = query.eq('id', notificationId);
      } else {
        query = query.eq('is_read', false);
      }
      await query;
      res.json({ updated: true });
    } catch {
      res.json({ updated: false });
    }
  });

  // Protected Self-Service Account & Personal Data Deletion
  app.post('/api/account/delete', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (body.confirmation !== 'DELETE') {
      res.status(400).json({ error: 'Type DELETE to confirm permanent account deletion.' });
      return;
    }

    const adminClient = getServerAdminSupabaseClient();
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    const dbClient = adminClient || scopedClient;

    if (!dbClient) {
      res.status(503).json({ error: 'Database client unavailable.' });
      return;
    }

    const userTables = [
      { table: 'support_notifications', col: 'user_id' },
      { table: 'support_attachments', col: 'user_id' },
      { table: 'support_tickets', col: 'user_id' },
      { table: 'bug_reports', col: 'user_id' },
      { table: 'customer_feedback', col: 'user_id' },
      { table: 'feature_request_votes', col: 'user_id' },
      { table: 'feature_requests', col: 'user_id' },
      { table: 'support_requests', col: 'user_id' },
      { table: 'shopping_collection_items', col: 'user_id' },
      { table: 'shopping_collections', col: 'user_id' },
      { table: 'shopping_alerts', col: 'user_id' },
      { table: 'price_history', col: 'user_id' },
      { table: 'price_watchlists', col: 'user_id' },
      { table: 'recently_viewed_products', col: 'user_id' },
      { table: 'product_comparisons', col: 'user_id' },
      { table: 'style_feedback', col: 'user_id' },
      { table: 'outfit_items', col: 'user_id' },
      { table: 'saved_outfits', col: 'user_id' },
      { table: 'styling_history', col: 'user_id' },
      { table: 'fashion_profiles', col: 'user_id' },
      { table: 'size_comparison_history', col: 'user_id' },
      { table: 'wardrobe_passport', col: 'user_id' },
      { table: 'fit_feedback', col: 'user_id' },
      { table: 'measurement_history', col: 'user_id' },
      { table: 'recommendation_history', col: 'user_id' },
      { table: 'saved_products', col: 'user_id' },
      { table: 'body_measurements', col: 'user_id' },
      { table: 'user_profiles', col: 'id' },
    ];

    const purgedTables: string[] = [];
    for (const item of userTables) {
      try {
        const { error } = await dbClient.from(item.table).delete().eq(item.col, req.user.id);
        if (!error) {
          purgedTables.push(item.table);
        }
      } catch {
        // Ignore tables from unapplied optional migrations
      }
    }

    let authRecordDeleted = false;
    if (adminClient) {
      try {
        const { error: adminErr } = await adminClient.auth.admin.deleteUser(req.user.id);
        if (!adminErr) {
          authRecordDeleted = true;
        }
      } catch {
        authRecordDeleted = false;
      }
    }

    res.json({
      dataPurged: true,
      purgedTablesCount: purgedTables.length,
      authRecordDeleted,
      message: authRecordDeleted
        ? 'Your FITORA personal records and authentication account have been permanently deleted.'
        : 'All stored FITORA profile, measurement, wardrobe, wishlist, and stylist records have been deleted and your session signed out. Removing the underlying Supabase auth.users record requires SUPABASE_SERVICE_ROLE_KEY on the server.',
    });
  });

  // Public read of catalog overrides
  app.get('/api/catalog/overrides', async (_req, res) => {
    res.json({ overrides: await loadMergedCatalogOverrides() });
  });

  // Categories
  app.get('/api/categories', (_req, res) => {
    res.json({ categories: PRODUCT_CATEGORIES });
  });

  // Brands explorer API
  app.get('/api/brands', (req, res) => {
    const q = sanitizeSearch(req.query.q);
    const country = sanitizeSearch(req.query.country);
    const market = sanitizeSearch(req.query.market);
    const section = sanitizeSearch(req.query.section);
    const genderAgeGroup = sanitizeSearch(req.query.genderAgeGroup);
    const category = sanitizeSearch(req.query.category);
    const tier = sanitizeSearch(req.query.tier);
    const verificationStatus = sanitizeSearch(req.query.verificationStatus);

    const filtered = BRANDS.filter((b) => {
      if (q && !b.name.toLowerCase().includes(q) && !b.country.toLowerCase().includes(q)) return false;
      if (country && country !== 'all' && b.country.toLowerCase() !== country) return false;
      if (market && market !== 'all' && b.market.toLowerCase() !== market) return false;
      if (
        section &&
        section !== 'all' &&
        b.brandCategory.toLowerCase() !== section &&
        !b.brandCategories.some((sec) => sec.toLowerCase() === section)
      ) {
        return false;
      }
      if (
        genderAgeGroup &&
        genderAgeGroup !== 'all' &&
        !b.genderAgeGroups.some((g) => g.toLowerCase() === genderAgeGroup)
      ) {
        return false;
      }
      if (tier && tier !== 'all' && b.tier.toLowerCase() !== tier) return false;
      if (category && category !== 'all' && !b.categories.some((c) => c.toLowerCase() === category)) {
        return false;
      }
      if (
        verificationStatus &&
        verificationStatus !== 'all' &&
        b.verificationStatus.toLowerCase() !== verificationStatus
      ) {
        return false;
      }
      return true;
    });

    res.json({ brands: filtered, total: filtered.length });
  });

  app.get('/api/brands/:slug', async (req, res) => {
    const slug = sanitizeSearch(req.params.slug);
    const brand = BRANDS.find((b) => b.slug === slug || b.id === req.params.slug);
    if (!brand) {
      res.status(404).json({ error: 'Brand not found' });
      return;
    }

    const parentBrand = brand.parentBrandId
      ? BRANDS.find((b) => b.id === brand.parentBrandId) ?? null
      : null;
    const subBrands = BRANDS.filter((b) => b.parentBrandId === brand.id);
    const sizeCharts = BRAND_SIZE_CHARTS.filter((sc) => sc.brandId === brand.id);

    res.json({ brand, parentBrand, subBrands, sizeCharts });
  });

  // Size Charts API
  app.get('/api/size-charts', (req, res) => {
    const brandId = typeof req.query.brandId === 'string' ? req.query.brandId : '';
    const categoryGroup = typeof req.query.categoryGroup === 'string' ? req.query.categoryGroup : '';

    const charts = BRAND_SIZE_CHARTS.filter((sc) => {
      if (brandId && sc.brandId !== brandId) return false;
      if (categoryGroup && sc.categoryGroup !== categoryGroup) return false;
      return true;
    });

    res.json({ sizeCharts: charts });
  });

  // Universal Size Recommendation Engine API
  app.post('/api/recommend', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const brandId = typeof body?.brandId === 'string' ? body.brandId.trim() : '';
    const categoryGroup = body?.categoryGroup as BrandSizeChart['categoryGroup'];
    const fitPreference: FitPreference = isValidFitPreference(body?.fitPreference)
      ? body.fitPreference
      : 'Regular';
    const measurements = parseMeasurementPayload(body?.measurements);
    const availableSizes = Array.isArray(body?.availableSizes)
      ? body.availableSizes.filter((s): s is string => typeof s === 'string').slice(0, 20)
      : undefined;
    const usualSize = typeof body?.usualSize === 'string' ? body.usualSize.trim().slice(0, 20) : null;
    const fitFeedbackHistory = sanitizeFitFeedbackList(body?.fitFeedbackHistory);

    const brand = BRANDS.find((b) => b.id === brandId);
    if (!brand) {
      res.status(404).json({ error: 'Unknown brandId' });
      return;
    }

    const validGroups: BrandSizeChart['categoryGroup'][] = [
      'Tops & Shirts',
      'Bottoms & Denim',
      'Kurtas & Ethnic',
      'Dresses',
      'Jackets & Activewear',
      'Footwear',
      'Innerwear & Lingerie',
    ];
    if (!validGroups.includes(categoryGroup)) {
      res.status(400).json({ error: 'Invalid categoryGroup' });
      return;
    }

    const chart =
      BRAND_SIZE_CHARTS.find(
        (sc) => sc.brandId === brand.id && sc.categoryGroup === categoryGroup
      ) ?? null;

    const recommendation = computeSizeRecommendation({
      brandId: brand.id,
      brandName: brand.name,
      categoryGroup,
      fitPreference,
      measurements,
      sizeChart: chart,
      availableSizes,
      fitFeedbackHistory,
      usualSize,
    });

    res.json({ recommendation });
  });

  app.post('/api/recommend/batch', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const categoryGroup = (body?.categoryGroup as BrandSizeChart['categoryGroup']) || 'Tops & Shirts';
    const fitPreference: FitPreference = isValidFitPreference(body?.fitPreference)
      ? body.fitPreference
      : 'Regular';
    const measurements = parseMeasurementPayload(body?.measurements);
    const usualSize = typeof body?.usualSize === 'string' ? body.usualSize.trim().slice(0, 20) : null;
    const fitFeedbackHistory = sanitizeFitFeedbackList(body?.fitFeedbackHistory);

    const results = BRANDS.map((brand) => {
      const chart =
        BRAND_SIZE_CHARTS.find(
          (sc) => sc.brandId === brand.id && sc.categoryGroup === categoryGroup
        ) ?? null;

      return computeSizeRecommendation({
        brandId: brand.id,
        brandName: brand.name,
        categoryGroup,
        fitPreference,
        measurements,
        sizeChart: chart,
        fitFeedbackHistory,
        usualSize,
      });
    });

    res.json({
      categoryGroup,
      fitPreference,
      recommendations: results,
    });
  });

  app.post('/api/fit-dna/summary', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const fitPreference: FitPreference = isValidFitPreference(body?.fitPreference)
      ? body.fitPreference
      : 'Regular';
    const measurements = parseMeasurementPayload(body?.measurements) ?? {
      unit: 'cm',
      heightCm: null,
      weightKg: null,
      chestCm: null,
      waistCm: null,
      hipsCm: null,
      shoulderCm: null,
      inseamCm: null,
      footLengthCm: null,
      sleeveLengthCm: null,
    };
    const fitDnaCode = typeof body?.fitDnaCode === 'string' ? body.fitDnaCode.trim().slice(0, 32) : null;
    const uid = typeof body?.uid === 'string' ? body.uid.trim().slice(0, 64) : null;
    const fitFeedbackHistory = sanitizeFitFeedbackList(body?.fitFeedbackHistory);

    const summary = buildFitDnaSummary({
      fitDnaCode,
      uid,
      measurements,
      fitPreference,
      brands: BRANDS,
      sizeCharts: BRAND_SIZE_CHARTS,
      fitFeedbackHistory,
    });

    res.json({ summary });
  });

  // ============================================================
  // UNIVERSAL SIZE COMPARISON ENGINE & SMART SIZE FINDER APIs
  // ============================================================
  const VALID_CATEGORY_GROUPS: ChartCategoryGroup[] = [
    'Tops & Shirts',
    'Bottoms & Denim',
    'Kurtas & Ethnic',
    'Dresses',
    'Jackets & Activewear',
    'Footwear',
    'Innerwear & Lingerie',
  ];
  const VALID_GENDERS: GenderAgeGroup[] = ['Men', 'Women', 'Kids', 'Unisex'];
  const VALID_SYSTEMS: SizingSystemCode[] = ['IN', 'US', 'UK', 'EU', 'JP', 'CM'];

  app.post('/api/size-finder/compare', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const rawCat = body?.categoryGroup as ChartCategoryGroup;
    const categoryGroup: ChartCategoryGroup = VALID_CATEGORY_GROUPS.includes(rawCat)
      ? rawCat
      : 'Tops & Shirts';
    const rawGender = body?.genderAgeGroup as GenderAgeGroup;
    const genderAgeGroup: GenderAgeGroup = VALID_GENDERS.includes(rawGender)
      ? rawGender
      : 'Unisex';
    const rawSystem = body?.sizingSystem as SizingSystemCode;
    const sizingSystem: SizingSystemCode = VALID_SYSTEMS.includes(rawSystem) ? rawSystem : 'IN';
    const fitPreference: FitPreference = isValidFitPreference(body?.fitPreference)
      ? body.fitPreference
      : 'Regular';

    const selectedBrandIds = Array.isArray(body?.brandIds)
      ? body.brandIds
          .filter((id): id is string => typeof id === 'string')
          .map((id) => id.trim())
          .slice(0, 30)
      : [];

    if (selectedBrandIds.length === 0) {
      res.status(400).json({ error: 'Select at least one brand to compare sizes.' });
      return;
    }

    const measurements = parseMeasurementPayload(body?.measurements);
    const usualSize =
      typeof body?.usualSize === 'string' ? body.usualSize.trim().slice(0, 20) : null;
    const fitFeedbackHistory = sanitizeFitFeedbackList(body?.fitFeedbackHistory);

    const matrix = compareBrandSizes({
      brands: BRANDS,
      selectedBrandIds,
      categoryGroup,
      genderAgeGroup,
      sizingSystem,
      fitPreference,
      measurements,
      sizeCharts: BRAND_SIZE_CHARTS,
      fitFeedbackHistory,
      usualSize,
    });

    const generalConversions = getGeneralInternationalConversions(categoryGroup, genderAgeGroup);

    res.json({ matrix, generalConversions });
  });

  app.get('/api/size-finder/history', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }

    const { data, error } = await scopedClient
      .from('size_comparison_history')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(40);

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('does not exist') || msg.includes('schema cache')) {
        res.json({ history: [], tablePending: true });
        return;
      }
      res.status(500).json({ error: 'Unable to load comparison history.' });
      return;
    }

    res.json({ history: data || [], tablePending: false });
  });

  app.post('/api/size-finder/history', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const selectedCategory = VALID_CATEGORY_GROUPS.includes(body?.selectedCategory as ChartCategoryGroup)
      ? (body.selectedCategory as ChartCategoryGroup)
      : 'Tops & Shirts';
    const genderAgeGroup = VALID_GENDERS.includes(body?.genderAgeGroup as GenderAgeGroup)
      ? (body.genderAgeGroup as GenderAgeGroup)
      : 'Unisex';
    const sizingSystem = VALID_SYSTEMS.includes(body?.sizingSystem as SizingSystemCode)
      ? (body.sizingSystem as SizingSystemCode)
      : 'IN';
    const fitPreference = isValidFitPreference(body?.fitPreference)
      ? body.fitPreference
      : 'Regular';

    const { data, error } = await scopedClient
      .from('size_comparison_history')
      .insert({
        user_id: req.user.id,
        selected_category: selectedCategory,
        gender_age_group: genderAgeGroup,
        sizing_system: sizingSystem,
        fit_preference: fitPreference,
        selected_brands: Array.isArray(body?.selectedBrands) ? body.selectedBrands.slice(0, 30) : [],
        recommended_sizes:
          body?.recommendedSizes && typeof body.recommendedSizes === 'object'
            ? body.recommendedSizes
            : {},
        measurement_references:
          body?.measurementReferences && typeof body.measurementReferences === 'object'
            ? body.measurementReferences
            : {},
        explanations:
          body?.explanations && typeof body.explanations === 'object' ? body.explanations : {},
        data_sources:
          body?.dataSources && typeof body.dataSources === 'object' ? body.dataSources : {},
      })
      .select('*')
      .single();

    if (error) {
      res.status(500).json({ error: 'Unable to persist size comparison history.' });
      return;
    }

    res.json({ entry: data });
  });

  app.delete('/api/size-finder/history/:id', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const id = typeof req.params.id === 'string' ? req.params.id.trim().slice(0, 80) : '';
    if (!id) {
      res.status(400).json({ error: 'Missing comparison history id.' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }

    const { error } = await scopedClient
      .from('size_comparison_history')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id);

    if (error) {
      res.status(500).json({ error: 'Unable to delete comparison history entry.' });
      return;
    }

    res.json({ deleted: id });
  });

  // Retired shopping, retailer, watchlist, and collection routes removed
  // to keep FITORA focused strictly on the five core fit intelligence features.

  // ============================================================
  // AI PERSONAL FASHION STYLIST APIs
  // ============================================================

  const VALID_STYLE_TAGS = new Set<FashionStyleTag>(FASHION_STYLE_CATALOG.map((s) => s.tag));
  const VALID_OCCASIONS = new Set<StylingOccasion>(STYLING_OCCASION_CATALOG.map((o) => o.occasion));

  function sanitizeStyles(raw: unknown): FashionStyleTag[] {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((s): s is FashionStyleTag => typeof s === 'string' && VALID_STYLE_TAGS.has(s as FashionStyleTag))
      .slice(0, 12);
  }

  function sanitizeOccasion(raw: unknown): StylingOccasion {
    if (typeof raw === 'string' && VALID_OCCASIONS.has(raw as StylingOccasion)) {
      return raw as StylingOccasion;
    }
    return 'Everyday wear';
  }

  function sanitizeSavedProducts(raw: unknown): SavedProductRecord[] {
    if (!Array.isArray(raw)) return [];
    return raw.slice(0, 20).map((item, idx) => {
      const r = (item || {}) as Record<string, unknown>;
      return {
        id: typeof r.id === 'string' ? r.id : `sp-${idx}`,
        uid: typeof r.uid === 'string' ? r.uid : '',
        productId: typeof r.productId === 'string' ? r.productId : '',
        productName: typeof r.productName === 'string' ? r.productName.slice(0, 120) : '',
        brandName: typeof r.brandName === 'string' ? r.brandName.slice(0, 80) : '',
        platformName: typeof r.platformName === 'string' ? r.platformName.slice(0, 80) : '',
        officialUrl: typeof r.officialUrl === 'string' ? r.officialUrl : '',
        priceDisplay: typeof r.priceDisplay === 'string' ? r.priceDisplay : '',
        recommendedSize: typeof r.recommendedSize === 'string' ? r.recommendedSize : '',
      };
    });
  }

  function sanitizeFashionProfile(raw: unknown): FashionProfileRecord | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const budgetMin =
      typeof r.budgetMin === 'number' && Number.isFinite(r.budgetMin) && r.budgetMin >= 0
        ? r.budgetMin
        : null;
    const budgetMax =
      typeof r.budgetMax === 'number' && Number.isFinite(r.budgetMax) && r.budgetMax >= 0
        ? r.budgetMax
        : null;
    return {
      userId: typeof r.userId === 'string' ? r.userId : '',
      preferredStyles: sanitizeStyles(r.preferredStyles),
      favouriteColours: Array.isArray(r.favouriteColours)
        ? r.favouriteColours.filter((c): c is string => typeof c === 'string').slice(0, 10)
        : [],
      preferredCategories: Array.isArray(r.preferredCategories)
        ? r.preferredCategories.filter((c): c is string => typeof c === 'string').slice(0, 12)
        : [],
      preferredBrandIds: Array.isArray(r.preferredBrandIds)
        ? r.preferredBrandIds.filter((c): c is string => typeof c === 'string').slice(0, 20)
        : [],
      preferredOccasions: Array.isArray(r.preferredOccasions)
        ? r.preferredOccasions
            .filter((o): o is StylingOccasion => typeof o === 'string' && VALID_OCCASIONS.has(o as StylingOccasion))
            .slice(0, 10)
        : [],
      budgetMin,
      budgetMax,
      budgetCurrency: r.budgetCurrency === 'USD' ? 'USD' : 'INR',
      styleNotes: typeof r.styleNotes === 'string' ? r.styleNotes.slice(0, 400) : '',
    };
  }

  async function handleStylistRequest(mode: 'recommend' | 'chat', req: Request, res: Response) {
    const body = (req.body || {}) as Record<string, unknown>;
    if (mode === 'chat' && (typeof body.prompt !== 'string' || !body.prompt.trim())) {
      res.status(400).json({ error: 'Please enter a styling question or prompt.' });
      return;
    }

    const fitPreference: FitPreference = isValidFitPreference(body.fitPreference)
      ? body.fitPreference
      : 'Regular';
    const measurements = parseMeasurementPayload(body.measurements) ?? {
      unit: 'cm',
      heightCm: null,
      weightKg: null,
      chestCm: null,
      waistCm: null,
      hipsCm: null,
      shoulderCm: null,
      inseamCm: null,
      footLengthCm: null,
      sleeveLengthCm: null,
    };

    const fashionProfile = sanitizeFashionProfile(body.fashionProfile);
    const styles = sanitizeStyles(body.styles);
    const occasion = sanitizeOccasion(body.occasion);
    const fitFeedbackHistory = sanitizeFitFeedbackList(body.fitFeedbackHistory);
    const savedProducts = sanitizeSavedProducts(body.savedProducts);
    const usualSize = typeof body.usualSize === 'string' ? body.usualSize.trim().slice(0, 20) : null;
    const weatherText = typeof body.weatherText === 'string' ? body.weatherText.slice(0, 160) : null;
    const budgetMin =
      typeof body.budgetMin === 'number' && Number.isFinite(body.budgetMin) && body.budgetMin >= 0
        ? body.budgetMin
        : fashionProfile?.budgetMin ?? null;
    const budgetMax =
      typeof body.budgetMax === 'number' && Number.isFinite(body.budgetMax) && body.budgetMax >= 0
        ? body.budgetMax
        : fashionProfile?.budgetMax ?? null;
    const budgetCurrency =
      body.budgetCurrency === 'USD' || fashionProfile?.budgetCurrency === 'USD' ? 'USD' : 'INR';

    const conversationHistory: StylistChatTurn[] = Array.isArray(body.conversationHistory)
      ? body.conversationHistory
          .filter(
            (t): t is Record<string, unknown> =>
              Boolean(t && typeof t === 'object' && typeof (t as Record<string, unknown>).text === 'string')
          )
          .slice(-10)
          .map((t) => ({
            role: t.role === 'assistant' ? 'assistant' : 'user',
            text: String(t.text).slice(0, 600),
          }))
      : [];

    const previousEquivalentAnswers: string[] = Array.isArray(body.previousEquivalentAnswers)
      ? body.previousEquivalentAnswers
          .filter((a): a is string => typeof a === 'string' && a.trim().length > 0)
          .slice(-4)
          .map((a) => a.slice(0, 600))
      : [];

    const result = await runServerStylist({
      mode,
      userId: typeof body.userId === 'string' ? body.userId.slice(0, 64) : null,
      userPrompt: typeof body.prompt === 'string' ? body.prompt.slice(0, 500) : undefined,
      conversationHistory,
      previousEquivalentAnswers,
      occasion,
      styles,
      fitPreference,
      measurements,
      fashionProfile,
      fitFeedbackHistory,
      savedProducts,
      usualSize,
      weatherText,
      budgetMin,
      budgetMax,
      budgetCurrency,
      brands: BRANDS,
      sizeCharts: BRAND_SIZE_CHARTS,
      liveProducts: [],
    });

    res.json(result);
  }

  app.post('/api/stylist/recommend', async (req, res) => {
    await handleStylistRequest('recommend', req, res);
  });

  app.post('/api/stylist/chat', async (req, res) => {
    await handleStylistRequest('chat', req, res);
  });

  app.post('/api/stylist/colour-match', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const garmentPiece =
      typeof body.garmentPiece === 'string' && body.garmentPiece.trim()
        ? body.garmentPiece.trim().slice(0, 60)
        : 'Shirt / Top';
    const baseColor =
      typeof body.baseColor === 'string' && body.baseColor.trim()
        ? body.baseColor.trim().slice(0, 40)
        : 'Warm Beige';
    const result = analyzeColourCoordination(garmentPiece, baseColor);
    res.json({ result });
  });

  // Protected Stylist Persistence Helpers (Enforcing strict Bearer Auth + User Isolation)
  app.get('/api/stylist/profile', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }
    const { data, error } = await scopedClient
      .from('fashion_profiles')
      .select('*')
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('does not exist') || msg.includes('schema cache')) {
        res.json({ profile: null, tablePending: true });
        return;
      }
      res.status(500).json({ error: 'Unable to fetch fashion profile.' });
      return;
    }
    res.json({ profile: data, tablePending: false });
  });

  app.put('/api/stylist/profile', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }
    const sanitized = sanitizeFashionProfile(req.body);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid fashion profile payload.' });
      return;
    }
    if (
      sanitized.budgetMin !== null &&
      sanitized.budgetMax !== null &&
      sanitized.budgetMin > sanitized.budgetMax
    ) {
      res.status(400).json({ error: 'Minimum budget cannot exceed maximum budget.' });
      return;
    }

    const { data, error } = await scopedClient
      .from('fashion_profiles')
      .upsert(
        {
          user_id: req.user.id,
          preferred_styles: sanitized.preferredStyles,
          favourite_colours: sanitized.favouriteColours,
          preferred_categories: sanitized.preferredCategories,
          preferred_brand_ids: sanitized.preferredBrandIds,
          preferred_occasions: sanitized.preferredOccasions,
          budget_min: sanitized.budgetMin,
          budget_max: sanitized.budgetMax,
          budget_currency: sanitized.budgetCurrency,
          style_notes: sanitized.styleNotes,
        },
        { onConflict: 'user_id' }
      )
      .select('*')
      .single();

    if (error) {
      res.status(500).json({ error: 'Unable to save fashion profile.' });
      return;
    }
    res.json({ profile: data });
  });

  app.get('/api/stylist/outfits', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }
    const { data: outfits, error } = await scopedClient
      .from('saved_outfits')
      .select('*, outfit_items(*)')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('does not exist') || msg.includes('schema cache')) {
        res.json({ outfits: [], tablePending: true });
        return;
      }
      res.status(500).json({ error: 'Unable to fetch saved outfits.' });
      return;
    }
    res.json({ outfits: outfits || [], tablePending: false });
  });

  app.delete('/api/stylist/outfits/:id', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const id = typeof req.params.id === 'string' ? req.params.id.trim().slice(0, 80) : '';
    if (!id) {
      res.status(400).json({ error: 'Missing outfit id.' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }
    const { error } = await scopedClient
      .from('saved_outfits')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id);
    if (error) {
      res.status(500).json({ error: 'Unable to delete outfit.' });
      return;
    }
    res.json({ deleted: id });
  });

  app.get('/api/stylist/history', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }
    const { data, error } = await scopedClient
      .from('styling_history')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(60);
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('does not exist') || msg.includes('schema cache')) {
        res.json({ history: [], tablePending: true });
        return;
      }
      res.status(500).json({ error: 'Unable to fetch styling history.' });
      return;
    }
    res.json({ history: data || [], tablePending: false });
  });

  app.delete('/api/stylist/history/:id', requireAuth, async (req: AuthRequest, res) => {
    if (!req.user || !req.accessToken) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const id = typeof req.params.id === 'string' ? req.params.id.trim().slice(0, 80) : '';
    if (!id) {
      res.status(400).json({ error: 'Missing styling history id.' });
      return;
    }
    const scopedClient = getScopedUserSupabaseClient(req.accessToken);
    if (!scopedClient) {
      res.status(503).json({ error: 'Database client unavailable' });
      return;
    }
    const { error } = await scopedClient
      .from('styling_history')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id);
    if (error) {
      res.status(500).json({ error: 'Unable to delete styling history entry.' });
      return;
    }
    res.json({ deleted: id });
  });

  // Catch unmatched /api routes with JSON 404 so they never return SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  // Dynamic canonical robots.txt & sitemap.xml matched to active APP_URL / production domain
  app.get('/robots.txt', (req, res) => {
    const baseUrl = resolvePublicBaseUrl(req);
    res.type('text/plain').send(`User-agent: *\nAllow: /\n\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = resolvePublicBaseUrl(req);
    const urls = [
      { loc: `${baseUrl}/`, freq: 'weekly', priority: '1.0' },
      { loc: `${baseUrl}/?view=size-finder`, freq: 'weekly', priority: '0.9' },
      { loc: `${baseUrl}/?view=recommendations`, freq: 'weekly', priority: '0.8' },
      { loc: `${baseUrl}/?view=stylist`, freq: 'weekly', priority: '0.8' },
      { loc: `${baseUrl}/?view=about`, freq: 'monthly', priority: '0.6' },
      { loc: `${baseUrl}/?view=privacy`, freq: 'monthly', priority: '0.4' },
      { loc: `${baseUrl}/?view=terms`, freq: 'monthly', priority: '0.4' },
      { loc: `${baseUrl}/?view=contact`, freq: 'monthly', priority: '0.4' },
    ];
    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      urls
        .map(
          (item) =>
            `  <url>\n    <loc>${item.loc}</loc>\n    <changefreq>${item.freq}</changefreq>\n    <priority>${item.priority}</priority>\n  </url>`
        )
        .join('\n') +
      `\n</urlset>\n`;
    res.type('application/xml').send(xml);
  });

  // Vite Dev Middleware or Static Production Serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  // Global Express Error Handler (structured PII-free logging; never leaks stack traces or paths)
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const anyErr = err as { status?: number; type?: string; name?: string };
    if (anyErr?.type === 'entity.parse.failed' || anyErr?.status === 400) {
      res.status(400).json({ error: 'Invalid JSON request payload.' });
      return;
    }
    if (anyErr?.type === 'entity.too.large' || anyErr?.status === 413) {
      res.status(413).json({ error: 'Request payload exceeds maximum allowed size.' });
      return;
    }
    console.error(
      JSON.stringify({
        event: 'FITORA_API_ERROR',
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.path,
        status: anyErr?.status || 500,
        errorName: anyErr?.name || 'InternalError',
      })
    );
    res.status(500).json({ error: 'An internal server error occurred.' });
  });

  const port = 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`FITORA server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FITORA server:', err);
  process.exit(1);
});
