import { GoogleGenAI } from '@google/genai';
import { cleanEnvValue } from '../src/shared/supabaseConfig.ts';
import {
  buildConciseStylistFallbackReply,
  buildDeterministicOutfits,
  findColorHex,
  findEquivalentPriorAnswers,
  STYLING_OCCASION_CATALOG,
  type StylistChatTurn,
} from '../src/shared/stylistEngine.ts';
import { computeSizeRecommendation } from '../src/shared/sizingEngine.ts';
import type {
  BodyMeasurementInput,
  Brand,
  BrandPlatformLink,
  BrandSizeChart,
  ChartCategoryGroup,
  FashionProfileRecord,
  FashionStyleTag,
  FitFeedbackRecord,
  FitPreference,
  OutfitItemSpec,
  OutfitRecommendationSet,
  Product,
  SavedProductRecord,
  ShoppingPlatform,
  StylistApiResponse,
  StylingOccasion,
} from '../src/shared/types.ts';

// Non-paid Gemini Interactions API model per runtime configuration
const GEMINI_STYLING_MODEL = 'gemini-helium';

let cachedGenAiClient: GoogleGenAI | null = null;
let cachedGenAiKey = '';

function getConfiguredGeminiApiKey(): string | null {
  const raw = cleanEnvValue(process.env.GEMINI_API_KEY || '');
  if (!raw || raw === 'MY_GEMINI_API_KEY') return null;
  return raw;
}

function getServerGenAiClient(): { client: GoogleGenAI | null; configIssue: string | null } {
  const apiKey = getConfiguredGeminiApiKey();
  if (!apiKey) {
    return {
      client: null,
      configIssue:
        'GEMINI_API_KEY is not configured on the server yet, so FITORA is using its built-in styling guide.',
    };
  }
  if (!cachedGenAiClient || cachedGenAiKey !== apiKey) {
    cachedGenAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedGenAiKey = apiKey;
  }
  return { client: cachedGenAiClient, configIssue: null };
}

function extractInteractionText(interaction: {
  output_text?: string;
  outputs?: Array<{ type?: string; text?: string }>;
  steps?: Array<{ type?: string; text?: string; content?: Array<{ type?: string; text?: string }> }>;
}): string {
  if (typeof interaction?.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text.trim();
  }
  const outputs = Array.isArray(interaction?.outputs) ? interaction.outputs : [];
  const fromOutputs = outputs
    .filter((o) => o && o.type === 'text' && typeof o.text === 'string')
    .map((o) => o.text || '')
    .join('')
    .trim();
  if (fromOutputs) return fromOutputs;

  const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];
  const fromSteps: string[] = [];
  for (const step of steps) {
    if (step && step.type === 'text' && typeof step.text === 'string') {
      fromSteps.push(step.text);
    } else if (Array.isArray(step?.content)) {
      for (const c of step.content) {
        if (c && c.type === 'text' && typeof c.text === 'string') {
          fromSteps.push(c.text);
        }
      }
    }
  }
  return fromSteps.join('').trim();
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

function extractErrorDetails(err: unknown): {
  status: number | null;
  message: string;
  aiStatus: StylistApiResponse['aiStatus'];
} {
  const anyErr = err as { status?: number; message?: string };
  const status = typeof anyErr?.status === 'number' ? anyErr.status : null;
  const rawMessage = err instanceof Error ? err.message : String(err || 'Unknown AI service error');
  const lower = rawMessage.toLowerCase();

  if (status === 429 || lower.includes('429') || lower.includes('quota') || lower.includes('rate limit')) {
    return {
      status: 429,
      aiStatus: 'rate_limited',
      message:
        'AI Assistant is temporarily busy due to rate limits. Showing FITORA built-in styling guidance right now.',
    };
  }

  if (
    status === 400 ||
    status === 403 ||
    lower.includes('api key') ||
    lower.includes('permission') ||
    lower.includes('unauthorized')
  ) {
    return {
      status: status || 403,
      aiStatus: 'error',
      message:
        'Server Gemini API key is invalid or lacks permission. Showing FITORA built-in styling guidance instead.',
    };
  }

  return {
    status: status || 502,
    aiStatus: 'error',
    message: `AI Assistant is temporarily unavailable (${rawMessage.slice(0, 120)}). Showing built-in guidance instead.`,
  };
}

