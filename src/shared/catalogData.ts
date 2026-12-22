import {
  GLOBAL_BRANDS,
  GLOBAL_BRAND_PLATFORM_LINKS,
  GLOBAL_SIZE_CHARTS,
} from './globalBrandsData.ts';
import {
  RETAILER_REGISTRY_BASE,
  derivePlatformDisplayStatus,
} from './retailerRegistry.ts';
import type {
  Brand,
  BrandPlatformLink,
  BrandSizeChart,
  Product,
  ProductCategory,
  ShoppingPlatform,
} from './types.ts';

export const IMG_PATHS = {
  heroAtelier: '/src/assets/images/hero_fitora_atelier_1796451269740.jpg',
  indianEthnic: '/src/assets/images/cat_indian_ethnic_1796451269383.jpg',
  mensTailoring: '/src/assets/images/cat_mens_tailoring_1796451269822.jpg',
  womensContemporary: '/src/assets/images/cat_womens_contemporary_1796451271007.jpg',
  activewearSport: '/src/assets/images/cat_activewear_sport_1796451270770.jpg',
  kidsEssentials: '/src/assets/images/cat_kids_essentials_1796451271189.jpg',
} as const;

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  { id: 'cat-mens-clothing', slug: 'mens-clothing', name: "Men's clothing", segment: 'Men', chartGroup: 'Tops & Shirts', description: 'Tailored menswear essentials, shirting, and casual staples.' },
  { id: 'cat-womens-clothing', slug: 'womens-clothing', name: "Women's clothing", segment: 'Women', chartGroup: 'Tops & Shirts', description: 'Contemporary womenswear, silhouettes, and everyday wardrobe pieces.' },
  { id: 'cat-kids-clothing', slug: 'kids-clothing', name: "Kids' clothing", segment: 'Kids', chartGroup: 'Tops & Shirts', description: 'Soft organic cotton knits, shirts, and easy-fit childrenswear.' },
  { id: 'cat-t-shirts', slug: 't-shirts', name: 'T-shirts', segment: 'Unisex', chartGroup: 'Tops & Shirts', description: 'Crew-neck, relaxed, and heavyweight jersey tees.' },
  { id: 'cat-shirts', slug: 'shirts', name: 'Shirts', segment: 'Unisex', chartGroup: 'Tops & Shirts', description: 'Formal Oxford, linen, and casual button-down shirting.' },
  { id: 'cat-tops', slug: 'tops', name: 'Tops', segment: 'Women', chartGroup: 'Tops & Shirts', description: 'Blouses, structured tunics, and minimalist knit tops.' },
  { id: 'cat-jeans', slug: 'jeans', name: 'Jeans', segment: 'Unisex', chartGroup: 'Bottoms & Denim', description: 'Selvedge, straight, tapered, and high-rise denim.' },
  { id: 'cat-trousers', slug: 'trousers', name: 'Trousers', segment: 'Unisex', chartGroup: 'Bottoms & Denim', description: 'Pleated wool, tailored chinos, and relaxed wide-leg trousers.' },
  { id: 'cat-dresses', slug: 'dresses', name: 'Dresses', segment: 'Women', chartGroup: 'Dresses', description: 'Midi, wrap, and structured day-to-evening dresses.' },
  { id: 'cat-kurtas', slug: 'kurtas', name: 'Kurtas', segment: 'Unisex', chartGroup: 'Kurtas & Ethnic', description: 'Handwoven cotton, chanderi silk, and festive straight kurtas.' },
  { id: 'cat-ethnic-wear', slug: 'ethnic-wear', name: 'Ethnic wear', segment: 'Unisex', chartGroup: 'Kurtas & Ethnic', description: 'Bandhgalas, kurta sets, anarkalis, and occasion ensembles.' },
  { id: 'cat-jackets', slug: 'jackets', name: 'Jackets', segment: 'Unisex', chartGroup: 'Jackets & Activewear', description: 'Structured blazers, overshirts, denim jackets, and outerwear.' },
  { id: 'cat-sportswear', slug: 'sportswear', name: 'Sportswear', segment: 'Unisex', chartGroup: 'Jackets & Activewear', description: 'Performance running shells, track pants, and athletic staples.' },
  { id: 'cat-activewear', slug: 'activewear', name: 'Activewear', segment: 'Unisex', chartGroup: 'Jackets & Activewear', description: 'Training tees, compression layers, and studio leggings.' },
  { id: 'cat-casual-wear', slug: 'casual-wear', name: 'Casual wear', segment: 'Unisex', chartGroup: 'Tops & Shirts', description: 'Everyday relaxed tees, overshirts, hoodies, and denim staples.' },
  { id: 'cat-formal-wear', slug: 'formal-wear', name: 'Formal wear', segment: 'Unisex', chartGroup: 'Tops & Shirts', description: 'Dress shirts, wool trousers, tailored blazers, and office separates.' },
  { id: 'cat-footwear', slug: 'footwear', name: 'Footwear', segment: 'Unisex', chartGroup: 'Footwear', description: 'Running shoes, sneakers, formal leather shoes, and sandals mapped by UK/US/EU/CM foot length.' },
  { id: 'cat-innerwear-lingerie', slug: 'innerwear-lingerie', name: 'Innerwear & Lingerie', segment: 'Unisex', chartGroup: 'Innerwear & Lingerie', description: 'Everyday undergarments, loungewear, bras, and supportive base layers.' },
];

