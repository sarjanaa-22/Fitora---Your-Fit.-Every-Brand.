import { computeSizeRecommendation } from './sizingEngine.ts';
import type {
  BodyMeasurementInput,
  Brand,
  BrandPlatformLink,
  BrandSizeChart,
  ChartCategoryGroup,
  ColourCoordinationResult,
  ColourPairingOption,
  FashionProfileRecord,
  FashionStyleTag,
  FitFeedbackRecord,
  FitPreference,
  OutfitItemSpec,
  OutfitRecommendationSet,
  Product,
  SavedProductRecord,
  ShoppingPlatform,
  StylingOccasion,
} from './types.ts';

export interface StyleTaxonomyMeta {
  tag: FashionStyleTag;
  subtitle: string;
  silhouetteCue: string;
  exampleBrands: string[];
  recommendedPalette: string[];
}

export const FASHION_STYLE_CATALOG: StyleTaxonomyMeta[] = [
  {
    tag: 'Casual',
    subtitle: 'Relaxed everyday separates built around breathable cottons and clean denim.',
    silhouetteCue: 'Crew-neck tees, button-downs, straight jeans, and clean sneakers.',
    exampleBrands: ['brand-uniqlo', 'brand-levis', 'brand-hm', 'brand-westside'],
    recommendedPalette: ['Ivory', 'Navy', 'Olive', 'Sand'],
  },
  {
    tag: 'Formal',
    subtitle: 'Sharp tailoring, structured collars, and crease-resistant trousers.',
    silhouetteCue: 'Crisp Oxford/poplin shirting, pleated trousers, and leather dress shoes.',
    exampleBrands: ['brand-raymond', 'brand-louis-philippe', 'brand-van-heusen', 'brand-ralph-lauren'],
    recommendedPalette: ['Charcoal', 'Crisp White', 'Midnight Navy', 'Espresso'],
  },
  {
    tag: 'Streetwear',
    subtitle: 'Boxy proportions, heavyweight jersey, cargo utility, and statement sneakers.',
    silhouetteCue: 'Drop-shoulder tees, relaxed cargos, varsity layers, and court sneakers.',
    exampleBrands: ['brand-nike', 'brand-adidas', 'brand-bewakoof', 'brand-snitch'],
    recommendedPalette: ['Jet Black', 'Chalk', 'Forest Green', 'Burgundy'],
  },
  {
    tag: 'Minimalist',
    subtitle: 'Uncluttered tonal dressing focused on drape, proportion, and quiet fabrics.',
    silhouetteCue: 'Monochrome knitwear, tailored wide trousers, and unbranded outerwear.',
    exampleBrands: ['brand-uniqlo', 'brand-massimo-dutti', 'brand-zara', 'brand-mango'],
    recommendedPalette: ['Warm Beige', 'Ivory', 'Taupe', 'Charcoal'],
  },
  {
    tag: 'Smart Casual',
    subtitle: 'Polished yet approachable layering bridging workdays and dinner plans.',
    silhouetteCue: 'Linen shirts, unstructured overshirts, tailored chinos, and minimalist trainers.',
    exampleBrands: ['brand-allen-solly', 'brand-rare-rabbit', 'brand-tommy-hilfiger', 'brand-gap'],
    recommendedPalette: ['Sand', 'Slate Blue', 'Camel', 'Crisp White'],
  },
  {
    tag: 'Ethnic / Traditional',
    subtitle: 'Heritage weaves, handloom kurtas, bandhgalas, and contemporary festive silhouettes.',
    silhouetteCue: 'Straight kurtas, tapered churidars/palazzos, Nehru jackets, and juttis.',
    exampleBrands: ['brand-fabindia', 'brand-biba', 'brand-manyavar', 'brand-w-for-woman'],
    recommendedPalette: ['Marigold', 'Ivory', 'Indigo', 'Terracotta'],
  },
  {
    tag: 'Luxury',
    subtitle: 'Elevated maison tailoring, fine wool-silk blends, and investment silhouettes.',
    silhouetteCue: 'Single-breasted blazers, fine gauge knits, and sculpted dress separates.',
    exampleBrands: ['brand-ralph-lauren', 'brand-calvin-klein', 'brand-massimo-dutti', 'brand-and'],
    recommendedPalette: ['Camel', 'Espresso', 'Onyx', 'Champagne'],
  },
  {
    tag: 'Sporty / Athleisure',
    subtitle: 'Technical stretch, moisture-wicking layers, and kinetic studio-to-street comfort.',
    silhouetteCue: 'Quarter-zip layers, performance tees, track trousers, and cushioned runners.',
    exampleBrands: ['brand-nike', 'brand-adidas', 'brand-puma', 'brand-under-armour'],
    recommendedPalette: ['Slate Grey', 'Cobalt', 'Crisp White', 'Jet Black'],
  },
  {
    tag: 'Business Professional',
    subtitle: 'Executive boardroom dressing calibrated for structured shoulder and waist ease.',
    silhouetteCue: 'Two-piece suiting, tailored blouses/shirts, and formal leather footwear.',
    exampleBrands: ['brand-peter-england', 'brand-park-avenue', 'brand-calvin-klein', 'brand-van-heusen'],
    recommendedPalette: ['Midnight Navy', 'Charcoal', 'Crisp White', 'Burgundy'],
  },
  {
    tag: 'Party Wear',
    subtitle: 'Evening textures, sharp dark tailoring, satin drape, and high-contrast finishes.',
    silhouetteCue: 'Statement shirts, draped midi dresses, sharp blazers, and evening heels/boots.',
    exampleBrands: ['brand-zara', 'brand-mango', 'brand-and', 'brand-snitch'],
    recommendedPalette: ['Onyx', 'Emerald', 'Champagne', 'Burgundy'],
  },
  {
    tag: 'Vintage',
    subtitle: 'Retro washes, heritage denim cuts, camp collars, and warm archival tones.',
    silhouetteCue: 'Straight-leg selvedge jeans, boxy camp shirts, and classic canvas sneakers.',
    exampleBrands: ['brand-levis', 'brand-wrangler', 'brand-converse', 'brand-vans'],
    recommendedPalette: ['Terracotta', 'Indigo', 'Warm Beige', 'Mustard'],
  },
  {
    tag: 'Korean Fashion Inspired',
    subtitle: 'Clean Seoul silhouettes pairing cropped layers with relaxed wide-leg volume.',
    silhouetteCue: 'Relaxed overshirts, tucked boxy tees, wide pleated trousers, and clean low-tops.',
    exampleBrands: ['brand-uniqlo', 'brand-zara', 'brand-hm', 'brand-bershka'],
    recommendedPalette: ['Chalk', 'Warm Beige', 'Sage', 'Slate Grey'],
  },
];