function summarizeMeasurements(m: BodyMeasurementInput): {
  metrics: string[];
  summaryText: string;
} {
  const metrics: string[] = [];
  const parts: string[] = [];
  const push = (label: string, val: number | null | undefined, suffix: string) => {
    if (typeof val === 'number' && val > 0) {
      metrics.push(label);
      parts.push(`${label}: ${val}${suffix}`);
    }
  };
  push('Height', m.heightCm, ' cm');
  push('Weight', m.weightKg, ' kg');
  push('Chest', m.chestCm, ' cm');
  push('Waist', m.waistCm, ' cm');
  push('Hips', m.hipsCm, ' cm');
  push('Shoulder', m.shoulderCm, ' cm');
  push('Inseam', m.inseamCm, ' cm');
  push('Foot Length', m.footLengthCm, ' cm');
  push('Sleeve Length', m.sleeveLengthCm, ' cm');

  return {
    metrics,
    summaryText:
      parts.length > 0
        ? parts.join(', ')
        : 'None saved yet (do not invent measurements or claim a specific brand size).',
  };
}

export interface RunStylistRequestInput {
  mode: 'recommend' | 'chat';
  userId?: string | null;
  userPrompt?: string;
  conversationHistory?: StylistChatTurn[];
  previousEquivalentAnswers?: string[];
  occasion: StylingOccasion;
  styles: FashionStyleTag[];
  fitPreference: FitPreference;
  measurements: BodyMeasurementInput;
  fashionProfile?: FashionProfileRecord | null;
  fitFeedbackHistory: FitFeedbackRecord[];
  savedProducts?: SavedProductRecord[];
  usualSize?: string | null;
  weatherText?: string | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  budgetCurrency?: 'INR' | 'USD';
  brands: Brand[];
  platforms?: ShoppingPlatform[];
  brandPlatformLinks?: BrandPlatformLink[];
  sizeCharts: BrandSizeChart[];
  liveProducts?: Product[];
}