export const BRANDS: Brand[] = GLOBAL_BRANDS;
export const BRAND_PLATFORM_LINKS: BrandPlatformLink[] = GLOBAL_BRAND_PLATFORM_LINKS;
export const BRAND_SIZE_CHARTS: BrandSizeChart[] = GLOBAL_SIZE_CHARTS;

const PLATFORM_DESCRIPTIONS: Record<string, string> = {
  'plat-amazon-in': 'Pan-India marketplace hosting official brand stores across casual, formal, footwear, and ethnic apparel.',
  'plat-flipkart': 'Major Indian e-commerce platform covering everyday fashion, sportswear, footwear, and value labels.',
  'plat-myntra': 'India’s dedicated fashion marketplace hosting verified Indian and global apparel, footwear, and activewear brands.',
  'plat-ajio': 'Reliance fashion platform featuring curated high-street, indie, international, and luxury labels.',
  'plat-nykaa-fashion': 'Curated Indian designer, ethnic, lingerie, and contemporary womenswear and menswear destination.',
  'plat-tatacliq': 'Tata Group fashion and lifestyle retail platform featuring Westside and partner brands.',
  'plat-tatacliq-luxury': 'Tata Group’s premier luxury e-commerce boutique carrying global designer houses and couture labels.',
  'plat-shoppers-stop': 'Established Indian department store chain for formalwear, ethnic wear, footwear, and lifestyle brands.',
  'plat-lifestyle': 'Landmark Group fashion retailer offering casual, ethnic, footwear, and workwear staples.',
  'plat-westside': 'Official Westside (Trent) storefront featuring ETA, Bombay Paisley, Wardrobe, and Studiofit.',
  'plat-pantaloons': 'ABFRL fashion retail platform curating Rangmanch, Ajile, Honey, and everyday family apparel.',
  'plat-reliance-trends': 'Reliance Retail family fashion storefront featuring Avaasa, Performax, Netplay, and Fig.',
  'plat-meesho': 'Accessible Indian commerce marketplace for regional ethnic wear, footwear, and daily basics.',
  'plat-snapdeal': 'Indian value e-commerce marketplace featuring everyday clothing, footwear, and essentials.',
  'plat-limeroad': 'Indian fashion discovery platform spotlighting kurtas, tops, and everyday styles.',
  'plat-bewakoof': 'Direct-to-consumer Indian streetwear and graphic jersey storefront.',
  'plat-firstcry': 'India’s specialized kids, baby, and maternity apparel and footwear marketplace.',
  'plat-jiomart': 'Indian omnichannel retail platform carrying everyday apparel and family essentials.',
  'plat-amazon-global': 'Global multi-brand marketplace spanning apparel, athletic footwear, innerwear, and essentials.',
  'plat-ebay': 'Global marketplace and authenticated streetwear, sneaker, and fashion resale platform.',
  'plat-asos': 'UK-based global fashion destination carrying international high-street, footwear, and activewear brands.',
  'plat-zalando': 'Leading European fashion and lifestyle platform spanning luxury, streetwear, sportswear, and kidswear.',
  'plat-shein': 'International fast-fashion platform accessible in permitted jurisdictions.',
  'plat-temu': 'Global multi-merchant value marketplace carrying everyday apparel, footwear, and accessories.',
  'plat-etsy': 'Global independent artisan and vintage clothing marketplace featuring custom-made garments.',
  'plat-farfetch': 'Global luxury fashion marketplace connecting boutique inventories worldwide.',
  'plat-ssense': 'Curated luxury and avant-garde contemporary designer retail platform based in Montreal.',
  'plat-net-a-porter': 'Premier luxury womenswear digital flagship featuring runway collections and fine tailoring.',
  'plat-revolve': 'Contemporary California fashion destination curated around dresses, denim, and designer resortwear.',
  'plat-shopbop': 'Amazon-owned global boutique specializing in contemporary womenswear, denim, and footwear.',
  'plat-macys': 'Iconic American department store covering apparel, suiting, lingerie, footwear, and kidswear.',
  'plat-nordstrom': 'US luxury and contemporary department store noted for designer tailoring and wide-width footwear.',
  'plat-target': 'American multi-category retailer carrying everyday basics, activewear, innerwear, and family apparel.',
  'plat-walmart': 'Global retail marketplace offering accessible family apparel, athleticwear, and footwear.',
  'plat-nike': 'Official global Nike storefront for performance sportswear, footwear, and Nike Pro gear.',
  'plat-adidas': 'Official Adidas digital flagship for performance training, footwear, and Originals collections.',
  'plat-hm': 'Official H&M online store for seasonal essentials, denim, kidswear, and studio collections.',
  'plat-zara': 'Official Zara global flagship store across Woman, Man, Kids, and Footwear collections.',
  'plat-uniqlo': 'Official Uniqlo LifeWear global platform.',
  'plat-levis': "Official Levi's denim store with full waist-and-inseam fit filters.",
  'plat-puma': 'Official Puma storefront spanning running, footwear, activewear, and motorsport capsules.',
  'plat-tommy': 'Official Tommy Hilfiger global storefront.',
  'plat-ck': 'Official Calvin Klein digital flagship covering apparel, denim, and signature underwear.',
  'plat-mango': 'Official Mango online store for contemporary tailoring, menswear, and dresses.',
  'plat-gap': 'Official GAP storefront for casual denim, knitwear, and family staples.',
};