export interface OccasionTaxonomyMeta {
  occasion: StylingOccasion;
  dressCodeCue: string;
  idealStyles: FashionStyleTag[];
  blueprintSlots: Array<{
    slotLabel: string;
    categoryGroup: ChartCategoryGroup;
    defaultGarment: string;
  }>;
}

export const STYLING_OCCASION_CATALOG: OccasionTaxonomyMeta[] = [
  {
    occasion: 'College',
    dressCodeCue: 'Comfortable all-day movement with breathable layers and durable footwear.',
    idealStyles: ['Casual', 'Streetwear', 'Korean Fashion Inspired'],
    blueprintSlots: [
      { slotLabel: 'Top', categoryGroup: 'Tops & Shirts', defaultGarment: 'Heavyweight Cotton T-shirt / Overshirt' },
      { slotLabel: 'Bottom', categoryGroup: 'Bottoms & Denim', defaultGarment: 'Straight / Relaxed Fit Jeans' },
      { slotLabel: 'Footwear', categoryGroup: 'Footwear', defaultGarment: 'Everyday Low-Top Sneakers' },
    ],
  },
  {
    occasion: 'Office',
    dressCodeCue: 'Smart tailored comfort for desk-to-meeting days without stiff restriction.',
    idealStyles: ['Smart Casual', 'Business Professional', 'Minimalist'],
    blueprintSlots: [
      { slotLabel: 'Top', categoryGroup: 'Tops & Shirts', defaultGarment: 'Tailored Cotton / Poplin Shirt' },
      { slotLabel: 'Bottom', categoryGroup: 'Bottoms & Denim', defaultGarment: 'Pleated Trousers or Chinos' },
      { slotLabel: 'Footwear', categoryGroup: 'Footwear', defaultGarment: 'Loafers or Minimalist Leather Shoes' },
    ],
  },
  {
    occasion: 'Interviews',
    dressCodeCue: 'Sharp, clean-lined formalwear projecting confidence and distraction-free fit.',
    idealStyles: ['Business Professional', 'Formal', 'Minimalist'],
    blueprintSlots: [
      { slotLabel: 'Outer Layer', categoryGroup: 'Jackets & Activewear', defaultGarment: 'Structured Single-Breasted Blazer' },
      { slotLabel: 'Shirt / Top', categoryGroup: 'Tops & Shirts', defaultGarment: 'Crisp Formal Button-Down Shirt' },
      { slotLabel: 'Trousers', categoryGroup: 'Bottoms & Denim', defaultGarment: 'Tailored Formal Trousers' },
      { slotLabel: 'Footwear', categoryGroup: 'Footwear', defaultGarment: 'Formal Dress Footwear' },
    ],
  },
  {
    occasion: 'Casual outings',
    dressCodeCue: 'Easy weekend silhouettes balanced across texture, colour, and sneaker comfort.',
    idealStyles: ['Casual', 'Smart Casual', 'Vintage'],
    blueprintSlots: [
      { slotLabel: 'Top', categoryGroup: 'Tops & Shirts', defaultGarment: 'Relaxed Linen Shirt or Polo' },
      { slotLabel: 'Bottom', categoryGroup: 'Bottoms & Denim', defaultGarment: 'Mid-Wash Jeans or Tapered Chinos' },
      { slotLabel: 'Footwear', categoryGroup: 'Footwear', defaultGarment: 'Classic Casual Sneakers' },
    ],
  },
  {
    occasion: 'Parties',
    dressCodeCue: 'High-contrast evening pieces with fluid drape or sharp tailored shoulders.',
    idealStyles: ['Party Wear', 'Luxury', 'Streetwear'],
    blueprintSlots: [
      { slotLabel: 'Hero Piece', categoryGroup: 'Dresses', defaultGarment: 'Draped Midi Dress or Textured Evening Shirt' },
      { slotLabel: 'Outer Layer', categoryGroup: 'Jackets & Activewear', defaultGarment: 'Cropped Jacket or Structured Blazer' },
      { slotLabel: 'Footwear', categoryGroup: 'Footwear', defaultGarment: 'Dress Boots, Heels, or Clean Leather Sneakers' },
    ],
  },
  {
    occasion: 'Weddings',
    dressCodeCue: 'Celebration-ready traditional craftsmanship or formal occasion silhouettes.',
    idealStyles: ['Ethnic / Traditional', 'Luxury', 'Formal'],
    blueprintSlots: [
      { slotLabel: 'Ethnic Ensemble', categoryGroup: 'Kurtas & Ethnic', defaultGarment: 'Silk / Embroidered Kurta Set or Bandhgala' },
      { slotLabel: 'Layer / Dupatta', categoryGroup: 'Jackets & Activewear', defaultGarment: 'Tailored Nehru Jacket or Festive Wrap' },
      { slotLabel: 'Footwear', categoryGroup: 'Footwear', defaultGarment: 'Handcrafted Mojari, Juttis, or Dress Loafers' },
    ],
  },
  {
    occasion: 'Travel',
    dressCodeCue: 'Wrinkle-resistant breathable separates with easy stretch for transit hours.',
    idealStyles: ['Minimalist', 'Sporty / Athleisure', 'Casual'],
    blueprintSlots: [
      { slotLabel: 'Layer', categoryGroup: 'Jackets & Activewear', defaultGarment: 'Lightweight Zip Overshirt or Knit Jacket' },
      { slotLabel: 'Base Top', categoryGroup: 'Tops & Shirts', defaultGarment: 'Breathable Cotton-Modal Tee' },
      { slotLabel: 'Bottom', categoryGroup: 'Bottoms & Denim', defaultGarment: 'Drawstring / Stretch Travel Trousers' },
      { slotLabel: 'Footwear', categoryGroup: 'Footwear', defaultGarment: 'Cushioned Walking Sneakers' },
    ],
  },
  {
    occasion: 'Festivals',
    dressCodeCue: 'Rich jewel or warm earthy tones in breathable handloom and festive silhouettes.',
    idealStyles: ['Ethnic / Traditional', 'Party Wear', 'Vintage'],
    blueprintSlots: [
      { slotLabel: 'Kurta / Ethnic Top', categoryGroup: 'Kurtas & Ethnic', defaultGarment: 'Chanderi / Handloom Cotton Kurta' },
      { slotLabel: 'Bottom', categoryGroup: 'Bottoms & Denim', defaultGarment: 'Straight Leggings, Palazzo, or Churidar' },
      { slotLabel: 'Footwear', categoryGroup: 'Footwear', defaultGarment: 'Festive Sandals or Kolhapuris' },
    ],
  },
  {
    occasion: 'Sports',
    dressCodeCue: 'Performance fabrics calibrated for shoulder mobility and stride support.',
    idealStyles: ['Sporty / Athleisure', 'Streetwear'],
    blueprintSlots: [
      { slotLabel: 'Performance Top', categoryGroup: 'Jackets & Activewear', defaultGarment: 'Moisture-Wicking Training Tee / Zip Layer' },
      { slotLabel: 'Athletic Bottom', categoryGroup: 'Bottoms & Denim', defaultGarment: 'Tapered Track Pants or Running Shorts' },
      { slotLabel: 'Footwear', categoryGroup: 'Footwear', defaultGarment: 'Cushioned Running / Training Shoes' },
    ],
  },
  {
    occasion: 'Everyday wear',
    dressCodeCue: 'Dependable daily staples calibrated to your saved FIT DNA measurements.',
    idealStyles: ['Casual', 'Minimalist', 'Smart Casual'],
    blueprintSlots: [
      { slotLabel: 'Top', categoryGroup: 'Tops & Shirts', defaultGarment: 'Soft Combed Cotton Tee or Casual Shirt' },
      { slotLabel: 'Bottom', categoryGroup: 'Bottoms & Denim', defaultGarment: 'Everyday Chinos or Straight Jeans' },
      { slotLabel: 'Footwear', categoryGroup: 'Footwear', defaultGarment: 'Everyday Trainers' },
    ],
  },
];