export async function runServerStylist(
  input: RunStylistRequestInput
): Promise<StylistApiResponse> {
  const measurementContext = summarizeMeasurements(input.measurements);
  const usedStyles: FashionStyleTag[] =
    input.styles.length > 0
      ? input.styles
      : input.fashionProfile?.preferredStyles || [];
  const usedColours = input.fashionProfile?.favouriteColours || [];
  const savedProducts = input.savedProducts || [];
  const platforms = input.platforms || [];
  const brandPlatformLinks = input.brandPlatformLinks || [];
  const liveProducts = input.liveProducts || [];
  const conversationHistory = (input.conversationHistory || []).slice(-10);

  const weatherTrimmed = (input.weatherText || '').trim();
  const weatherStatus: StylistApiResponse['weatherStatus'] = weatherTrimmed
    ? 'user_supplied'
    : 'not_connected';
  const weatherNote = weatherTrimmed
    ? `Weather noted by you: ${weatherTrimmed}`
    : 'Live weather is not connected; suggestions stay versatile and breathable.';

  // Detect repeated or equivalent user questions to avoid verbatim repetition
  const detectedRepeats = findEquivalentPriorAnswers(
    input.userPrompt || '',
    conversationHistory
  );
  const priorEquivalentAnswers = Array.from(
    new Set([...(input.previousEquivalentAnswers || []), ...detectedRepeats.priorAnswers])
  )
    .filter(Boolean)
    .slice(-4);
  const repeatCount = Math.max(detectedRepeats.repeatCount, priorEquivalentAnswers.length);

  // Baseline rule-based outfits grounded strictly in real charts & measurements
  const deterministicOutfits = buildDeterministicOutfits({
    occasion: input.occasion,
    styles: usedStyles,
    measurements: input.measurements,
    fitPreference: input.fitPreference,
    fashionProfile: input.fashionProfile,
    fitFeedbackHistory: input.fitFeedbackHistory,
    savedProducts,
    usualSize: input.usualSize,
    weatherText: weatherTrimmed || null,
    budgetMin: input.budgetMin ?? null,
    budgetMax: input.budgetMax ?? null,
    budgetCurrency: input.budgetCurrency || 'INR',
    brands: input.brands,
    platforms,
    brandPlatformLinks,
    sizeCharts: input.sizeCharts,
    liveProducts,
  });

  const groundingSummary: StylistApiResponse['groundingSummary'] = {
    usedMeasurementMetrics: measurementContext.metrics,
    usedStyles,
    usedColours,
    usedFitFeedbackCount: input.fitFeedbackHistory.length,
    usedSavedProductsCount: savedProducts.length,
    liveCatalogMatchedCount: 0,
  };

  const buildFallbackResponse = (
    aiStatus: StylistApiResponse['aiStatus'],
    aiError?: string
  ): StylistApiResponse => {
    const reply =
      input.mode === 'chat'
        ? buildConciseStylistFallbackReply({
            prompt: input.userPrompt || '',
            occasion: input.occasion,
            styles: usedStyles,
            fitPreference: input.fitPreference,
            hasMeasurements: measurementContext.metrics.length > 0,
            hasStyles: usedStyles.length > 0,
            favouriteColours: usedColours,
            budgetMax: input.budgetMax ?? input.fashionProfile?.budgetMax ?? null,
            budgetCurrency: input.budgetCurrency || input.fashionProfile?.budgetCurrency || 'INR',
            repeatCount,
            priorAnswers: priorEquivalentAnswers,
            fitFeedbackCount: input.fitFeedbackHistory.length,
          })
        : `Here are ${deterministicOutfits.length} ${input.occasion.toLowerCase()} outfit ideas matched to your ${input.fitPreference.toLowerCase()} fit preference${
            measurementContext.metrics.length > 0 ? ' and saved FIT DNA measurements.' : '.'
          }`;

    return {
      reply,
      outfits: deterministicOutfits,
      aiUsed: false,
      aiStatus,
      aiError,
      weatherStatus,
      weatherNote,
      groundingSummary,
    };
  };

  const { client, configIssue } = getServerGenAiClient();
  if (!client) {
    return buildFallbackResponse('unavailable', configIssue || undefined);
  }

  const occasionMeta =
    STYLING_OCCASION_CATALOG.find((o) => o.occasion === input.occasion) ||
    STYLING_OCCASION_CATALOG[0];

  const candidateBrands = input.brands
    .filter((b) => input.sizeCharts.some((sc) => sc.brandId === b.id))
    .slice(0, 24)
    .map((b) => ({ id: b.id, name: b.name, fitNotes: b.fitNotes }));

  const feedbackSlice = input.fitFeedbackHistory.slice(0, 6).map((f) => ({
    brandName: f.brandName,
    category: f.category,
    wornSize: f.wornSize,
    feedbackType: f.feedbackType,
  }));

  const isChat = input.mode === 'chat';

  const systemInstruction = isChat
    ? `You are FITORA's Personal Fashion Assistant.
Follow these strict rules on every response:
- Write short, simple, natural language (usually 2 to 4 concise sentences).
- Give direct answers right away. No greeting, no intro ("Sure!", "Great question!"), no fluff, no fashion jargon unless the user asks.
- Cover personal styling, occasions (college, office, interviews, parties, weddings, travel, festivals), colour matching, wardrobe help, budget styling, style discovery (casual, formal, Korean-inspired, minimalist, streetwear, ethnic, smart casual), and fit-aware suggestions.
- Understand follow-ups using conversationHistory.
- If priorEquivalentAnswers is non-empty, the user is asking the same or an equivalent question again: KEEP the core factual advice consistent, but DO NOT repeat the exact wording or sentence structure—rephrase naturally using fresh phrasing and structure.
- Do NOT randomly change answers to unrelated questions.
- Only cite body measurements, colours, styles, budget, or Fit Memory entries that actually appear in the JSON input. Never pretend to know missing measurements or preferences.
- Never invent prices, discounts, stock, URLs, or fake product listings.
- Reply as plain text only (no markdown headings, no JSON wrappers).`
    : `You are FITORA's Personal Fashion Assistant building structured outfit sets.
Follow these strict rules:
- Keep "reply" short, simple, natural, and direct (2 to 3 sentences, no greetings or fluff).
- Only cite measurements, styles, colours, budget, and Fit Memory entries present in the input JSON. Never pretend to know missing data.
- Never invent product prices, discounts, stock, or URLs. Use brandId values strictly from availableBrandsWithCharts.
- If priorEquivalentAnswers is non-empty, keep the advice factually consistent while phrasing "reply" differently than the previous answer.
- Return ONLY valid JSON matching: {"reply": string, "outfits": [{"title": string, "rationale": string, "items": [{"slotLabel": string, "categoryGroup": "Tops & Shirts" | "Bottoms & Denim" | "Kurtas & Ethnic" | "Dresses" | "Jackets & Activewear" | "Footwear", "itemTitle": string, "preferredColor": string, "brandId": string, "fitGuidance": string}]}]}`;

  const promptPayload = {
    mode: input.mode,
    userMessage:
      input.userPrompt?.trim() || `Suggest practical outfits for ${input.occasion}.`,
    conversationHistory,
    priorEquivalentAnswers,
    occasion: input.occasion,
    occasionCue: occasionMeta.dressCodeCue,
    fitPreference: input.fitPreference,
    userMeasurements: measurementContext.summaryText,
    preferredStyles: usedStyles,
    favouriteColours: usedColours,
    budget:
      input.budgetMax !== null && input.budgetMax !== undefined
        ? { min: input.budgetMin ?? null, max: input.budgetMax, currency: input.budgetCurrency || 'INR' }
        : null,
    userSuppliedWeather: weatherTrimmed || null,
    fitMemoryFeedback: feedbackSlice,
    styleNotes: input.fashionProfile?.styleNotes || null,
    ...(isChat ? {} : { availableBrandsWithCharts: candidateBrands }),
  };

  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await client.interactions.create({
        model: GEMINI_STYLING_MODEL,
        store: false,
        system_instruction: systemInstruction,
        input: JSON.stringify(promptPayload),
      });

      const rawText = extractInteractionText(interaction as { outputs?: Array<{ type?: string; text?: string }> });
      if (!rawText) {
        throw new Error('Empty response from AI Assistant');
      }

      if (isChat) {
        return {
          reply: rawText,
          outfits: deterministicOutfits,
          aiUsed: true,
          aiStatus: 'connected',
          weatherStatus,
          weatherNote,
          groundingSummary,
        };
      }

      // Structured recommend mode
      const cleaned = stripJsonFences(rawText);
      const parsed = JSON.parse(cleaned) as {
        reply?: string;
        outfits?: Array<{
          title?: string;
          rationale?: string;
          items?: Array<{
            slotLabel?: string;
            categoryGroup?: ChartCategoryGroup;
            itemTitle?: string;
            preferredColor?: string;
            brandId?: string;
            fitGuidance?: string;
          }>;
        }>;
      };

      const hydratedOutfits: OutfitRecommendationSet[] =
        Array.isArray(parsed.outfits) && parsed.outfits.length > 0
          ? parsed.outfits.slice(0, 3).map((aiOutfit, idx) => {
              const items: OutfitItemSpec[] = (aiOutfit.items || []).slice(0, 5).map((aiItem) => {
                const brand =
                  input.brands.find((b) => b.id === aiItem.brandId) ||
                  input.brands.find(
                    (b) => b.name.toLowerCase() === (aiItem.brandId || '').toLowerCase()
                  ) ||
                  input.brands[0];

                const catGroup: ChartCategoryGroup = aiItem.categoryGroup || 'Tops & Shirts';
                const chart =
                  input.sizeCharts.find(
                    (sc) => sc.brandId === brand.id && sc.categoryGroup === catGroup
                  ) ?? null;

                const sizeRec = computeSizeRecommendation({
                  brandId: brand.id,
                  brandName: brand.name,
                  categoryGroup: catGroup,
                  fitPreference: input.fitPreference,
                  measurements: input.measurements,
                  sizeChart: chart,
                  fitFeedbackHistory: input.fitFeedbackHistory,
                  usualSize: input.usualSize,
                });

                const colorName = aiItem.preferredColor || 'Warm Beige';
                const resolvedSize = sizeRec.recommendedSize || 'Unavailable';

                return {
                  slotLabel: aiItem.slotLabel || 'Piece',
                  categoryGroup: catGroup,
                  itemTitle: aiItem.itemTitle || `${colorName} ${catGroup}`,
                  preferredColor: colorName,
                  colorHex: findColorHex(colorName),
                  brandId: brand.id,
                  brandName: brand.name,
                  recommendedSize: resolvedSize,
                  alternativeSize: sizeRec.alternativeSize,
                  sizeConfidenceLabel: sizeRec.confidenceLabel,
                  sizeStatusNote:
                    resolvedSize === 'Unavailable'
                      ? sizeRec.explanation
                      : `${sizeRec.confidenceLabel} confidence · ${chart?.fitStandard || sizeRec.chartVerificationStatus || 'Standard Fit'}`,
                  fitGuidance:
                    aiItem.fitGuidance || `${input.fitPreference} fit · ${brand.fitNotes}`,
                  matchedProductId: null,
                  matchedProductPrice: null,
                  matchedProductSource: 'brand_storefront_guide',
                  platformName: `${brand.name}`,
                  officialUrl: brand.officialUrl,
                  searchUrl: brand.officialUrl,
                };
              });

              const fallbackOutfit = deterministicOutfits[idx % deterministicOutfits.length];
              return {
                id: `ai-outfit-${idx + 1}-${Date.now()}`,
                title: aiOutfit.title || fallbackOutfit.title,
                occasion: input.occasion,
                styles: usedStyles.length > 0 ? usedStyles.slice(0, 3) : fallbackOutfit.styles,
                colourPalette: items.map((i) => ({
                  name: i.preferredColor,
                  hex: i.colorHex,
                })),
                rationale: aiOutfit.rationale || fallbackOutfit.rationale,
                weatherNote,
                budgetNote: fallbackOutfit.budgetNote,
                items: items.length > 0 ? items : fallbackOutfit.items,
                source: 'gemini_ai',
              };
            })
          : deterministicOutfits;

      return {
        reply:
          parsed.reply?.trim() ||
          `Built ${hydratedOutfits.length} ${input.occasion.toLowerCase()} outfit ideas matched to your profile.`,
        outfits: hydratedOutfits,
        aiUsed: true,
        aiStatus: 'connected',
        weatherStatus,
        weatherNote,
        groundingSummary,
      };
    } catch (err) {
      lastErr = err;
      const details = extractErrorDetails(err);
      if (details.status !== null && details.status < 500) {
        return buildFallbackResponse(details.aiStatus, details.message);
      }
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 450));
      }
    }
  }

  const errDetails = extractErrorDetails(lastErr);
  return buildFallbackResponse(errDetails.aiStatus, errDetails.message);
}