const AVAILABILITY_NOTES: Record<string, string> = {
  'plat-shein': 'Available only where legally permitted; restricted in select jurisdictions including India.',
  'plat-temu': 'Multi-merchant marketplace; individual garment measurements vary by seller and region.',
};

export const SHOPPING_PLATFORMS: ShoppingPlatform[] = RETAILER_REGISTRY_BASE.map((entry) => ({
  id: entry.id,
  slug: entry.slug,
  name: entry.name,
  market: entry.market,
  category: entry.retailerType,
  platformType: entry.retailerType,
  supportedCategories: entry.supportedCategories || ['Clothing'],
  officialUrl: entry.officialUrl,
  externalSearchUrl: entry.searchUrlTemplate,
  description: PLATFORM_DESCRIPTIONS[entry.id] || entry.disclosureNote,
  availabilityNote: AVAILABILITY_NOTES[entry.id],
  apiAvailable: Boolean(entry.apiAvailable),
  affiliateIntegrationStatus: entry.affiliateIntegrationStatus || 'External Search Only',
  productFeedStatus: entry.productFeedStatus || 'No Public Feed',
  integrationDisplayStatus: derivePlatformDisplayStatus(
    entry.integrationStatus,
    'Not Configured',
    entry.apiAvailable
  ),
  lastCheckedDate: entry.lastCheckedDate || '2026-12-05',
  verifiedUrl: true,
}));

// Zero fabricated products, prices, or stock levels are bundled.
// Live products populate progressively when authorized retailer APIs or feeds are configured.
export const DEMO_PRODUCTS: Product[] = [];