export interface ColorSwatchMeta {
  name: string;
  hex: string;
  family: 'Neutral' | 'Warm' | 'Cool' | 'Earth' | 'Jewel';
}

export const STYLE_COLOR_SWATCHES: ColorSwatchMeta[] = [
  { name: 'Crisp White', hex: '#FAF8F4', family: 'Neutral' },
  { name: 'Ivory', hex: '#F2EDE4', family: 'Neutral' },
  { name: 'Warm Beige', hex: '#D8CBB8', family: 'Neutral' },
  { name: 'Camel', hex: '#C69B74', family: 'Earth' },
  { name: 'Espresso', hex: '#5C402B', family: 'Earth' },
  { name: 'Charcoal', hex: '#2D2926', family: 'Neutral' },
  { name: 'Jet Black', hex: '#141210', family: 'Neutral' },
  { name: 'Midnight Navy', hex: '#1E2D45', family: 'Cool' },
  { name: 'Slate Blue', hex: '#58718C', family: 'Cool' },
  { name: 'Indigo', hex: '#2E4369', family: 'Cool' },
  { name: 'Olive', hex: '#5E6648', family: 'Earth' },
  { name: 'Sage', hex: '#8A9A86', family: 'Earth' },
  { name: 'Terracotta', hex: '#A8583B', family: 'Warm' },
  { name: 'Burgundy', hex: '#6B2737', family: 'Jewel' },
  { name: 'Emerald', hex: '#245244', family: 'Jewel' },
  { name: 'Marigold', hex: '#D1932C', family: 'Warm' },
];

export function findColorHex(name: string | undefined | null): string {
  if (!name) return '#D8CBB8';
  const clean = name.trim().toLowerCase();
  const exact = STYLE_COLOR_SWATCHES.find((c) => c.name.toLowerCase() === clean);
  if (exact) return exact.hex;
  if (clean.includes('white') || clean.includes('chalk')) return '#FAF8F4';
  if (clean.includes('ivory') || clean.includes('cream')) return '#F2EDE4';
  if (clean.includes('beige') || clean.includes('sand') || clean.includes('taupe')) return '#D8CBB8';
  if (clean.includes('camel') || clean.includes('tan') || clean.includes('brown')) return '#9B7653';
  if (clean.includes('navy') || clean.includes('indigo') || clean.includes('blue')) return '#1E2D45';
  if (clean.includes('olive') || clean.includes('sage') || clean.includes('green') || clean.includes('emerald')) return '#4F634A';
  if (clean.includes('maroon') || clean.includes('burgundy') || clean.includes('wine')) return '#6B2737';
  if (clean.includes('terracotta') || clean.includes('rust') || clean.includes('orange')) return '#A8583B';
  if (clean.includes('mustard') || clean.includes('marigold') || clean.includes('yellow') || clean.includes('gold')) return '#D1932C';
  if (clean.includes('black') || clean.includes('onyx')) return '#141210';
  if (clean.includes('grey') || clean.includes('gray') || clean.includes('charcoal')) return '#4A4540';
  return '#78563C';
}

export function analyzeColourCoordination(
  garmentPiece: string,
  baseColorName: string
): ColourCoordinationResult {
  const baseSwatch =
    STYLE_COLOR_SWATCHES.find((c) => c.name.toLowerCase() === baseColorName.trim().toLowerCase()) ||
    { name: baseColorName.trim() || 'Warm Beige', hex: findColorHex(baseColorName), family: 'Neutral' as const };

  const isTopLike = /shirt|top|tee|t-shirt|kurta|kurti|blouse|jacket/i.test(garmentPiece);
  const bottomSlot = isTopLike ? 'Bottom / Trousers' : 'Top / Shirt';

  const pairingsByFamily: Record<ColorSwatchMeta['family'], ColourPairingOption[]> = {
    Neutral: [
      {
        harmonyType: 'Neutral Anchor',
        pairingName: `${baseSwatch.name} + Deep Charcoal & Espresso Leather`,
        recommendedPieces: [
          `${bottomSlot} in Charcoal or Tailored Espresso`,
          'Minimalist Loafers or Clean Chalk Sneakers',
        ],
        colors: [
          { name: baseSwatch.name, hex: baseSwatch.hex },
          { name: 'Charcoal', hex: '#2D2926' },
          { name: 'Espresso', hex: '#5C402B' },
        ],
        stylingReason:
          'Balances light and dark neutral values so garment tailoring and proportions stay the visual focal point.',
        bestOccasions: ['Office', 'Interviews'],
      },
      {
        harmonyType: 'Complementary',
        pairingName: `${baseSwatch.name} + Midnight Navy & Camel Accents`,
        recommendedPieces: [
          `${bottomSlot} in Midnight Navy`,
          'Camel Suede Loafers or Belt Accent',
        ],
        colors: [
          { name: baseSwatch.name, hex: baseSwatch.hex },
          { name: 'Midnight Navy', hex: '#1E2D45' },
          { name: 'Camel', hex: '#C69B74' },
        ],
        stylingReason:
          'Pairs crisp neutral tones against cool navy depth while camel warms up footwear and leather trims.',
        bestOccasions: ['Office', 'College', 'Travel'],
      },
      {
        harmonyType: 'Contrasting Accent',
        pairingName: `${baseSwatch.name} + Olive & Terracotta Layer`,
        recommendedPieces: [
          `${bottomSlot} in Olive or Vintage Indigo`,
          'Terracotta / Rust Knit or Pocket Square',
        ],
        colors: [
          { name: baseSwatch.name, hex: baseSwatch.hex },
          { name: 'Olive', hex: '#5E6648' },
          { name: 'Terracotta', hex: '#A8583B' },
        ],
        stylingReason:
          'Introduces grounded earth tones without overwhelming a neutral anchor garment.',
        bestOccasions: ['Casual outings', 'Everyday wear'],
      },
    ],
    Cool: [
      {
        harmonyType: 'Neutral Anchor',
        pairingName: `${baseSwatch.name} + Warm Beige & Crisp White`,
        recommendedPieces: [
          `${bottomSlot} in Warm Beige Chinos or Ivory`,
          'Crisp White Trainers or Espresso Loafers',
        ],
        colors: [
          { name: baseSwatch.name, hex: baseSwatch.hex },
          { name: 'Warm Beige', hex: '#D8CBB8' },
          { name: 'Crisp White', hex: '#FAF8F4' },
        ],
        stylingReason:
          'Classic warm-sand counterpoint softens cool navy/indigo tones for daytime sharpness.',
        bestOccasions: ['Office', 'Casual outings', 'Travel'],
      },
      {
        harmonyType: 'Tonal / Monochrome',
        pairingName: `${baseSwatch.name} + Slate Blue & Charcoal`,
        recommendedPieces: [
          `${bottomSlot} in Charcoal Tailored Wool or Slate Denim`,
          'Jet Black Leather Dress Shoes or Low-Tops',
        ],
        colors: [
          { name: baseSwatch.name, hex: baseSwatch.hex },
          { name: 'Slate Blue', hex: '#58718C' },
          { name: 'Charcoal', hex: '#2D2926' },
        ],
        stylingReason:
          'Low-contrast tonal shifts lengthen the torso-to-leg silhouette cleanly.',
        bestOccasions: ['Office', 'Interviews', 'Parties'],
      },
      {
        harmonyType: 'Contrasting Accent',
        pairingName: `${baseSwatch.name} + Terracotta & Ivory`,
        recommendedPieces: [
          `${bottomSlot} in Ivory / Ecru`,
          'Terracotta Overshirt or Marigold Festive Detail',
        ],
        colors: [
          { name: baseSwatch.name, hex: baseSwatch.hex },
          { name: 'Terracotta', hex: '#A8583B' },
          { name: 'Ivory', hex: '#F2EDE4' },
        ],
        stylingReason:
          'Complementary warm rust directly across the colour wheel enlivens cool blues cleanly.',
        bestOccasions: ['Festivals', 'Casual outings'],
      },
    ],
    Earth: [
      {
        harmonyType: 'Tonal / Monochrome',
        pairingName: `${baseSwatch.name} + Ivory & Warm Beige`,
        recommendedPieces: [
          `${bottomSlot} in Ivory Linen or Ecru Straight Denim`,
          'Espresso Sandals or Tan Sneakers',
        ],
        colors: [
          { name: baseSwatch.name, hex: baseSwatch.hex },
          { name: 'Ivory', hex: '#F2EDE4' },
          { name: 'Warm Beige', hex: '#D8CBB8' },
        ],
        stylingReason:
          'Tonal organic palette suited to Korean-inspired minimalism and relaxed daytime tailoring.',
        bestOccasions: ['College', 'Casual outings', 'Everyday wear'],
      },
      {
        harmonyType: 'Neutral Anchor',
        pairingName: `${baseSwatch.name} + Jet Black & Crisp White`,
        recommendedPieces: [
          `${bottomSlot} in Jet Black Pleated Trousers`,
          'Crisp White Base Tee or Sneaker',
        ],
        colors: [
          { name: baseSwatch.name, hex: baseSwatch.hex },
          { name: 'Jet Black', hex: '#141210' },
          { name: 'Crisp White', hex: '#FAF8F4' },
        ],
        stylingReason:
          'Sharpens earthy olive or camel textures with crisp dark framing for evening transitions.',
        bestOccasions: ['Office', 'Parties'],
      },
      {
        harmonyType: 'Complementary',
        pairingName: `${baseSwatch.name} + Indigo Denim & Camel`,
        recommendedPieces: [
          `${bottomSlot} in Raw Indigo Denim`,
          'Camel Suede Footwear',
        ],
        colors: [
          { name: baseSwatch.name, hex: baseSwatch.hex },
          { name: 'Indigo', hex: '#2E4369' },
          { name: 'Camel', hex: '#C69B74' },
        ],
        stylingReason:
          'Rich indigo anchors olive and espresso hues with timeless casual structure.',
        bestOccasions: ['Travel', 'Casual outings'],
      },
    ],
    Warm: [
      {
        harmonyType: 'Neutral Anchor',
        pairingName: `${baseSwatch.name} + Ivory & Espresso`,
        recommendedPieces: [
          `${bottomSlot} in Ivory Palazzo, Churidar, or Ecru Chinos`,
          'Espresso Mojari, Leather Slides, or Loafers',
        ],
        colors: [
          { name: baseSwatch.name, hex: baseSwatch.hex },
          { name: 'Ivory', hex: '#F2EDE4' },
          { name: 'Espresso', hex: '#5C402B' },
        ],
        stylingReason:
          'Lets warm terracotta or marigold glow without visual clutter, ideal for festive and resort wear.',
        bestOccasions: ['Festivals', 'Weddings', 'Casual outings'],
      },
      {
        harmonyType: 'Complementary',
        pairingName: `${baseSwatch.name} + Midnight Navy & Warm Beige`,
        recommendedPieces: [
          `${bottomSlot} in Midnight Navy Tailored Trousers`,
          'Warm Beige Structured Outer Layer',
        ],
        colors: [
          { name: baseSwatch.name, hex: baseSwatch.hex },
          { name: 'Midnight Navy', hex: '#1E2D45' },
          { name: 'Warm Beige', hex: '#D8CBB8' },
        ],
        stylingReason:
          'Deep navy grounds vibrant warm shades so they read refined even in work-casual contexts.',
        bestOccasions: ['Office', 'Parties'],
      },
    ],
    Jewel: [
      {
        harmonyType: 'Neutral Anchor',
        pairingName: `${baseSwatch.name} + Charcoal & Crisp White`,
        recommendedPieces: [
          `${bottomSlot} in Charcoal or Onyx Tailoring`,
          'Crisp White Inner Shirt or Minimalist Metallic Accent',
        ],
        colors: [
          { name: baseSwatch.name, hex: baseSwatch.hex },
          { name: 'Charcoal', hex: '#2D2926' },
          { name: 'Crisp White', hex: '#FAF8F4' },
        ],
        stylingReason:
          'High-contrast neutral framing highlights jewel saturation for evening, wedding, and formal looks.',
        bestOccasions: ['Parties', 'Weddings', 'Festivals'],
      },
      {
        harmonyType: 'Tonal / Monochrome',
        pairingName: `${baseSwatch.name} + Warm Beige & Espresso`,
        recommendedPieces: [
          `${bottomSlot} in Warm Beige Silk/Cotton Trousers`,
          'Espresso Dress Footwear',
        ],
        colors: [
          { name: baseSwatch.name, hex: baseSwatch.hex },
          { name: 'Warm Beige', hex: '#D8CBB8' },
          { name: 'Espresso', hex: '#5C402B' },
        ],
        stylingReason:
          'Softens deep burgundy or emerald tones for daytime celebrations and smart-casual dinners.',
        bestOccasions: ['Casual outings', 'Festivals'],
      },
    ],
  };

  return {
    garmentPiece: garmentPiece.trim() || 'Shirt / Top',
    baseColor: { name: baseSwatch.name, hex: baseSwatch.hex },
    pairings: pairingsByFamily[baseSwatch.family],
    methodologyNote:
      'Colour pairings follow classical editorial colour-wheel harmony (neutral anchoring, complementary contrast, and tonal gradients). This visual styling guide is distinct from FITORA’s measurement-based size engine.',
  };
}

function buildBrandStoreLink(
  brand: Brand,
  slotLabel: string,
  platforms: ShoppingPlatform[],
  links: BrandPlatformLink[]
): { platformName: string; officialUrl: string; searchUrl: string } {
  const brandLink = links.find((l) => l.brandId === brand.id);
  const platform = brandLink ? platforms.find((p) => p.id === brandLink.platformId) : null;

  if (platform && platform.externalSearchUrl && platform.officialUrl.startsWith('https://')) {
    const rawQuery = `${brand.name} ${slotLabel}`.trim();
    const slugQuery = rawQuery.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const searchUrl = platform.externalSearchUrl
      .replace('{query}', encodeURIComponent(rawQuery))
      .replace('{slugQuery}', encodeURIComponent(slugQuery));
    return {
      platformName: platform.name,
      officialUrl: platform.officialUrl,
      searchUrl: searchUrl.startsWith('https://') ? searchUrl : platform.officialUrl,
    };
  }

  return {
    platformName: `${brand.name} Official`,
    officialUrl: brand.officialUrl,
    searchUrl: brand.officialUrl,
  };
}

function pickColorForStyle(
  style: FashionStyleTag,
  userColors: string[],
  slotIndex: number
): { name: string; hex: string } {
  if (userColors.length > 0) {
    const chosen = userColors[slotIndex % userColors.length];
    return { name: chosen, hex: findColorHex(chosen) };
  }
  const styleMeta = FASHION_STYLE_CATALOG.find((s) => s.tag === style);
  const defaultName = styleMeta?.recommendedPalette[slotIndex % styleMeta.recommendedPalette.length] || 'Warm Beige';
  return { name: defaultName, hex: findColorHex(defaultName) };
}

export interface BuildDeterministicOutfitsParams {
  occasion: StylingOccasion;
  styles: FashionStyleTag[];
  measurements: BodyMeasurementInput;
  fitPreference: FitPreference;
  fashionProfile?: FashionProfileRecord | null;
  fitFeedbackHistory: FitFeedbackRecord[];
  savedProducts: SavedProductRecord[];
  usualSize?: string | null;
  weatherText?: string | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  budgetCurrency?: 'INR' | 'USD';
  brands: Brand[];
  platforms: ShoppingPlatform[];
  brandPlatformLinks: BrandPlatformLink[];
  sizeCharts: BrandSizeChart[];
  liveProducts: Product[];
}

export function buildDeterministicOutfits(
  params: BuildDeterministicOutfitsParams
): OutfitRecommendationSet[] {
  const occasionMeta =
    STYLING_OCCASION_CATALOG.find((o) => o.occasion === params.occasion) ||
    STYLING_OCCASION_CATALOG[0];

  const activeStyles: FashionStyleTag[] =
    params.styles.length > 0
      ? params.styles
      : params.fashionProfile?.preferredStyles.length
      ? params.fashionProfile.preferredStyles
      : occasionMeta.idealStyles.slice(0, 2);

  const primaryStyle = activeStyles[0] || 'Smart Casual';
  const secondaryStyle = activeStyles[1] || occasionMeta.idealStyles[0] || 'Minimalist';
  const userColours = params.fashionProfile?.favouriteColours || [];
  const preferredBrandIds = params.fashionProfile?.preferredBrandIds || [];

  const minBudget = params.budgetMin ?? params.fashionProfile?.budgetMin ?? null;
  const maxBudget = params.budgetMax ?? params.fashionProfile?.budgetMax ?? null;
  const currency = params.budgetCurrency ?? params.fashionProfile?.budgetCurrency ?? 'INR';

  const budgetNote =
    maxBudget !== null
      ? `Calibrated for target budget ${minBudget !== null ? `${currency} ${minBudget.toLocaleString()}–` : 'up to '}${currency} ${maxBudget.toLocaleString()}. No fabricated live prices are shown when retailer price feeds are disconnected.`
      : 'No budget ceiling set. Add a budget range in your Fashion Profile to filter live connected feeds.';

  const weatherNote =
    params.weatherText && params.weatherText.trim()
      ? `Layered around your stated conditions: "${params.weatherText.trim()}".`
      : 'No live weather API is connected — outfits default to balanced breathable layering unless you enter local weather conditions.';

  const buildSingleOutfit = (styleUsed: FashionStyleTag, variantIndex: number): OutfitRecommendationSet => {
    const styleMeta =
      FASHION_STYLE_CATALOG.find((s) => s.tag === styleUsed) || FASHION_STYLE_CATALOG[0];

    const items: OutfitItemSpec[] = occasionMeta.blueprintSlots.map((slot, slotIdx) => {
      const palettePick = pickColorForStyle(styleUsed, userColours, slotIdx + variantIndex);

      // Pick brand priority: user preferred brands matching category -> style example brands -> any brand with chart
      const matchingPreferred = params.brands.filter(
        (b) =>
          preferredBrandIds.includes(b.id) &&
          params.sizeCharts.some((sc) => sc.brandId === b.id && sc.categoryGroup === slot.categoryGroup)
      );
      const matchingStyleBrands = params.brands.filter((b) =>
        styleMeta.exampleBrands.includes(b.id)
      );
      const matchingChartBrands = params.brands.filter((b) =>
        params.sizeCharts.some((sc) => sc.brandId === b.id && sc.categoryGroup === slot.categoryGroup)
      );

      const candidatePool =
        matchingPreferred.length > 0
          ? matchingPreferred
          : matchingStyleBrands.length > 0
          ? matchingStyleBrands
          : matchingChartBrands.length > 0
          ? matchingChartBrands
          : params.brands;

      const selectedBrand =
        candidatePool[(slotIdx + variantIndex) % Math.max(1, candidatePool.length)] ||
        params.brands[0];

      const chart =
        params.sizeCharts.find(
          (sc) => sc.brandId === selectedBrand.id && sc.categoryGroup === slot.categoryGroup
        ) ?? null;

      const sizeRec = computeSizeRecommendation({
        brandId: selectedBrand.id,
        brandName: selectedBrand.name,
        categoryGroup: slot.categoryGroup,
        fitPreference: params.fitPreference,
        measurements: params.measurements,
        sizeChart: chart,
        fitFeedbackHistory: params.fitFeedbackHistory,
        usualSize: params.usualSize,
      });

      // Check real live connected products ONLY (never invent products or prices)
      const liveMatch = params.liveProducts.find((prod) => {
        const groupMatch = prod.chartGroup === slot.categoryGroup;
        const brandMatch = prod.brandId === selectedBrand.id || variantIndex > 0;
        const budgetOk =
          maxBudget === null || prod.currency !== currency || prod.priceNumeric <= maxBudget;
        return groupMatch && brandMatch && budgetOk;
      });

      const storeLink = buildBrandStoreLink(
        selectedBrand,
        slot.defaultGarment,
        params.platforms,
        params.brandPlatformLinks
      );

      const resolvedSize = sizeRec.recommendedSize || 'Unavailable';

      return {
        slotLabel: slot.slotLabel,
        categoryGroup: slot.categoryGroup,
        itemTitle: liveMatch
          ? liveMatch.name
          : `${palettePick.name} ${slot.defaultGarment}`,
        preferredColor: palettePick.name,
        colorHex: palettePick.hex,
        brandId: liveMatch ? liveMatch.brandId : selectedBrand.id,
        brandName: liveMatch ? liveMatch.brandName : selectedBrand.name,
        recommendedSize: resolvedSize,
        alternativeSize: sizeRec.alternativeSize,
        sizeConfidenceLabel: sizeRec.confidenceLabel,
        sizeStatusNote:
          resolvedSize === 'Unavailable'
            ? sizeRec.explanation
            : `${sizeRec.confidenceLabel} confidence · ${chart?.fitStandard || sizeRec.chartVerificationStatus || 'Standard Fit'}`,
        fitGuidance: `${params.fitPreference} fit preference applied · ${selectedBrand.fitNotes}`,
        matchedProductId: liveMatch ? liveMatch.id : null,
        matchedProductPrice: liveMatch ? liveMatch.priceDisplay : null,
        matchedProductSource: liveMatch ? 'live_catalog' : 'brand_storefront_guide',
        platformName: liveMatch ? liveMatch.platformName : storeLink.platformName,
        officialUrl: liveMatch ? liveMatch.officialUrl : storeLink.officialUrl,
        searchUrl: liveMatch ? liveMatch.officialUrl : storeLink.searchUrl,
      };
    });

    const palette = items.map((i) => ({ name: i.preferredColor, hex: i.colorHex }));

    return {
      id: `outfit-${params.occasion.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${variantIndex + 1}-${Date.now()}`,
      title: `${styleUsed} ${params.occasion} Ensemble`,
      occasion: params.occasion,
      styles: Array.from(new Set([styleUsed, ...activeStyles])).slice(0, 3),
      colourPalette: palette,
      rationale: `${occasionMeta.dressCodeCue} Styled with ${styleUsed} silhouettes (${styleMeta.silhouetteCue})${
        userColours.length > 0 ? ` anchored around your saved colour preferences (${userColours.join(', ')}).` : '.'
      }`,
      weatherNote,
      budgetNote,
      items,
      source: 'rule_based_fallback',
    };
  };

  const outfits = [buildSingleOutfit(primaryStyle, 0)];
  if (secondaryStyle !== primaryStyle || activeStyles.length >= 1) {
    outfits.push(buildSingleOutfit(secondaryStyle, 1));
  }
  return outfits;
}

// ============================================================
// CONVERSATION CONTEXT & REPEATED-QUESTION VARIATION HELPERS
// ============================================================

export interface StylistChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

const QUESTION_STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'to', 'of', 'in', 'on', 'at', 'for',
  'with', 'and', 'or', 'can', 'could', 'should', 'would', 'will', 'what', 'which', 'how',
  'why', 'when', 'where', 'me', 'my', 'i', 'you', 'your', 'please', 'tell', 'give', 'some',
  'good', 'best', 'wear', 'outfit', 'outfits', 'clothes', 'style', 'like', 'do', 'does',
]);

function normalizeQuestionText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeQuestion(raw: string): Set<string> {
  const tokens = normalizeQuestionText(raw)
    .split(' ')
    .filter((t) => t.length > 1 && !QUESTION_STOP_WORDS.has(t));
  return new Set(tokens);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const t of a) {
    if (b.has(t)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Finds previous assistant answers given to the exact same or semantically equivalent
 * user question in the current conversation history. Used to avoid repeating verbatim
 * phrasing while keeping factual guidance consistent.
 */
export function findEquivalentPriorAnswers(
  currentPrompt: string,
  history: StylistChatTurn[]
): { repeatCount: number; priorAnswers: string[] } {
  const normCurrent = normalizeQuestionText(currentPrompt);
  if (!normCurrent || history.length === 0) {
    return { repeatCount: 0, priorAnswers: [] };
  }
  const currentTokens = tokenizeQuestion(currentPrompt);
  const priorAnswers: string[] = [];

  for (let i = 0; i < history.length; i++) {
    const turn = history[i];
    if (turn.role !== 'user') continue;
    const normPrev = normalizeQuestionText(turn.text);
    if (!normPrev) continue;

    const exact = normPrev === normCurrent;
    const prevTokens = tokenizeQuestion(turn.text);
    const sim = jaccardSimilarity(currentTokens, prevTokens);
    const isEquivalent =
      exact ||
      (currentTokens.size >= 1 && prevTokens.size >= 1 && sim >= 0.68) ||
      (normCurrent.length >= 14 && (normPrev.includes(normCurrent) || normCurrent.includes(normPrev)));

    if (isEquivalent) {
      const nextTurn = history[i + 1];
      if (nextTurn && nextTurn.role === 'assistant' && nextTurn.text.trim()) {
        priorAnswers.push(nextTurn.text.trim());
      }
    }
  }

  return { repeatCount: priorAnswers.length, priorAnswers };
}

/**
 * Concise, direct, natural fallback reply covering all 8 AI Assistant capabilities.
 * Keeps core advice factually consistent while varying wording/structure when the
 * same or equivalent question is repeated.
 */
export function buildConciseStylistFallbackReply(params: {
  prompt: string;
  occasion: StylingOccasion;
  styles: FashionStyleTag[];
  fitPreference: FitPreference;
  hasMeasurements: boolean;
  hasStyles: boolean;
  favouriteColours: string[];
  budgetMax?: number | null;
  budgetCurrency?: 'INR' | 'USD';
  repeatCount: number;
  priorAnswers: string[];
  fitFeedbackCount: number;
}): string {
  const lower = (params.prompt || '').toLowerCase();
  const fitText = `${params.fitPreference.toLowerCase()} fit`;
  const measNote = params.hasMeasurements
    ? `This follows your saved FIT DNA measurements and ${fitText} preference.`
    : `Add your body measurements in FIT DNA for brand-specific size suggestions.`;
  const measAlt = params.hasMeasurements
    ? `It stays aligned with your ${fitText} profile and recorded measurements.`
    : `Save your measurements in FIT DNA anytime if you want size-specific picks too.`;
  const memoryNote =
    params.fitFeedbackCount > 0
      ? ` I also kept your ${params.fitFeedbackCount} saved Fit Memory note${params.fitFeedbackCount === 1 ? '' : 's'} in mind.`
      : '';

  const pickVariant = (options: string[]): string => {
    const startIdx = params.repeatCount % options.length;
    for (let i = 0; i < options.length; i++) {
      const candidate = options[(startIdx + i) % options.length];
      if (!params.priorAnswers.some((p) => normalizeQuestionText(p) === normalizeQuestionText(candidate))) {
        return candidate;
      }
    }
    return options[startIdx];
  };

  // Detect topic intent
  const isColor = /colou?r|match|pair|palette|shade|wear with|go with/.test(lower);
  const isBudget = /budget|cheap|afford|under \d|rupee|inr|usd|price|cost|save money/.test(lower);
  const isWardrobe = /wardrobe|closet|capsule|essential|staple|already own|already have|re-?wear/.test(lower);
  const isFit = /tight|loose|size|fit|measurement|chest|waist|hip|shoulder|long|short|tall|slim|oversized|relaxed/.test(lower);
  const isKorean = /korean|seoul|k-?fashion/.test(lower);
  const isMinimal = /minimal|clean|quiet|simple|capsule/.test(lower);
  const isStreet = /streetwear|baggy|cargo|hoodie|sneaker/.test(lower);
  const isEthnic = /ethnic|kurta|saree|lehenga|sherwani|wedding|festival|diwali|traditional/.test(lower);
  const isInterview = /interview|boardroom|formal|office|work|corporate|meeting/.test(lower);
  const isCollege = /college|campus|class|university|student/.test(lower);
  const isParty = /party|night out|dinner|date|club|evening/.test(lower);
  const isTravel = /travel|flight|trip|airport|vacation|road trip/.test(lower);

  if (isColor) {
    const baseColour =
      params.favouriteColours[0] ||
      (/navy|blue/.test(lower) ? 'navy' : /black/.test(lower) ? 'black' : /white|ivory/.test(lower) ? 'white' : /green|olive/.test(lower) ? 'olive' : /beige|brown|tan/.test(lower) ? 'warm beige' : 'neutral tones');
    return pickVariant([
      `Pair ${baseColour} with crisp white, charcoal, or warm beige for an easy, balanced look. Add espresso or black shoes to ground it. ${measNote}`,
      `For clean contrast with ${baseColour}, stick to ivory, deep navy, or slate grey. Keep shoes and belt in one neutral tone so the outfit feels put together. ${measAlt}`,
      `A safe three-tone combo with ${baseColour} is one light neutral (white or ecru), one dark anchor (charcoal or espresso), and subtle texture. ${measNote}`,
    ]);
  }

  if (isBudget) {
    const budgetText =
      params.budgetMax && params.budgetMax > 0
        ? `under ${params.budgetCurrency || 'INR'} ${params.budgetMax.toLocaleString()}`
        : 'on a tight budget';
    return pickVariant([
      `To dress well ${budgetText}, spend on clean basics first: one well-fitted shirt, dark straight trousers or jeans, and versatile neutral sneakers. Skip loud prints so you can repeat pieces easily. ${measNote}`,
      `Focus your spend ${budgetText} on three interchangeable staples in navy, ivory, and charcoal—fit matters more than brand tags. Good shoulder and waist alignment instantly looks more expensive. ${measAlt}`,
      `If you are shopping ${budgetText}, build around solid cotton layers and tailored dark bottoms that work for both casual days and smart events. Re-wear the same base with different top layers. ${measNote}`,
    ]);
  }

  if (isWardrobe) {
    return pickVariant([
      `Build a versatile core with two neutral tees, one crisp shirt, one dark pair of trousers, straight jeans, and clean low-top shoes. Those six pieces mix into most weekly outfits. ${measNote}`,
      `Start your wardrobe rotation with solid colours—white, black, navy, beige, and olive—so nearly every top pairs with every bottom. Prioritize breathable fabrics you will actually wear twice a week. ${measAlt}`,
      `Check what already fits well at the shoulders and waist before buying more. Adding just one textured overshirt or clean knit lets you refresh outfits you already own. ${measNote}`,
    ]);
  }

  if (isFit) {
    return pickVariant([
      `Prioritize shoulder width and chest ease for tops, and waist-to-hip comfort for bottoms. For a ${fitText}, size up only if your widest measurement sits near a brand chart's upper limit.${memoryNote} ${measNote}`,
      `A clean ${fitText} should sit flat across the shoulders without pulling at buttons or bunching at the waist. Always check the brand chart rather than trusting letter sizes alone.${memoryNote} ${measAlt}`,
      `Start with the measurement that feels tightest on you—chest or shoulders for tops, waist or hips for pants—and pick the size that clears it comfortably.${memoryNote} ${measNote}`,
    ]);
  }

  if (isKorean) {
    return pickVariant([
      `Go for balanced volume: a slightly cropped or tucked relaxed shirt over wide pleated trousers, finished with clean low-top sneakers. Keep colours muted—ivory, beige, charcoal, or sage. ${measNote}`,
      `Korean-inspired styling is clean and tonal. Layer an unstructured overshirt over a fitted neutral tee, pair with relaxed straight pants, and avoid heavy logos. ${measAlt}`,
      `Think crisp proportions and soft neutrals: boxy top, high-rise wide trousers, simple belt, and minimal white trainers. Light fabrics help the trousers drape cleanly. ${measNote}`,
    ]);
  }

  if (isMinimal) {
    return pickVariant([
      `Stick to two or three quiet colours like ivory, warm beige, and charcoal, and let fabric drape and clean seams do the work. Skip bold graphics and extra accessories. ${measNote}`,
      `A minimalist look works best with tonal layering—a crisp neutral top, straight tailored trousers, and sleek understated footwear. Aim for neat hemlines and balanced shoulders. ${measAlt}`,
      `Keep the silhouette uncluttered: one relaxed top, one structured bottom, and simple leather or canvas shoes in the same colour family. ${measNote}`,
    ]);
  }

  if (isStreet) {
    return pickVariant([
      `Pair a heavyweight boxy tee or hoodie with relaxed cargos or straight denim and retro sneakers. Keep one piece more structured so the outfit looks intentional rather than sloppy. ${measNote}`,
      `For streetwear, contrast textures: crisp cotton jersey on top, durable twill or washed denim below, and chunky or court trainers. Stick to black, chalk, olive, or washed indigo. ${measAlt}`,
      `Balance drop-shoulder volume with a clean break at the ankle on relaxed trousers or jeans, topped with a simple outer layer or cap. ${measNote}`,
    ]);
  }

  if (isEthnic || params.occasion === 'Weddings' || params.occasion === 'Festivals') {
    return pickVariant([
      `Wear a breathable straight kurta in ivory, terracotta, olive, or indigo with tailored churidar, straight pants, or palazzo, and finish with juttis or loafers. Add a Nehru jacket or light dupatta for weddings. ${measNote}`,
      `For festive and wedding wear, let one rich piece stand out—a textured or handloom kurta paired with calm ivory or beige bottoms. Comfortable shoulder and sleeve ease matters for long hours. ${measAlt}`,
      `Keep ethnic looks sharp by balancing festive colour with clean neutral bottoms and classic leather or handcrafted footwear. Avoid overly tight armholes so you can move comfortably. ${measNote}`,
    ]);
  }

  if (isInterview || params.occasion === 'Interviews' || params.occasion === 'Office') {
    return pickVariant([
      `Choose a crisp white, light blue, or muted neutral shirt paired with charcoal or midnight navy tailored trousers and dark loafers or formal shoes. Add a structured blazer for interviews. ${measNote}`,
      `For work or interviews, keep contrast neat and distraction-free: a clean button-down, well-pressed dark trousers with a comfortable waist, and polished leather footwear. ${measAlt}`,
      `A tailored neutral shirt, straight formal trousers, and matching belt and shoes always read sharp in an office or interview setting. Check collar and chest ease so buttons never pull. ${measNote}`,
    ]);
  }

  if (isCollege || params.occasion === 'College') {
    return pickVariant([
      `Go easy and practical: a breathable cotton tee or casual shirt, straight or relaxed jeans, and comfortable low-top sneakers. Add a light overshirt for AC classrooms. ${measNote}`,
      `For college days, combine movement-friendly denim or chinos with solid neutral tops you can swap all week. Clean sneakers and a neat shoulder line pull simple outfits together. ${measAlt}`,
      `Keep campus outfits low-effort by layering an open shirt over a basic crew-neck tee with straight jeans and everyday trainers. ${measNote}`,
    ]);
  }

  if (isParty || params.occasion === 'Parties') {
    return pickVariant([
      `Build contrast with darker tones—charcoal, onyx, burgundy, or emerald—paired with a textured shirt or draped dress and clean boots, heels, or sleek leather sneakers. ${measNote}`,
      `For an evening out, swap everyday basics for richer fabric (satin, crisp poplin, or fine knit) and sharper lines. Keep accessories minimal so the silhouette stands out. ${measAlt}`,
      `Pair a tailored blazer or statement top with dark slim-to-straight bottoms and polished footwear for a clean party-ready balance. ${measNote}`,
    ]);
  }

  if (isTravel || params.occasion === 'Travel') {
    return pickVariant([
      `Dress in wrinkle-resistant layers: a soft cotton-modal tee, a lightweight zip overshirt, stretch travel trousers, and cushioned walking sneakers. You will stay comfortable across changing temperatures. ${measNote}`,
      `For transit, pick breathable fabrics with a bit of stretch and avoid stiff waistbands. One neutral outer layer keeps your whole look tidy while carrying a bag. ${measAlt}`,
      `Combine a relaxed base tee, easy-waist trousers, cushioned trainers, and a compact jacket you can slip on or off quickly. ${measNote}`,
    ]);
  }

  const styleLabel = params.styles.length > 0 ? params.styles.slice(0, 2).join(' and ') : 'clean smart-casual';
  return pickVariant([
    `For ${params.occasion.toLowerCase()}, try a ${styleLabel} base: a breathable neutral top, well-fitted dark trousers or straight jeans, and clean everyday footwear. ${measNote}`,
    `A simple ${params.occasion.toLowerCase()} option is to pair a structured top in ivory, navy, or olive with comfortable straight bottoms and neutral shoes. ${measAlt}`,
    `Keep your ${params.occasion.toLowerCase()} outfit versatile by mixing two calm neutrals with one textured layer in a ${fitText}. ${measNote}`,
  ]);
}

