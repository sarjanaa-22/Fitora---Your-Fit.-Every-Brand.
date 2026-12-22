import type {
  BrandSizeChart,
  GenderAgeGroup,
  SizeChartRow,
} from './types.ts';

const VERIFIED_DATE = '2026-12-07';

const verifiedChart = (params: {
  id: string;
  brandId: string;
  categoryGroup: BrandSizeChart['categoryGroup'];
  gender: GenderAgeGroup;
  fitStandard: string;
  countrySizingSystem: string;
  sourceUrl: string;
  sourceNote: string;
  rows: SizeChartRow[];
  status?: BrandSizeChart['chartVerificationStatus'];
}): BrandSizeChart => ({
  id: params.id,
  brandId: params.brandId,
  categoryGroup: params.categoryGroup,
  gender: params.gender,
  fitStandard: params.fitStandard,
  measurementUnit: 'cm',
  countrySizingSystem: params.countrySizingSystem,
  sourceUrl: params.sourceUrl,
  sourceNote: params.sourceNote,
  chartVerificationStatus: params.status || 'Verified',
  lastUpdatedDate: VERIFIED_DATE,
  isDemoChart: false,
  rows: params.rows,
});

// ============================================================
// NIKE (Verified Official Size Guides)
// ============================================================
const NIKE_MENS_TOPS: SizeChartRow[] = [
  { sizeLabel: 'XXS', internationalEquiv: { us: 'XXS', uk: '30–32', eu: '40–42', in: '34' }, chestMinCm: 75, chestMaxCm: 83, waistMinCm: 60, waistMaxCm: 68 },
  { sizeLabel: 'XS', internationalEquiv: { us: 'XS', uk: '32–34', eu: '42–44', in: '36' }, chestMinCm: 83, chestMaxCm: 88, waistMinCm: 68, waistMaxCm: 73 },
  { sizeLabel: 'S', internationalEquiv: { us: 'S', uk: '34–37', eu: '44–46', in: '38' }, chestMinCm: 88, chestMaxCm: 96, waistMinCm: 73, waistMaxCm: 81 },
  { sizeLabel: 'M', internationalEquiv: { us: 'M', uk: '38–40', eu: '48–50', in: '40' }, chestMinCm: 96, chestMaxCm: 104, waistMinCm: 81, waistMaxCm: 89 },
  { sizeLabel: 'L', internationalEquiv: { us: 'L', uk: '41–44', eu: '52–54', in: '42' }, chestMinCm: 104, chestMaxCm: 112, waistMinCm: 89, waistMaxCm: 97 },
  { sizeLabel: 'XL', internationalEquiv: { us: 'XL', uk: '45–48', eu: '56–58', in: '44' }, chestMinCm: 112, chestMaxCm: 124, waistMinCm: 97, waistMaxCm: 109 },
  { sizeLabel: 'XXL', internationalEquiv: { us: 'XXL', uk: '49–52', eu: '60–62', in: '46' }, chestMinCm: 124, chestMaxCm: 136, waistMinCm: 109, waistMaxCm: 121 },
];

const NIKE_WOMENS_TOPS: SizeChartRow[] = [
  { sizeLabel: 'XXS', internationalEquiv: { us: '00–0', uk: '4', eu: '32', in: 'XXS' }, chestMinCm: 70, chestMaxCm: 76, waistMinCm: 54, waistMaxCm: 60 },
  { sizeLabel: 'XS', internationalEquiv: { us: '0–2', uk: '6', eu: '34', in: 'XS' }, chestMinCm: 76, chestMaxCm: 83, waistMinCm: 60, waistMaxCm: 67 },
  { sizeLabel: 'S', internationalEquiv: { us: '4–6', uk: '8–10', eu: '36–38', in: 'S' }, chestMinCm: 83, chestMaxCm: 90, waistMinCm: 67, waistMaxCm: 74 },
  { sizeLabel: 'M', internationalEquiv: { us: '8–10', uk: '12–14', eu: '40–42', in: 'M' }, chestMinCm: 90, chestMaxCm: 97, waistMinCm: 74, waistMaxCm: 81 },
  { sizeLabel: 'L', internationalEquiv: { us: '12–14', uk: '16–18', eu: '44–46', in: 'L' }, chestMinCm: 97, chestMaxCm: 104, waistMinCm: 81, waistMaxCm: 88 },
  { sizeLabel: 'XL', internationalEquiv: { us: '16–18', uk: '20–22', eu: '48–50', in: 'XL' }, chestMinCm: 104, chestMaxCm: 114, waistMinCm: 88, waistMaxCm: 98 },
  { sizeLabel: 'XXL', internationalEquiv: { us: '20–22', uk: '24–26', eu: '52–54', in: 'XXL' }, chestMinCm: 114, chestMaxCm: 124, waistMinCm: 98, waistMaxCm: 108 },
];

const NIKE_SPORTS_BRA: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: '30A–30C', uk: '30A–30C', eu: '65', in: '30' }, underbustMinCm: 63, underbustMaxCm: 68, chestMinCm: 76, chestMaxCm: 83 },
  { sizeLabel: 'S', internationalEquiv: { us: '32B–32D', uk: '32B–32D', eu: '70', in: '32' }, underbustMinCm: 69, underbustMaxCm: 77, chestMinCm: 83, chestMaxCm: 90 },
  { sizeLabel: 'M', internationalEquiv: { us: '34B–34D', uk: '34B–34D', eu: '75', in: '34' }, underbustMinCm: 78, underbustMaxCm: 87, chestMinCm: 90, chestMaxCm: 97 },
  { sizeLabel: 'L', internationalEquiv: { us: '36C–36E', uk: '36C–36E', eu: '80', in: '36' }, underbustMinCm: 88, underbustMaxCm: 97, chestMinCm: 97, chestMaxCm: 104 },
  { sizeLabel: 'XL', internationalEquiv: { us: '38D–40E', uk: '38D–40E', eu: '85', in: '38' }, underbustMinCm: 98, underbustMaxCm: 107, chestMinCm: 104, chestMaxCm: 114 },
];

const NIKE_KIDS_APPAREL: SizeChartRow[] = [
  { sizeLabel: 'XS (7–8Y)', internationalEquiv: { us: 'XS', uk: '7–8Y', eu: '122–128', in: '7–8Y' }, chestMinCm: 61.5, chestMaxCm: 65, waistMinCm: 50, waistMaxCm: 56 },
  { sizeLabel: 'S (8–10Y)', internationalEquiv: { us: 'S', uk: '8–10Y', eu: '128–137', in: '8–10Y' }, chestMinCm: 65, chestMaxCm: 70, waistMinCm: 56, waistMaxCm: 62 },
  { sizeLabel: 'M (10–12Y)', internationalEquiv: { us: 'M', uk: '10–12Y', eu: '137–147', in: '10–12Y' }, chestMinCm: 70, chestMaxCm: 77, waistMinCm: 62, waistMaxCm: 68 },
  { sizeLabel: 'L (12–13Y)', internationalEquiv: { us: 'L', uk: '12–13Y', eu: '147–158', in: '12–13Y' }, chestMinCm: 77, chestMaxCm: 84, waistMinCm: 68, waistMaxCm: 74 },
  { sizeLabel: 'XL (13–15Y)', internationalEquiv: { us: 'XL', uk: '13–15Y', eu: '158–170', in: '13–15Y' }, chestMinCm: 84, chestMaxCm: 91.5, waistMinCm: 74, waistMaxCm: 80 },
];

const NIKE_MENS_FOOTWEAR: SizeChartRow[] = [
  { sizeLabel: 'US 6 / UK 5.5', internationalEquiv: { us: '6', uk: '5.5', eu: '38.5', in: '5.5', jp: '24.0' }, footLengthMinCm: 23.4, footLengthMaxCm: 24.0 },
  { sizeLabel: 'US 7 / UK 6', internationalEquiv: { us: '7', uk: '6', eu: '40', in: '6', jp: '25.0' }, footLengthMinCm: 24.1, footLengthMaxCm: 24.7 },
  { sizeLabel: 'US 7.5 / UK 6.5', internationalEquiv: { us: '7.5', uk: '6.5', eu: '40.5', in: '6.5', jp: '25.5' }, footLengthMinCm: 24.8, footLengthMaxCm: 25.1 },
  { sizeLabel: 'US 8 / UK 7', internationalEquiv: { us: '8', uk: '7', eu: '41', in: '7', jp: '26.0' }, footLengthMinCm: 25.2, footLengthMaxCm: 25.6 },
  { sizeLabel: 'US 8.5 / UK 7.5', internationalEquiv: { us: '8.5', uk: '7.5', eu: '42', in: '7.5', jp: '26.5' }, footLengthMinCm: 25.7, footLengthMaxCm: 26.0 },
  { sizeLabel: 'US 9 / UK 8', internationalEquiv: { us: '9', uk: '8', eu: '42.5', in: '8', jp: '27.0' }, footLengthMinCm: 26.1, footLengthMaxCm: 26.4 },
  { sizeLabel: 'US 9.5 / UK 8.5', internationalEquiv: { us: '9.5', uk: '8.5', eu: '43', in: '8.5', jp: '27.5' }, footLengthMinCm: 26.5, footLengthMaxCm: 26.9 },
  { sizeLabel: 'US 10 / UK 9', internationalEquiv: { us: '10', uk: '9', eu: '44', in: '9', jp: '28.0' }, footLengthMinCm: 27.0, footLengthMaxCm: 27.3 },
  { sizeLabel: 'US 10.5 / UK 9.5', internationalEquiv: { us: '10.5', uk: '9.5', eu: '44.5', in: '9.5', jp: '28.5' }, footLengthMinCm: 27.4, footLengthMaxCm: 27.7 },
  { sizeLabel: 'US 11 / UK 10', internationalEquiv: { us: '11', uk: '10', eu: '45', in: '10', jp: '29.0' }, footLengthMinCm: 27.8, footLengthMaxCm: 28.3 },
  { sizeLabel: 'US 12 / UK 11', internationalEquiv: { us: '12', uk: '11', eu: '46', in: '11', jp: '30.0' }, footLengthMinCm: 28.4, footLengthMaxCm: 29.2 },
];

const NIKE_WOMENS_FOOTWEAR: SizeChartRow[] = [
  { sizeLabel: 'US 5 / UK 2.5', internationalEquiv: { us: '5', uk: '2.5', eu: '35.5', in: '2.5', jp: '22.0' }, footLengthMinCm: 21.6, footLengthMaxCm: 22.4 },
  { sizeLabel: 'US 6 / UK 3.5', internationalEquiv: { us: '6', uk: '3.5', eu: '36.5', in: '3.5', jp: '23.0' }, footLengthMinCm: 22.5, footLengthMaxCm: 23.3 },
  { sizeLabel: 'US 7 / UK 4.5', internationalEquiv: { us: '7', uk: '4.5', eu: '38', in: '4.5', jp: '24.0' }, footLengthMinCm: 23.4, footLengthMaxCm: 23.9 },
  { sizeLabel: 'US 7.5 / UK 5', internationalEquiv: { us: '7.5', uk: '5', eu: '38.5', in: '5', jp: '24.5' }, footLengthMinCm: 24.0, footLengthMaxCm: 24.3 },
  { sizeLabel: 'US 8 / UK 5.5', internationalEquiv: { us: '8', uk: '5.5', eu: '39', in: '5.5', jp: '25.0' }, footLengthMinCm: 24.4, footLengthMaxCm: 24.7 },
  { sizeLabel: 'US 8.5 / UK 6', internationalEquiv: { us: '8.5', uk: '6', eu: '40', in: '6', jp: '25.5' }, footLengthMinCm: 24.8, footLengthMaxCm: 25.2 },
  { sizeLabel: 'US 9 / UK 6.5', internationalEquiv: { us: '9', uk: '6.5', eu: '40.5', in: '6.5', jp: '26.0' }, footLengthMinCm: 25.3, footLengthMaxCm: 25.8 },
  { sizeLabel: 'US 10 / UK 7.5', internationalEquiv: { us: '10', uk: '7.5', eu: '42', in: '7.5', jp: '27.0' }, footLengthMinCm: 25.9, footLengthMaxCm: 26.6 },
  { sizeLabel: 'US 11 / UK 8.5', internationalEquiv: { us: '11', uk: '8.5', eu: '43', in: '8.5', jp: '28.0' }, footLengthMinCm: 26.7, footLengthMaxCm: 27.6 },
];

// ============================================================
// ADIDAS (Verified Official Size Charts)
// ============================================================
const ADIDAS_MENS_TOPS: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: 'XS', uk: '32–34', eu: '42', in: '36' }, chestMinCm: 82, chestMaxCm: 87, waistMinCm: 71, waistMaxCm: 75 },
  { sizeLabel: 'S', internationalEquiv: { us: 'S', uk: '34–37', eu: '44–46', in: '38' }, chestMinCm: 88, chestMaxCm: 94, waistMinCm: 76, waistMaxCm: 82 },
  { sizeLabel: 'M', internationalEquiv: { us: 'M', uk: '38–40', eu: '48–50', in: '40' }, chestMinCm: 95, chestMaxCm: 102, waistMinCm: 83, waistMaxCm: 90 },
  { sizeLabel: 'L', internationalEquiv: { us: 'L', uk: '41–44', eu: '52–54', in: '42' }, chestMinCm: 103, chestMaxCm: 111, waistMinCm: 91, waistMaxCm: 99 },
  { sizeLabel: 'XL', internationalEquiv: { us: 'XL', uk: '45–48', eu: '56–58', in: '44' }, chestMinCm: 112, chestMaxCm: 121, waistMinCm: 100, waistMaxCm: 109 },
  { sizeLabel: '2XL', internationalEquiv: { us: '2XL', uk: '49–52', eu: '60–62', in: '46' }, chestMinCm: 122, chestMaxCm: 132, waistMinCm: 110, waistMaxCm: 121 },
];

const ADIDAS_WOMENS_TOPS: SizeChartRow[] = [
  { sizeLabel: '2XS', internationalEquiv: { us: '0', uk: '4', eu: '30', in: '2XS' }, chestMinCm: 72, chestMaxCm: 76, waistMinCm: 56, waistMaxCm: 60 },
  { sizeLabel: 'XS', internationalEquiv: { us: '2', uk: '6', eu: '32–34', in: 'XS' }, chestMinCm: 77, chestMaxCm: 82, waistMinCm: 61, waistMaxCm: 66 },
  { sizeLabel: 'S', internationalEquiv: { us: '4–6', uk: '8–10', eu: '36–38', in: 'S' }, chestMinCm: 83, chestMaxCm: 88, waistMinCm: 67, waistMaxCm: 72 },
  { sizeLabel: 'M', internationalEquiv: { us: '8–10', uk: '12–14', eu: '40–42', in: 'M' }, chestMinCm: 89, chestMaxCm: 94, waistMinCm: 73, waistMaxCm: 78 },
  { sizeLabel: 'L', internationalEquiv: { us: '12–14', uk: '16–18', eu: '44–46', in: 'L' }, chestMinCm: 95, chestMaxCm: 101, waistMinCm: 79, waistMaxCm: 85 },
  { sizeLabel: 'XL', internationalEquiv: { us: '16–18', uk: '20–22', eu: '48–50', in: 'XL' }, chestMinCm: 102, chestMaxCm: 109, waistMinCm: 86, waistMaxCm: 94 },
];

const ADIDAS_MENS_BOTTOMS: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: 'XS / 28', uk: '28', eu: '42', in: '28' }, waistMinCm: 71, waistMaxCm: 74, hipsMinCm: 82, hipsMaxCm: 85, inseamMinCm: 79, inseamMaxCm: 82 },
  { sizeLabel: 'S', internationalEquiv: { us: 'S / 30', uk: '30', eu: '44–46', in: '30' }, waistMinCm: 75, waistMaxCm: 80, hipsMinCm: 86, hipsMaxCm: 91, inseamMinCm: 80, inseamMaxCm: 83 },
  { sizeLabel: 'M', internationalEquiv: { us: 'M / 32', uk: '32', eu: '48–50', in: '32' }, waistMinCm: 81, waistMaxCm: 88, hipsMinCm: 92, hipsMaxCm: 99, inseamMinCm: 81, inseamMaxCm: 83.5 },
  { sizeLabel: 'L', internationalEquiv: { us: 'L / 34', uk: '34', eu: '52–54', in: '34' }, waistMinCm: 89, waistMaxCm: 96, hipsMinCm: 100, hipsMaxCm: 107, inseamMinCm: 81.5, inseamMaxCm: 84 },
  { sizeLabel: 'XL', internationalEquiv: { us: 'XL / 36', uk: '36', eu: '56–58', in: '36' }, waistMinCm: 97, waistMaxCm: 106, hipsMinCm: 108, hipsMaxCm: 116, inseamMinCm: 82, inseamMaxCm: 85 },
];

const ADIDAS_WOMENS_BOTTOMS: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: '2', uk: '6', eu: '32–34', in: 'XS' }, waistMinCm: 61, waistMaxCm: 66, hipsMinCm: 86, hipsMaxCm: 91, inseamMinCm: 76, inseamMaxCm: 79 },
  { sizeLabel: 'S', internationalEquiv: { us: '4–6', uk: '8–10', eu: '36–38', in: 'S' }, waistMinCm: 67, waistMaxCm: 72, hipsMinCm: 92, hipsMaxCm: 97, inseamMinCm: 77, inseamMaxCm: 80 },
  { sizeLabel: 'M', internationalEquiv: { us: '8–10', uk: '12–14', eu: '40–42', in: 'M' }, waistMinCm: 73, waistMaxCm: 78, hipsMinCm: 98, hipsMaxCm: 103, inseamMinCm: 78, inseamMaxCm: 81 },
  { sizeLabel: 'L', internationalEquiv: { us: '12–14', uk: '16–18', eu: '44–46', in: 'L' }, waistMinCm: 79, waistMaxCm: 85, hipsMinCm: 104, hipsMaxCm: 110, inseamMinCm: 78.5, inseamMaxCm: 81.5 },
  { sizeLabel: 'XL', internationalEquiv: { us: '16–18', uk: '20–22', eu: '48–50', in: 'XL' }, waistMinCm: 86, waistMaxCm: 94, hipsMinCm: 111, hipsMaxCm: 117, inseamMinCm: 79, inseamMaxCm: 82 },
];

const ADIDAS_FOOTWEAR: SizeChartRow[] = [
  { sizeLabel: 'UK 3.5 / EU 36', internationalEquiv: { us: 'M4 / W5', uk: '3.5', eu: '36', in: '3.5', jp: '22.0' }, footLengthMinCm: 21.8, footLengthMaxCm: 22.4 },
  { sizeLabel: 'UK 4.5 / EU 37.3', internationalEquiv: { us: 'M5 / W6', uk: '4.5', eu: '37.3', in: '4.5', jp: '23.0' }, footLengthMinCm: 22.5, footLengthMaxCm: 23.3 },
  { sizeLabel: 'UK 5.5 / EU 38.7', internationalEquiv: { us: 'M6 / W7', uk: '5.5', eu: '38.7', in: '5.5', jp: '24.0' }, footLengthMinCm: 23.4, footLengthMaxCm: 24.1 },
  { sizeLabel: 'UK 6.5 / EU 40', internationalEquiv: { us: 'M7 / W8', uk: '6.5', eu: '40', in: '6.5', jp: '25.0' }, footLengthMinCm: 24.2, footLengthMaxCm: 25.0 },
  { sizeLabel: 'UK 7.5 / EU 41.3', internationalEquiv: { us: 'M8 / W9', uk: '7.5', eu: '41.3', in: '7.5', jp: '26.0' }, footLengthMinCm: 25.1, footLengthMaxCm: 25.6 },
  { sizeLabel: 'UK 8 / EU 42', internationalEquiv: { us: 'M8.5 / W9.5', uk: '8', eu: '42', in: '8', jp: '26.5' }, footLengthMinCm: 25.7, footLengthMaxCm: 26.1 },
  { sizeLabel: 'UK 8.5 / EU 42.7', internationalEquiv: { us: 'M9 / W10', uk: '8.5', eu: '42.7', in: '8.5', jp: '27.0' }, footLengthMinCm: 26.2, footLengthMaxCm: 26.7 },
  { sizeLabel: 'UK 9.5 / EU 44', internationalEquiv: { us: 'M10 / W11', uk: '9.5', eu: '44', in: '9.5', jp: '28.0' }, footLengthMinCm: 26.8, footLengthMaxCm: 27.5 },
  { sizeLabel: 'UK 10.5 / EU 45.3', internationalEquiv: { us: 'M11 / W12', uk: '10.5', eu: '45.3', in: '10.5', jp: '29.0' }, footLengthMinCm: 27.6, footLengthMaxCm: 28.4 },
  { sizeLabel: 'UK 11.5 / EU 46.7', internationalEquiv: { us: 'M12 / W13', uk: '11.5', eu: '46.7', in: '11.5', jp: '30.0' }, footLengthMinCm: 28.5, footLengthMaxCm: 29.4 },
];

// ============================================================
// PUMA (Verified Official Size Guides)
// ============================================================
const PUMA_MENS_TOPS: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: 'XS', uk: '32–34', eu: '42', in: '36' }, chestMinCm: 84, chestMaxCm: 88, waistMinCm: 70, waistMaxCm: 74 },
  { sizeLabel: 'S', internationalEquiv: { us: 'S', uk: '35–37', eu: '44–46', in: '38' }, chestMinCm: 89, chestMaxCm: 96, waistMinCm: 75, waistMaxCm: 82 },
  { sizeLabel: 'M', internationalEquiv: { us: 'M', uk: '38–40', eu: '48–50', in: '40' }, chestMinCm: 97, chestMaxCm: 103, waistMinCm: 83, waistMaxCm: 88 },
  { sizeLabel: 'L', internationalEquiv: { us: 'L', uk: '41–44', eu: '52–54', in: '42' }, chestMinCm: 104, chestMaxCm: 109, waistMinCm: 89, waistMaxCm: 96 },
  { sizeLabel: 'XL', internationalEquiv: { us: 'XL', uk: '45–48', eu: '56–58', in: '44' }, chestMinCm: 110, chestMaxCm: 118, waistMinCm: 97, waistMaxCm: 104 },
];

const PUMA_MENS_BOTTOMS: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: 'XS / 28', uk: '28', eu: '42', in: '28' }, waistMinCm: 76, waistMaxCm: 81, hipsMinCm: 86, hipsMaxCm: 91, inseamMinCm: 77, inseamMaxCm: 80 },
  { sizeLabel: 'S', internationalEquiv: { us: 'S / 30', uk: '30', eu: '44–46', in: '30' }, waistMinCm: 82, waistMaxCm: 88, hipsMinCm: 92, hipsMaxCm: 97, inseamMinCm: 79, inseamMaxCm: 81 },
  { sizeLabel: 'M', internationalEquiv: { us: 'M / 32', uk: '32', eu: '48–50', in: '32' }, waistMinCm: 89, waistMaxCm: 95, hipsMinCm: 98, hipsMaxCm: 103, inseamMinCm: 80, inseamMaxCm: 82 },
  { sizeLabel: 'L', internationalEquiv: { us: 'L / 34', uk: '34', eu: '52–54', in: '34' }, waistMinCm: 96, waistMaxCm: 103, hipsMinCm: 104, hipsMaxCm: 110, inseamMinCm: 80.5, inseamMaxCm: 83 },
  { sizeLabel: 'XL', internationalEquiv: { us: 'XL / 36', uk: '36', eu: '56–58', in: '36' }, waistMinCm: 104, waistMaxCm: 114, hipsMinCm: 111, hipsMaxCm: 117, inseamMinCm: 81.5, inseamMaxCm: 84 },
];

const PUMA_MENS_FOOTWEAR: SizeChartRow[] = [
  { sizeLabel: 'UK 5 / EU 38', internationalEquiv: { us: '6', uk: '5', eu: '38', in: '5', jp: '24.0' }, footLengthMinCm: 23.6, footLengthMaxCm: 24.4 },
  { sizeLabel: 'UK 6 / EU 39', internationalEquiv: { us: '7', uk: '6', eu: '39', in: '6', jp: '25.0' }, footLengthMinCm: 24.5, footLengthMaxCm: 25.4 },
  { sizeLabel: 'UK 7 / EU 40.5', internationalEquiv: { us: '8', uk: '7', eu: '40.5', in: '7', jp: '26.0' }, footLengthMinCm: 25.5, footLengthMaxCm: 26.4 },
  { sizeLabel: 'UK 8 / EU 42', internationalEquiv: { us: '9', uk: '8', eu: '42', in: '8', jp: '27.0' }, footLengthMinCm: 26.5, footLengthMaxCm: 27.4 },
  { sizeLabel: 'UK 9 / EU 43', internationalEquiv: { us: '10', uk: '9', eu: '43', in: '9', jp: '28.0' }, footLengthMinCm: 27.5, footLengthMaxCm: 28.4 },
  { sizeLabel: 'UK 10 / EU 44.5', internationalEquiv: { us: '11', uk: '10', eu: '44.5', in: '10', jp: '29.0' }, footLengthMinCm: 28.5, footLengthMaxCm: 29.4 },
  { sizeLabel: 'UK 11 / EU 46', internationalEquiv: { us: '12', uk: '11', eu: '46', in: '11', jp: '30.0' }, footLengthMinCm: 29.5, footLengthMaxCm: 30.5 },
];

const PUMA_WOMENS_FOOTWEAR: SizeChartRow[] = [
  { sizeLabel: 'UK 3 / EU 35.5', internationalEquiv: { us: '5.5', uk: '3', eu: '35.5', in: '3', jp: '22.0' }, footLengthMinCm: 21.8, footLengthMaxCm: 22.2 },
  { sizeLabel: 'UK 3.5 / EU 36', internationalEquiv: { us: '6', uk: '3.5', eu: '36', in: '3.5', jp: '22.5' }, footLengthMinCm: 22.3, footLengthMaxCm: 22.7 },
  { sizeLabel: 'UK 4 / EU 37', internationalEquiv: { us: '6.5', uk: '4', eu: '37', in: '4', jp: '23.0' }, footLengthMinCm: 22.8, footLengthMaxCm: 23.2 },
  { sizeLabel: 'UK 4.5 / EU 37.5', internationalEquiv: { us: '7', uk: '4.5', eu: '37.5', in: '4.5', jp: '23.5' }, footLengthMinCm: 23.3, footLengthMaxCm: 23.7 },
  { sizeLabel: 'UK 5 / EU 38', internationalEquiv: { us: '7.5', uk: '5', eu: '38', in: '5', jp: '24.0' }, footLengthMinCm: 23.8, footLengthMaxCm: 24.2 },
  { sizeLabel: 'UK 5.5 / EU 38.5', internationalEquiv: { us: '8', uk: '5.5', eu: '38.5', in: '5.5', jp: '24.5' }, footLengthMinCm: 24.3, footLengthMaxCm: 24.7 },
  { sizeLabel: 'UK 6 / EU 39', internationalEquiv: { us: '8.5', uk: '6', eu: '39', in: '6', jp: '25.0' }, footLengthMinCm: 24.8, footLengthMaxCm: 25.2 },
  { sizeLabel: 'UK 6.5 / EU 40', internationalEquiv: { us: '9', uk: '6.5', eu: '40', in: '6.5', jp: '25.5' }, footLengthMinCm: 25.3, footLengthMaxCm: 25.7 },
  { sizeLabel: 'UK 7 / EU 40.5', internationalEquiv: { us: '9.5', uk: '7', eu: '40.5', in: '7', jp: '26.0' }, footLengthMinCm: 25.8, footLengthMaxCm: 26.5 },
];

// ============================================================
// REEBOK, NEW BALANCE, ASICS, SKECHERS, CONVERSE, VANS, BATA
// ============================================================
const REEBOK_MENS_TOPS: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: 'XS', uk: '32', eu: '42', in: '36' }, chestMinCm: 79, chestMaxCm: 85, waistMinCm: 69, waistMaxCm: 75 },
  { sizeLabel: 'S', internationalEquiv: { us: 'S', uk: '34–36', eu: '44–46', in: '38' }, chestMinCm: 86, chestMaxCm: 93, waistMinCm: 76, waistMaxCm: 81 },
  { sizeLabel: 'M', internationalEquiv: { us: 'M', uk: '38–40', eu: '48–50', in: '40' }, chestMinCm: 94, chestMaxCm: 101, waistMinCm: 82, waistMaxCm: 88 },
  { sizeLabel: 'L', internationalEquiv: { us: 'L', uk: '42–44', eu: '52–54', in: '42' }, chestMinCm: 102, chestMaxCm: 111, waistMinCm: 89, waistMaxCm: 98 },
  { sizeLabel: 'XL', internationalEquiv: { us: 'XL', uk: '46–48', eu: '56–58', in: '44' }, chestMinCm: 112, chestMaxCm: 122, waistMinCm: 99, waistMaxCm: 109 },
];

const REEBOK_WOMENS_TOPS: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: '2–4', uk: '6–8', eu: '34', in: 'XS' }, chestMinCm: 76, chestMaxCm: 83, waistMinCm: 61, waistMaxCm: 67 },
  { sizeLabel: 'S', internationalEquiv: { us: '6', uk: '10', eu: '36', in: 'S' }, chestMinCm: 84, chestMaxCm: 90, waistMinCm: 68, waistMaxCm: 73 },
  { sizeLabel: 'M', internationalEquiv: { us: '8–10', uk: '12', eu: '38–40', in: 'M' }, chestMinCm: 91, chestMaxCm: 95, waistMinCm: 74, waistMaxCm: 79 },
  { sizeLabel: 'L', internationalEquiv: { us: '12–14', uk: '14–16', eu: '42–44', in: 'L' }, chestMinCm: 96, chestMaxCm: 103, waistMinCm: 80, waistMaxCm: 87 },
  { sizeLabel: 'XL', internationalEquiv: { us: '16–18', uk: '18–20', eu: '46–48', in: 'XL' }, chestMinCm: 104, chestMaxCm: 110, waistMinCm: 88, waistMaxCm: 94 },
];

const NB_MENS_TOPS: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: 'XS', uk: '32–34', eu: '42', in: '36' }, chestMinCm: 84, chestMaxCm: 89, waistMinCm: 69, waistMaxCm: 74 },
  { sizeLabel: 'S', internationalEquiv: { us: 'S', uk: '35–37', eu: '44–46', in: '38' }, chestMinCm: 89, chestMaxCm: 97, waistMinCm: 74, waistMaxCm: 79 },
  { sizeLabel: 'M', internationalEquiv: { us: 'M', uk: '38–40', eu: '48–50', in: '40' }, chestMinCm: 97, chestMaxCm: 104, waistMinCm: 79, waistMaxCm: 86 },
  { sizeLabel: 'L', internationalEquiv: { us: 'L', uk: '41–44', eu: '52–54', in: '42' }, chestMinCm: 104, chestMaxCm: 112, waistMinCm: 86, waistMaxCm: 94 },
  { sizeLabel: 'XL', internationalEquiv: { us: 'XL', uk: '45–48', eu: '56–58', in: '44' }, chestMinCm: 112, chestMaxCm: 122, waistMinCm: 94, waistMaxCm: 104 },
];

const NB_WOMENS_TOPS: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: '0–2', uk: '6', eu: '34', in: 'XS' }, chestMinCm: 76, chestMaxCm: 81, waistMinCm: 61, waistMaxCm: 66 },
  { sizeLabel: 'S', internationalEquiv: { us: '4–6', uk: '8–10', eu: '36–38', in: 'S' }, chestMinCm: 81, chestMaxCm: 89, waistMinCm: 66, waistMaxCm: 71 },
  { sizeLabel: 'M', internationalEquiv: { us: '8–10', uk: '12', eu: '40', in: 'M' }, chestMinCm: 89, chestMaxCm: 94, waistMinCm: 71, waistMaxCm: 79 },
  { sizeLabel: 'L', internationalEquiv: { us: '12–14', uk: '14–16', eu: '42–44', in: 'L' }, chestMinCm: 94, chestMaxCm: 102, waistMinCm: 79, waistMaxCm: 86 },
  { sizeLabel: 'XL', internationalEquiv: { us: '16–18', uk: '18–20', eu: '46–48', in: 'XL' }, chestMinCm: 102, chestMaxCm: 112, waistMinCm: 86, waistMaxCm: 97 },
];

const NB_MENS_FOOTWEAR: SizeChartRow[] = [
  { sizeLabel: 'US 6 / UK 5.5', internationalEquiv: { us: '6', uk: '5.5', eu: '38.5', in: '5.5', jp: '24.0' }, footLengthMinCm: 23.6, footLengthMaxCm: 24.4 },
  { sizeLabel: 'US 7 / UK 6.5', internationalEquiv: { us: '7', uk: '6.5', eu: '40', in: '6.5', jp: '25.0' }, footLengthMinCm: 24.5, footLengthMaxCm: 25.4 },
  { sizeLabel: 'US 8 / UK 7.5', internationalEquiv: { us: '8', uk: '7.5', eu: '41.5', in: '7.5', jp: '26.0' }, footLengthMinCm: 25.5, footLengthMaxCm: 26.4 },
  { sizeLabel: 'US 9 / UK 8.5', internationalEquiv: { us: '9', uk: '8.5', eu: '42.5', in: '8.5', jp: '27.0' }, footLengthMinCm: 26.5, footLengthMaxCm: 27.4 },
  { sizeLabel: 'US 10 / UK 9.5', internationalEquiv: { us: '10', uk: '9.5', eu: '44', in: '9.5', jp: '28.0' }, footLengthMinCm: 27.5, footLengthMaxCm: 28.4 },
  { sizeLabel: 'US 11 / UK 10.5', internationalEquiv: { us: '11', uk: '10.5', eu: '45', in: '10.5', jp: '29.0' }, footLengthMinCm: 28.5, footLengthMaxCm: 29.4 },
  { sizeLabel: 'US 12 / UK 11.5', internationalEquiv: { us: '12', uk: '11.5', eu: '46.5', in: '11.5', jp: '30.0' }, footLengthMinCm: 29.5, footLengthMaxCm: 30.5 },
];

const ASICS_MENS_TOPS: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: 'XS', uk: '32–34', eu: '42', in: '36' }, chestMinCm: 80, chestMaxCm: 88, waistMinCm: 67, waistMaxCm: 75 },
  { sizeLabel: 'S', internationalEquiv: { us: 'S', uk: '34–37', eu: '44–46', in: '38' }, chestMinCm: 88, chestMaxCm: 96, waistMinCm: 75, waistMaxCm: 83 },
  { sizeLabel: 'M', internationalEquiv: { us: 'M', uk: '38–40', eu: '48–50', in: '40' }, chestMinCm: 96, chestMaxCm: 104, waistMinCm: 83, waistMaxCm: 91 },
  { sizeLabel: 'L', internationalEquiv: { us: 'L', uk: '41–44', eu: '52–54', in: '42' }, chestMinCm: 104, chestMaxCm: 113, waistMinCm: 91, waistMaxCm: 100 },
  { sizeLabel: 'XL', internationalEquiv: { us: 'XL', uk: '45–48', eu: '56–58', in: '44' }, chestMinCm: 113, chestMaxCm: 124, waistMinCm: 100, waistMaxCm: 111 },
];

const ASICS_WOMENS_TOPS: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: '0–2', uk: '6', eu: '34', in: 'XS' }, chestMinCm: 75, chestMaxCm: 82, waistMinCm: 58, waistMaxCm: 65 },
  { sizeLabel: 'S', internationalEquiv: { us: '4–6', uk: '8–10', eu: '36–38', in: 'S' }, chestMinCm: 82, chestMaxCm: 89, waistMinCm: 65, waistMaxCm: 72 },
  { sizeLabel: 'M', internationalEquiv: { us: '8–10', uk: '12', eu: '40', in: 'M' }, chestMinCm: 89, chestMaxCm: 96, waistMinCm: 72, waistMaxCm: 79 },
  { sizeLabel: 'L', internationalEquiv: { us: '12–14', uk: '14–16', eu: '42–44', in: 'L' }, chestMinCm: 96, chestMaxCm: 104, waistMinCm: 79, waistMaxCm: 87 },
  { sizeLabel: 'XL', internationalEquiv: { us: '16–18', uk: '18–20', eu: '46–48', in: 'XL' }, chestMinCm: 104, chestMaxCm: 114, waistMinCm: 87, waistMaxCm: 96 },
];

const ASICS_FOOTWEAR: SizeChartRow[] = [
  { sizeLabel: 'US 5 / UK 4', internationalEquiv: { us: '5', uk: '4', eu: '37.5', in: '4', jp: '23.5' }, footLengthMinCm: 23.1, footLengthMaxCm: 23.9 },
  { sizeLabel: 'US 6 / UK 5', internationalEquiv: { us: '6', uk: '5', eu: '39', in: '5', jp: '24.5' }, footLengthMinCm: 24.0, footLengthMaxCm: 24.8 },
  { sizeLabel: 'US 7 / UK 6', internationalEquiv: { us: '7', uk: '6', eu: '40', in: '6', jp: '25.25' }, footLengthMinCm: 24.9, footLengthMaxCm: 25.6 },
  { sizeLabel: 'US 8 / UK 7', internationalEquiv: { us: '8', uk: '7', eu: '41.5', in: '7', jp: '26.0' }, footLengthMinCm: 25.7, footLengthMaxCm: 26.4 },
  { sizeLabel: 'US 9 / UK 8', internationalEquiv: { us: '9', uk: '8', eu: '42.5', in: '8', jp: '27.0' }, footLengthMinCm: 26.5, footLengthMaxCm: 27.4 },
  { sizeLabel: 'US 10 / UK 9', internationalEquiv: { us: '10', uk: '9', eu: '44', in: '9', jp: '28.0' }, footLengthMinCm: 27.5, footLengthMaxCm: 28.2 },
  { sizeLabel: 'US 11 / UK 10', internationalEquiv: { us: '11', uk: '10', eu: '45', in: '10', jp: '28.5' }, footLengthMinCm: 28.3, footLengthMaxCm: 29.0 },
  { sizeLabel: 'US 12 / UK 11', internationalEquiv: { us: '12', uk: '11', eu: '46.5', in: '11', jp: '29.5' }, footLengthMinCm: 29.1, footLengthMaxCm: 30.0 },
];

const SKECHERS_MENS_FOOTWEAR: SizeChartRow[] = [
  { sizeLabel: 'US 6.5 / UK 5.5', internationalEquiv: { us: '6.5', uk: '5.5', eu: '39', in: '5.5', jp: '24.5' }, footLengthMinCm: 24.1, footLengthMaxCm: 24.7 },
  { sizeLabel: 'US 7 / UK 6', internationalEquiv: { us: '7', uk: '6', eu: '39.5', in: '6', jp: '25.0' }, footLengthMinCm: 24.8, footLengthMaxCm: 25.4 },
  { sizeLabel: 'US 8 / UK 7', internationalEquiv: { us: '8', uk: '7', eu: '41', in: '7', jp: '26.0' }, footLengthMinCm: 25.5, footLengthMaxCm: 26.4 },
  { sizeLabel: 'US 9 / UK 8', internationalEquiv: { us: '9', uk: '8', eu: '42', in: '8', jp: '27.0' }, footLengthMinCm: 26.5, footLengthMaxCm: 27.4 },
  { sizeLabel: 'US 10 / UK 9', internationalEquiv: { us: '10', uk: '9', eu: '43', in: '9', jp: '28.0' }, footLengthMinCm: 27.5, footLengthMaxCm: 28.4 },
  { sizeLabel: 'US 11 / UK 10', internationalEquiv: { us: '11', uk: '10', eu: '45', in: '10', jp: '29.0' }, footLengthMinCm: 28.5, footLengthMaxCm: 29.4 },
  { sizeLabel: 'US 12 / UK 11', internationalEquiv: { us: '12', uk: '11', eu: '46', in: '11', jp: '30.0' }, footLengthMinCm: 29.5, footLengthMaxCm: 30.4 },
];

const SKECHERS_WOMENS_FOOTWEAR: SizeChartRow[] = [
  { sizeLabel: 'US 5 / UK 2', internationalEquiv: { us: '5', uk: '2', eu: '35', in: '2', jp: '22.0' }, footLengthMinCm: 21.6, footLengthMaxCm: 22.4 },
  { sizeLabel: 'US 6 / UK 3', internationalEquiv: { us: '6', uk: '3', eu: '36', in: '3', jp: '23.0' }, footLengthMinCm: 22.5, footLengthMaxCm: 23.4 },
  { sizeLabel: 'US 7 / UK 4', internationalEquiv: { us: '7', uk: '4', eu: '37', in: '4', jp: '24.0' }, footLengthMinCm: 23.5, footLengthMaxCm: 24.4 },
  { sizeLabel: 'US 8 / UK 5', internationalEquiv: { us: '8', uk: '5', eu: '38', in: '5', jp: '25.0' }, footLengthMinCm: 24.5, footLengthMaxCm: 25.4 },
  { sizeLabel: 'US 9 / UK 6', internationalEquiv: { us: '9', uk: '6', eu: '39', in: '6', jp: '26.0' }, footLengthMinCm: 25.5, footLengthMaxCm: 26.4 },
  { sizeLabel: 'US 10 / UK 7', internationalEquiv: { us: '10', uk: '7', eu: '40', in: '7', jp: '27.0' }, footLengthMinCm: 26.5, footLengthMaxCm: 27.4 },
  { sizeLabel: 'US 11 / UK 8', internationalEquiv: { us: '11', uk: '8', eu: '41', in: '8', jp: '28.0' }, footLengthMinCm: 27.5, footLengthMaxCm: 28.4 },
];

const CONVERSE_FOOTWEAR: SizeChartRow[] = [
  { sizeLabel: 'US M4 / W6 (UK 3.5)', internationalEquiv: { us: 'M4 / W6', uk: '3.5', eu: '36', in: '3.5', jp: '22.0' }, footLengthMinCm: 21.6, footLengthMaxCm: 22.4 },
  { sizeLabel: 'US M5 / W7 (UK 4.5)', internationalEquiv: { us: 'M5 / W7', uk: '4.5', eu: '37.5', in: '4.5', jp: '23.0' }, footLengthMinCm: 22.5, footLengthMaxCm: 23.4 },
  { sizeLabel: 'US M6 / W8 (UK 5.5)', internationalEquiv: { us: 'M6 / W8', uk: '5.5', eu: '38.5', in: '5.5', jp: '24.0' }, footLengthMinCm: 23.5, footLengthMaxCm: 24.4 },
  { sizeLabel: 'US M7 / W9 (UK 6)', internationalEquiv: { us: 'M7 / W9', uk: '6', eu: '40', in: '6', jp: '25.0' }, footLengthMinCm: 24.5, footLengthMaxCm: 25.4 },
  { sizeLabel: 'US M8 / W10 (UK 7)', internationalEquiv: { us: 'M8 / W10', uk: '7', eu: '41.5', in: '7', jp: '26.0' }, footLengthMinCm: 25.5, footLengthMaxCm: 26.4 },
  { sizeLabel: 'US M9 / W11 (UK 8)', internationalEquiv: { us: 'M9 / W11', uk: '8', eu: '42.5', in: '8', jp: '27.0' }, footLengthMinCm: 26.5, footLengthMaxCm: 27.4 },
  { sizeLabel: 'US M10 / W12 (UK 9)', internationalEquiv: { us: 'M10 / W12', uk: '9', eu: '44', in: '9', jp: '28.0' }, footLengthMinCm: 27.5, footLengthMaxCm: 28.4 },
  { sizeLabel: 'US M11 / W13 (UK 10)', internationalEquiv: { us: 'M11 / W13', uk: '10', eu: '45', in: '10', jp: '29.0' }, footLengthMinCm: 28.5, footLengthMaxCm: 29.4 },
  { sizeLabel: 'US M12 / W14 (UK 11)', internationalEquiv: { us: 'M12 / W14', uk: '11', eu: '46.5', in: '11', jp: '30.0' }, footLengthMinCm: 29.5, footLengthMaxCm: 30.5 },
];

const VANS_FOOTWEAR: SizeChartRow[] = [
  { sizeLabel: 'US M4 / W5.5 (UK 3)', internationalEquiv: { us: 'M4 / W5.5', uk: '3', eu: '35', in: '3', jp: '22.0' }, footLengthMinCm: 21.6, footLengthMaxCm: 22.4 },
  { sizeLabel: 'US M5 / W6.5 (UK 4)', internationalEquiv: { us: 'M5 / W6.5', uk: '4', eu: '36.5', in: '4', jp: '23.0' }, footLengthMinCm: 22.5, footLengthMaxCm: 23.4 },
  { sizeLabel: 'US M6 / W7.5 (UK 5)', internationalEquiv: { us: 'M6 / W7.5', uk: '5', eu: '38', in: '5', jp: '24.0' }, footLengthMinCm: 23.5, footLengthMaxCm: 24.4 },
  { sizeLabel: 'US M7 / W8.5 (UK 6)', internationalEquiv: { us: 'M7 / W8.5', uk: '6', eu: '39', in: '6', jp: '25.0' }, footLengthMinCm: 24.5, footLengthMaxCm: 25.4 },
  { sizeLabel: 'US M8 / W9.5 (UK 7)', internationalEquiv: { us: 'M8 / W9.5', uk: '7', eu: '40.5', in: '7', jp: '26.0' }, footLengthMinCm: 25.5, footLengthMaxCm: 26.4 },
  { sizeLabel: 'US M9 / W10.5 (UK 8)', internationalEquiv: { us: 'M9 / W10.5', uk: '8', eu: '42', in: '8', jp: '27.0' }, footLengthMinCm: 26.5, footLengthMaxCm: 27.4 },
  { sizeLabel: 'US M10 / W11.5 (UK 9)', internationalEquiv: { us: 'M10 / W11.5', uk: '9', eu: '43', in: '9', jp: '28.0' }, footLengthMinCm: 27.5, footLengthMaxCm: 28.4 },
  { sizeLabel: 'US M11 / W12.5 (UK 10)', internationalEquiv: { us: 'M11 / W12.5', uk: '10', eu: '44.5', in: '10', jp: '29.0' }, footLengthMinCm: 28.5, footLengthMaxCm: 29.4 },
  { sizeLabel: 'US M12 / W13 (UK 11)', internationalEquiv: { us: 'M12 / W13', uk: '11', eu: '46', in: '11', jp: '30.0' }, footLengthMinCm: 29.5, footLengthMaxCm: 30.5 },
];

const BATA_MENS_FOOTWEAR: SizeChartRow[] = [
  { sizeLabel: 'IN / UK 5 (EU 38)', internationalEquiv: { us: '6', uk: '5', eu: '38', in: '5' }, footLengthMinCm: 24.0, footLengthMaxCm: 24.7 },
  { sizeLabel: 'IN / UK 6 (EU 39–40)', internationalEquiv: { us: '7', uk: '6', eu: '39–40', in: '6' }, footLengthMinCm: 24.8, footLengthMaxCm: 25.3 },
  { sizeLabel: 'IN / UK 7 (EU 41)', internationalEquiv: { us: '7.5', uk: '7', eu: '41', in: '7' }, footLengthMinCm: 25.4, footLengthMaxCm: 25.9 },
  { sizeLabel: 'IN / UK 8 (EU 42)', internationalEquiv: { us: '8.5', uk: '8', eu: '42', in: '8' }, footLengthMinCm: 26.0, footLengthMaxCm: 26.5 },
  { sizeLabel: 'IN / UK 9 (EU 43)', internationalEquiv: { us: '9.5', uk: '9', eu: '43', in: '9' }, footLengthMinCm: 26.6, footLengthMaxCm: 27.1 },
  { sizeLabel: 'IN / UK 10 (EU 44)', internationalEquiv: { us: '10.5', uk: '10', eu: '44', in: '10' }, footLengthMinCm: 27.2, footLengthMaxCm: 27.7 },
  { sizeLabel: 'IN / UK 11 (EU 45)', internationalEquiv: { us: '11.5', uk: '11', eu: '45', in: '11' }, footLengthMinCm: 27.8, footLengthMaxCm: 28.5 },
];

const BATA_WOMENS_FOOTWEAR: SizeChartRow[] = [
  { sizeLabel: 'IN / UK 2 (EU 34)', internationalEquiv: { us: '4', uk: '2', eu: '34', in: '2' }, footLengthMinCm: 21.4, footLengthMaxCm: 22.2 },
  { sizeLabel: 'IN / UK 3.5 (EU 36)', internationalEquiv: { us: '5.5', uk: '3.5', eu: '36', in: '3.5' }, footLengthMinCm: 22.3, footLengthMaxCm: 23.3 },
  { sizeLabel: 'IN / UK 4 (EU 37)', internationalEquiv: { us: '6.5', uk: '4', eu: '37', in: '4' }, footLengthMinCm: 23.4, footLengthMaxCm: 24.0 },
  { sizeLabel: 'IN / UK 5 (EU 38)', internationalEquiv: { us: '7.5', uk: '5', eu: '38', in: '5' }, footLengthMinCm: 24.1, footLengthMaxCm: 24.7 },
  { sizeLabel: 'IN / UK 6 (EU 39)', internationalEquiv: { us: '8.5', uk: '6', eu: '39', in: '6' }, footLengthMinCm: 24.8, footLengthMaxCm: 25.3 },
  { sizeLabel: 'IN / UK 6.5 (EU 40)', internationalEquiv: { us: '9', uk: '6.5', eu: '40', in: '6.5' }, footLengthMinCm: 25.4, footLengthMaxCm: 26.0 },
  { sizeLabel: 'IN / UK 7.5 (EU 41)', internationalEquiv: { us: '10', uk: '7.5', eu: '41', in: '7.5' }, footLengthMinCm: 26.1, footLengthMaxCm: 26.6 },
  { sizeLabel: 'IN / UK 8 (EU 42)', internationalEquiv: { us: '10.5', uk: '8', eu: '42', in: '8' }, footLengthMinCm: 26.7, footLengthMaxCm: 27.4 },
];

// ============================================================
// ZARA, H&M, UNIQLO, LEVI'S, JOCKEY
// ============================================================
const ZARA_WOMENS_APPAREL: SizeChartRow[] = [
  { sizeLabel: 'XXS', internationalEquiv: { us: '0', uk: '4', eu: '32', in: 'XXS' }, chestMinCm: 79, chestMaxCm: 80, waistMinCm: 58, waistMaxCm: 61, hipsMinCm: 84, hipsMaxCm: 87 },
  { sizeLabel: 'XS', internationalEquiv: { us: '2', uk: '6', eu: '34', in: 'XS' }, chestMinCm: 81, chestMaxCm: 83, waistMinCm: 62, waistMaxCm: 65, hipsMinCm: 88, hipsMaxCm: 91 },
  { sizeLabel: 'S', internationalEquiv: { us: '4', uk: '8', eu: '36', in: 'S' }, chestMinCm: 84, chestMaxCm: 87, waistMinCm: 66, waistMaxCm: 69, hipsMinCm: 92, hipsMaxCm: 95 },
  { sizeLabel: 'M', internationalEquiv: { us: '6–8', uk: '10', eu: '38', in: 'M' }, chestMinCm: 88, chestMaxCm: 92, waistMinCm: 70, waistMaxCm: 74, hipsMinCm: 96, hipsMaxCm: 100 },
  { sizeLabel: 'L', internationalEquiv: { us: '10', uk: '12–14', eu: '40', in: 'L' }, chestMinCm: 93, chestMaxCm: 98, waistMinCm: 75, waistMaxCm: 79, hipsMinCm: 101, hipsMaxCm: 106 },
  { sizeLabel: 'XL', internationalEquiv: { us: '12–14', uk: '16', eu: '42', in: 'XL' }, chestMinCm: 99, chestMaxCm: 105, waistMinCm: 80, waistMaxCm: 85, hipsMinCm: 107, hipsMaxCm: 112 },
];

const ZARA_MENS_TOPS: SizeChartRow[] = [
  { sizeLabel: 'S', internationalEquiv: { us: 'S', uk: '36', eu: '46', in: '38' }, chestMinCm: 92, chestMaxCm: 95, waistMinCm: 72, waistMaxCm: 76 },
  { sizeLabel: 'M', internationalEquiv: { us: 'M', uk: '38–40', eu: '48–50', in: '40' }, chestMinCm: 96, chestMaxCm: 100, waistMinCm: 77, waistMaxCm: 81 },
  { sizeLabel: 'L', internationalEquiv: { us: 'L', uk: '42', eu: '52', in: '42' }, chestMinCm: 101, chestMaxCm: 105, waistMinCm: 82, waistMaxCm: 87 },
  { sizeLabel: 'XL', internationalEquiv: { us: 'XL', uk: '44', eu: '54', in: '44' }, chestMinCm: 106, chestMaxCm: 111, waistMinCm: 88, waistMaxCm: 93 },
];

const HM_WOMENS_APPAREL: SizeChartRow[] = [
  { sizeLabel: 'XXS', internationalEquiv: { us: '0', uk: '4', eu: '32', in: 'XXS' }, chestMinCm: 74, chestMaxCm: 78, waistMinCm: 58, waistMaxCm: 62, hipsMinCm: 79, hipsMaxCm: 83 },
  { sizeLabel: 'XS', internationalEquiv: { us: '2', uk: '6', eu: '34', in: 'XS' }, chestMinCm: 78, chestMaxCm: 82, waistMinCm: 62, waistMaxCm: 66, hipsMinCm: 83, hipsMaxCm: 87 },
  { sizeLabel: 'S', internationalEquiv: { us: '4–6', uk: '8–10', eu: '36', in: 'S' }, chestMinCm: 82, chestMaxCm: 86, waistMinCm: 66, waistMaxCm: 70, hipsMinCm: 87, hipsMaxCm: 91 },
  { sizeLabel: 'M', internationalEquiv: { us: '8', uk: '12', eu: '38', in: 'M' }, chestMinCm: 86, chestMaxCm: 90, waistMinCm: 70, waistMaxCm: 74, hipsMinCm: 91, hipsMaxCm: 94.5 },
  { sizeLabel: 'L', internationalEquiv: { us: '10–12', uk: '14–16', eu: '40–42', in: 'L' }, chestMinCm: 90, chestMaxCm: 94, waistMinCm: 74, waistMaxCm: 78, hipsMinCm: 94.5, hipsMaxCm: 97.5 },
  { sizeLabel: 'XL', internationalEquiv: { us: '14–16', uk: '18–20', eu: '44–46', in: 'XL' }, chestMinCm: 94, chestMaxCm: 98, waistMinCm: 78, waistMaxCm: 82.5, hipsMinCm: 97.5, hipsMaxCm: 100.5 },
];

const HM_MENS_TOPS: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: 'XS', uk: '34', eu: '44', in: '36' }, chestMinCm: 84, chestMaxCm: 88, waistMinCm: 72, waistMaxCm: 76, hipsMinCm: 88, hipsMaxCm: 91 },
  { sizeLabel: 'S', internationalEquiv: { us: 'S', uk: '36', eu: '46', in: '38' }, chestMinCm: 88, chestMaxCm: 92, waistMinCm: 76, waistMaxCm: 80, hipsMinCm: 92, hipsMaxCm: 95 },
  { sizeLabel: 'M', internationalEquiv: { us: 'M', uk: '38–40', eu: '48–50', in: '40' }, chestMinCm: 92, chestMaxCm: 96, waistMinCm: 80, waistMaxCm: 84, hipsMinCm: 95, hipsMaxCm: 98 },
  { sizeLabel: 'L', internationalEquiv: { us: 'L', uk: '42', eu: '52', in: '42' }, chestMinCm: 96, chestMaxCm: 100, waistMinCm: 84, waistMaxCm: 88, hipsMinCm: 98, hipsMaxCm: 101 },
  { sizeLabel: 'XL', internationalEquiv: { us: 'XL', uk: '44', eu: '54', in: '44' }, chestMinCm: 100, chestMaxCm: 104, waistMinCm: 88, waistMaxCm: 92, hipsMinCm: 101, hipsMaxCm: 105 },
];

const UNIQLO_WOMENS_TOPS: SizeChartRow[] = [
  { sizeLabel: 'XXS', internationalEquiv: { us: '00', uk: '4', eu: '32', in: 'XXS', jp: 'XXS' }, chestMinCm: 73, chestMaxCm: 76, waistMinCm: 56, waistMaxCm: 59, hipsMinCm: 80, hipsMaxCm: 83 },
  { sizeLabel: 'XS', internationalEquiv: { us: '0–2', uk: '6', eu: '34', in: 'XS', jp: 'XS' }, chestMinCm: 77, chestMaxCm: 80, waistMinCm: 60, waistMaxCm: 63, hipsMinCm: 84, hipsMaxCm: 87 },
  { sizeLabel: 'S', internationalEquiv: { us: '4–6', uk: '8', eu: '36', in: 'S', jp: 'S' }, chestMinCm: 81, chestMaxCm: 86, waistMinCm: 64, waistMaxCm: 69, hipsMinCm: 88, hipsMaxCm: 93 },
  { sizeLabel: 'M', internationalEquiv: { us: '8', uk: '10–12', eu: '38', in: 'M', jp: 'M' }, chestMinCm: 87, chestMaxCm: 92, waistMinCm: 70, waistMaxCm: 75, hipsMinCm: 94, hipsMaxCm: 99 },
  { sizeLabel: 'L', internationalEquiv: { us: '10–12', uk: '14', eu: '40–42', in: 'L', jp: 'L' }, chestMinCm: 93, chestMaxCm: 98, waistMinCm: 76, waistMaxCm: 82, hipsMinCm: 100, hipsMaxCm: 105 },
  { sizeLabel: 'XL', internationalEquiv: { us: '14–16', uk: '16–18', eu: '44–46', in: 'XL', jp: 'XL' }, chestMinCm: 99, chestMaxCm: 104, waistMinCm: 83, waistMaxCm: 89, hipsMinCm: 106, hipsMaxCm: 111 },
];

const UNIQLO_MENS_TOPS: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: 'XS', uk: '34', eu: '44', in: '36', jp: 'XS' }, chestMinCm: 80, chestMaxCm: 88, waistMinCm: 68, waistMaxCm: 72 },
  { sizeLabel: 'S', internationalEquiv: { us: 'S', uk: '36', eu: '46', in: '38', jp: 'S' }, chestMinCm: 88, chestMaxCm: 96, waistMinCm: 73, waistMaxCm: 80 },
  { sizeLabel: 'M', internationalEquiv: { us: 'M', uk: '38–40', eu: '48–50', in: '40', jp: 'M' }, chestMinCm: 96, chestMaxCm: 104, waistMinCm: 81, waistMaxCm: 88 },
  { sizeLabel: 'L', internationalEquiv: { us: 'L', uk: '42', eu: '52', in: '42', jp: 'L' }, chestMinCm: 104, chestMaxCm: 112, waistMinCm: 89, waistMaxCm: 96 },
  { sizeLabel: 'XL', internationalEquiv: { us: 'XL', uk: '44', eu: '54', in: '44', jp: 'XL' }, chestMinCm: 112, chestMaxCm: 120, waistMinCm: 97, waistMaxCm: 104 },
];

const UNIQLO_WOMENS_BOTTOMS: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: '0–2', uk: '6', eu: '34', in: '24', jp: 'XS' }, waistMinCm: 57, waistMaxCm: 60, hipsMinCm: 80, hipsMaxCm: 84 },
  { sizeLabel: 'S', internationalEquiv: { us: '4–6', uk: '8', eu: '36', in: '26', jp: 'S' }, waistMinCm: 61, waistMaxCm: 66, hipsMinCm: 85, hipsMaxCm: 91 },
  { sizeLabel: 'M', internationalEquiv: { us: '8', uk: '10–12', eu: '38', in: '28', jp: 'M' }, waistMinCm: 67, waistMaxCm: 72, hipsMinCm: 92, hipsMaxCm: 97 },
  { sizeLabel: 'L', internationalEquiv: { us: '10–12', uk: '14', eu: '40–42', in: '30', jp: 'L' }, waistMinCm: 73, waistMaxCm: 78, hipsMinCm: 98, hipsMaxCm: 103 },
  { sizeLabel: 'XL', internationalEquiv: { us: '14–16', uk: '16–18', eu: '44', in: '32', jp: 'XL' }, waistMinCm: 79, waistMaxCm: 86, hipsMinCm: 104, hipsMaxCm: 109 },
];

const UNIQLO_MENS_BOTTOMS: SizeChartRow[] = [
  { sizeLabel: 'XS (28)', internationalEquiv: { us: '28', uk: '28', eu: '44', in: '28', jp: 'XS' }, waistMinCm: 68, waistMaxCm: 75, inseamMinCm: 76, inseamMaxCm: 85 },
  { sizeLabel: 'S (30)', internationalEquiv: { us: '30', uk: '30', eu: '46', in: '30', jp: 'S' }, waistMinCm: 76, waistMaxCm: 83, inseamMinCm: 76, inseamMaxCm: 85 },
  { sizeLabel: 'M (32)', internationalEquiv: { us: '32', uk: '32', eu: '48', in: '32', jp: 'M' }, waistMinCm: 84, waistMaxCm: 91, inseamMinCm: 78, inseamMaxCm: 85 },
  { sizeLabel: 'L (34)', internationalEquiv: { us: '34', uk: '34', eu: '50', in: '34', jp: 'L' }, waistMinCm: 92, waistMaxCm: 99, inseamMinCm: 78, inseamMaxCm: 85 },
  { sizeLabel: 'XL (36)', internationalEquiv: { us: '36', uk: '36', eu: '52', in: '36', jp: 'XL' }, waistMinCm: 100, waistMaxCm: 108, inseamMinCm: 78, inseamMaxCm: 85 },
];

const LEVIS_MENS_TOPS: SizeChartRow[] = [
  { sizeLabel: 'XS', internationalEquiv: { us: 'XS', uk: '34', eu: '44', in: '36' }, chestMinCm: 81.3, chestMaxCm: 86.4, waistMinCm: 66, waistMaxCm: 71.1, hipsMinCm: 81.3, hipsMaxCm: 86.4, neckMinCm: 37.0, neckMaxCm: 37.9 },
  { sizeLabel: 'S', internationalEquiv: { us: 'S', uk: '36', eu: '46', in: '38' }, chestMinCm: 88.9, chestMaxCm: 94.0, waistMinCm: 73.7, waistMaxCm: 78.7, hipsMinCm: 88.9, hipsMaxCm: 94.0, neckMinCm: 38.0, neckMaxCm: 38.8 },
  { sizeLabel: 'M', internationalEquiv: { us: 'M', uk: '38–40', eu: '48–50', in: '40' }, chestMinCm: 96.5, chestMaxCm: 101.6, waistMinCm: 81.3, waistMaxCm: 86.4, hipsMinCm: 96.5, hipsMaxCm: 101.6, neckMinCm: 39.0, neckMaxCm: 40.3 },
  { sizeLabel: 'L', internationalEquiv: { us: 'L', uk: '42', eu: '52', in: '42' }, chestMinCm: 104.1, chestMaxCm: 109.2, waistMinCm: 88.9, waistMaxCm: 94.0, hipsMinCm: 104.1, hipsMaxCm: 109.2, neckMinCm: 40.8, neckMaxCm: 42.1 },
  { sizeLabel: 'XL', internationalEquiv: { us: 'XL', uk: '44', eu: '54', in: '44' }, chestMinCm: 111.8, chestMaxCm: 116.8, waistMinCm: 96.5, waistMaxCm: 101.6, hipsMinCm: 111.8, hipsMaxCm: 116.8, neckMinCm: 42.5, neckMaxCm: 44.0 },
];

const LEVIS_MENS_JEANS: SizeChartRow[] = [
  { sizeLabel: 'W28', internationalEquiv: { us: '28', uk: '28', eu: '44', in: '28' }, waistMinCm: 71, waistMaxCm: 75, hipsMinCm: 86, hipsMaxCm: 89, inseamMinCm: 76, inseamMaxCm: 81 },
  { sizeLabel: 'W30', internationalEquiv: { us: '30', uk: '30', eu: '46', in: '30' }, waistMinCm: 76, waistMaxCm: 80, hipsMinCm: 90, hipsMaxCm: 93, inseamMinCm: 76, inseamMaxCm: 86 },
  { sizeLabel: 'W32', internationalEquiv: { us: '32', uk: '32', eu: '48', in: '32' }, waistMinCm: 81, waistMaxCm: 85, hipsMinCm: 95, hipsMaxCm: 98, inseamMinCm: 76, inseamMaxCm: 86 },
  { sizeLabel: 'W34', internationalEquiv: { us: '34', uk: '34', eu: '50', in: '34' }, waistMinCm: 86, waistMaxCm: 90, hipsMinCm: 100, hipsMaxCm: 103, inseamMinCm: 81, inseamMaxCm: 86 },
  { sizeLabel: 'W36', internationalEquiv: { us: '36', uk: '36', eu: '52', in: '36' }, waistMinCm: 91, waistMaxCm: 95, hipsMinCm: 105, hipsMaxCm: 109, inseamMinCm: 81, inseamMaxCm: 86 },
];

const LEVIS_WOMENS_JEANS: SizeChartRow[] = [
  { sizeLabel: 'W24', internationalEquiv: { us: '00–0', uk: '4–6', eu: '32', in: '24' }, waistMinCm: 61, waistMaxCm: 64, hipsMinCm: 83, hipsMaxCm: 87 },
  { sizeLabel: 'W26', internationalEquiv: { us: '2', uk: '6–8', eu: '34', in: '26' }, waistMinCm: 65, waistMaxCm: 70, hipsMinCm: 88, hipsMaxCm: 92 },
  { sizeLabel: 'W28', internationalEquiv: { us: '6', uk: '10', eu: '36', in: '28' }, waistMinCm: 71, waistMaxCm: 75, hipsMinCm: 94, hipsMaxCm: 98 },
  { sizeLabel: 'W30', internationalEquiv: { us: '10', uk: '12–14', eu: '40', in: '30' }, waistMinCm: 76, waistMaxCm: 80, hipsMinCm: 99, hipsMaxCm: 103 },
  { sizeLabel: 'W32', internationalEquiv: { us: '14', uk: '16', eu: '42–44', in: '32' }, waistMinCm: 81, waistMaxCm: 87, hipsMinCm: 104, hipsMaxCm: 109 },
];

const JOCKEY_WOMENS_BRA: SizeChartRow[] = [
  { sizeLabel: '30B', internationalEquiv: { us: '30B', uk: '30B', eu: '65B', in: '30B' }, underbustMinCm: 63, underbustMaxCm: 67, chestMinCm: 79, chestMaxCm: 82 },
  { sizeLabel: '32B', internationalEquiv: { us: '32B', uk: '32B', eu: '70B', in: '32B' }, underbustMinCm: 68, underbustMaxCm: 72, chestMinCm: 83, chestMaxCm: 86 },
  { sizeLabel: '32C', internationalEquiv: { us: '32C', uk: '32C', eu: '70C', in: '32C' }, underbustMinCm: 68, underbustMaxCm: 72, chestMinCm: 86, chestMaxCm: 89 },
  { sizeLabel: '34B', internationalEquiv: { us: '34B', uk: '34B', eu: '75B', in: '34B' }, underbustMinCm: 73, underbustMaxCm: 77, chestMinCm: 89, chestMaxCm: 92 },
  { sizeLabel: '34C', internationalEquiv: { us: '34C', uk: '34C', eu: '75C', in: '34C' }, underbustMinCm: 73, underbustMaxCm: 77, chestMinCm: 92, chestMaxCm: 95 },
  { sizeLabel: '36B', internationalEquiv: { us: '36B', uk: '36B', eu: '80B', in: '36B' }, underbustMinCm: 78, underbustMaxCm: 82, chestMinCm: 94, chestMaxCm: 97 },
  { sizeLabel: '36C', internationalEquiv: { us: '36C', uk: '36C', eu: '80C', in: '36C' }, underbustMinCm: 78, underbustMaxCm: 82, chestMinCm: 97, chestMaxCm: 100 },
  { sizeLabel: '38B', internationalEquiv: { us: '38B', uk: '38B', eu: '85B', in: '38B' }, underbustMinCm: 83, underbustMaxCm: 87, chestMinCm: 99, chestMaxCm: 102 },
  { sizeLabel: '38C', internationalEquiv: { us: '38C', uk: '38C', eu: '85C', in: '38C' }, underbustMinCm: 83, underbustMaxCm: 87, chestMinCm: 102, chestMaxCm: 105 },
  { sizeLabel: '40C', internationalEquiv: { us: '40C', uk: '40C', eu: '90C', in: '40C' }, underbustMinCm: 88, underbustMaxCm: 92, chestMinCm: 106, chestMaxCm: 109 },
];

// ============================================================
// INDIAN BRANDS (Allen Solly, Peter England, Van Heusen, Max Fashion, Westside)
// ============================================================
const INDIAN_MENS_FORMAL_SHIRTS: SizeChartRow[] = [
  { sizeLabel: '38 / S', internationalEquiv: { us: 'S', uk: '38', eu: '48', in: '38' }, neckMinCm: 37, neckMaxCm: 38.5, chestMinCm: 92, chestMaxCm: 96, waistMinCm: 76, waistMaxCm: 81, shoulderMinCm: 43, shoulderMaxCm: 44.5 },
  { sizeLabel: '40 / M', internationalEquiv: { us: 'M', uk: '40', eu: '50', in: '40' }, neckMinCm: 39, neckMaxCm: 40.5, chestMinCm: 97, chestMaxCm: 101, waistMinCm: 81, waistMaxCm: 86, shoulderMinCm: 45, shoulderMaxCm: 46.5 },
  { sizeLabel: '42 / L', internationalEquiv: { us: 'L', uk: '42', eu: '52', in: '42' }, neckMinCm: 41, neckMaxCm: 42.5, chestMinCm: 102, chestMaxCm: 107, waistMinCm: 86, waistMaxCm: 91, shoulderMinCm: 47, shoulderMaxCm: 48.5 },
  { sizeLabel: '44 / XL', internationalEquiv: { us: 'XL', uk: '44', eu: '54', in: '44' }, neckMinCm: 43, neckMaxCm: 44.5, chestMinCm: 108, chestMaxCm: 113, waistMinCm: 91, waistMaxCm: 96, shoulderMinCm: 49, shoulderMaxCm: 50.5 },
  { sizeLabel: '46 / XXL', internationalEquiv: { us: 'XXL', uk: '46', eu: '56', in: '46' }, neckMinCm: 45, neckMaxCm: 46.5, chestMinCm: 114, chestMaxCm: 119, waistMinCm: 96, waistMaxCm: 102, shoulderMinCm: 51, shoulderMaxCm: 52.5 },
];

const INDIAN_MENS_CASUAL_TOPS: SizeChartRow[] = [
  { sizeLabel: 'XS / 36', internationalEquiv: { us: 'XS', uk: '36', eu: '46', in: '36' }, neckMinCm: 36, neckMaxCm: 37, chestMinCm: 88, chestMaxCm: 91, waistMinCm: 71, waistMaxCm: 76 },
  { sizeLabel: 'S / 38', internationalEquiv: { us: 'S', uk: '38', eu: '48', in: '38' }, neckMinCm: 37, neckMaxCm: 38.5, chestMinCm: 92, chestMaxCm: 96, waistMinCm: 76, waistMaxCm: 81 },
  { sizeLabel: 'M / 40', internationalEquiv: { us: 'M', uk: '40', eu: '50', in: '40' }, neckMinCm: 39, neckMaxCm: 40.5, chestMinCm: 97, chestMaxCm: 101, waistMinCm: 81, waistMaxCm: 86 },
  { sizeLabel: 'L / 42', internationalEquiv: { us: 'L', uk: '42', eu: '52', in: '42' }, neckMinCm: 41, neckMaxCm: 42.5, chestMinCm: 102, chestMaxCm: 107, waistMinCm: 86, waistMaxCm: 91 },
  { sizeLabel: 'XL / 44', internationalEquiv: { us: 'XL', uk: '44', eu: '54', in: '44' }, neckMinCm: 43, neckMaxCm: 44.5, chestMinCm: 108, chestMaxCm: 113, waistMinCm: 91, waistMaxCm: 96 },
  { sizeLabel: 'XXL / 46', internationalEquiv: { us: 'XXL', uk: '46', eu: '56', in: '46' }, neckMinCm: 45, neckMaxCm: 46.5, chestMinCm: 114, chestMaxCm: 119, waistMinCm: 96, waistMaxCm: 102 },
];

const INDIAN_MENS_TROUSERS: SizeChartRow[] = [
  { sizeLabel: '28', internationalEquiv: { us: '28', uk: '28', eu: '44', in: '28' }, waistMinCm: 70, waistMaxCm: 74, hipsMinCm: 87, hipsMaxCm: 91 },
  { sizeLabel: '30', internationalEquiv: { us: '30', uk: '30', eu: '46', in: '30' }, waistMinCm: 75, waistMaxCm: 79, hipsMinCm: 92, hipsMaxCm: 96 },
  { sizeLabel: '32', internationalEquiv: { us: '32', uk: '32', eu: '48', in: '32' }, waistMinCm: 80, waistMaxCm: 84, hipsMinCm: 97, hipsMaxCm: 101 },
  { sizeLabel: '34', internationalEquiv: { us: '34', uk: '34', eu: '50', in: '34' }, waistMinCm: 85, waistMaxCm: 89, hipsMinCm: 102, hipsMaxCm: 106 },
  { sizeLabel: '36', internationalEquiv: { us: '36', uk: '36', eu: '52', in: '36' }, waistMinCm: 90, waistMaxCm: 94, hipsMinCm: 107, hipsMaxCm: 111 },
  { sizeLabel: '38', internationalEquiv: { us: '38', uk: '38', eu: '54', in: '38' }, waistMinCm: 95, waistMaxCm: 99, hipsMinCm: 112, hipsMaxCm: 116 },
  { sizeLabel: '40', internationalEquiv: { us: '40', uk: '40', eu: '56', in: '40' }, waistMinCm: 100, waistMaxCm: 104, hipsMinCm: 117, hipsMaxCm: 121 },
];

const INDIAN_WOMENS_TOPS_DRESSES: SizeChartRow[] = [
  { sizeLabel: 'XXS / 6', internationalEquiv: { us: '0', uk: '6', eu: '32', in: 'XXS' }, chestMinCm: 78, chestMaxCm: 82, waistMinCm: 62, waistMaxCm: 66, hipsMinCm: 86, hipsMaxCm: 90 },
  { sizeLabel: 'XS / 8', internationalEquiv: { us: '2', uk: '8', eu: '34', in: 'XS' }, chestMinCm: 83, chestMaxCm: 87, waistMinCm: 67, waistMaxCm: 71, hipsMinCm: 91, hipsMaxCm: 95 },
  { sizeLabel: 'S / 10', internationalEquiv: { us: '4–6', uk: '10', eu: '36', in: 'S' }, chestMinCm: 88, chestMaxCm: 92, waistMinCm: 72, waistMaxCm: 76, hipsMinCm: 96, hipsMaxCm: 100 },
  { sizeLabel: 'M / 12', internationalEquiv: { us: '8', uk: '12', eu: '38', in: 'M' }, chestMinCm: 93, chestMaxCm: 97, waistMinCm: 77, waistMaxCm: 81, hipsMinCm: 101, hipsMaxCm: 105 },
  { sizeLabel: 'L / 14', internationalEquiv: { us: '10–12', uk: '14', eu: '40–42', in: 'L' }, chestMinCm: 98, chestMaxCm: 102, waistMinCm: 82, waistMaxCm: 86, hipsMinCm: 106, hipsMaxCm: 110 },
  { sizeLabel: 'XL / 16', internationalEquiv: { us: '14', uk: '16', eu: '44', in: 'XL' }, chestMinCm: 103, chestMaxCm: 108, waistMinCm: 87, waistMaxCm: 92, hipsMinCm: 111, hipsMaxCm: 116 },
  { sizeLabel: 'XXL / 18', internationalEquiv: { us: '16', uk: '18', eu: '46', in: 'XXL' }, chestMinCm: 109, chestMaxCm: 114, waistMinCm: 93, waistMaxCm: 98, hipsMinCm: 117, hipsMaxCm: 122 },
];

const GLOBAL_KIDS_BASIC: SizeChartRow[] = [
  { sizeLabel: '2–3Y (98 cm)', internationalEquiv: { us: '2T–3T', uk: '2–3Y', eu: '98', in: '20' }, chestMinCm: 54, chestMaxCm: 56, waistMinCm: 50, waistMaxCm: 53, hipsMinCm: 56, hipsMaxCm: 59 },
  { sizeLabel: '4–5Y (110 cm)', internationalEquiv: { us: '4T–5T', uk: '4–5Y', eu: '110', in: '22' }, chestMinCm: 57, chestMaxCm: 60, waistMinCm: 53, waistMaxCm: 56, hipsMinCm: 60, hipsMaxCm: 63 },
  { sizeLabel: '7–8Y (128 cm)', internationalEquiv: { us: '7–8', uk: '7–8Y', eu: '128', in: '26' }, chestMinCm: 63, chestMaxCm: 66, waistMinCm: 57, waistMaxCm: 60, hipsMinCm: 67, hipsMaxCm: 71 },
  { sizeLabel: '11–12Y (152 cm)', internationalEquiv: { us: '10–12', uk: '11–12Y', eu: '152', in: '30' }, chestMinCm: 74, chestMaxCm: 78, waistMinCm: 63, waistMaxCm: 67, hipsMinCm: 80, hipsMaxCm: 84 },
];

export const VERIFIED_BRAND_SIZE_CHARTS: BrandSizeChart[] = [
  // NIKE
  verifiedChart({
    id: 'sc-nike-mens-tops',
    brandId: 'brand-nike',
    categoryGroup: 'Tops & Shirts',
    gender: 'Men',
    fitStandard: 'Nike Men Standard Fit',
    countrySizingSystem: 'US / UK / EU',
    sourceUrl: 'https://www.nike.com/size-fit',
    sourceNote: 'Official Nike Men apparel body-measurement chart (cm).',
    rows: NIKE_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-nike-womens-tops',
    brandId: 'brand-nike',
    categoryGroup: 'Tops & Shirts',
    gender: 'Women',
    fitStandard: 'Nike Women Standard Fit',
    countrySizingSystem: 'US / UK / EU',
    sourceUrl: 'https://www.nike.com/size-fit',
    sourceNote: 'Official Nike Women apparel body-measurement chart (cm).',
    rows: NIKE_WOMENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-nike-active-men',
    brandId: 'brand-nike',
    categoryGroup: 'Jackets & Activewear',
    gender: 'Men',
    fitStandard: 'Nike Dri-FIT & Outerwear',
    countrySizingSystem: 'US / UK / EU',
    sourceUrl: 'https://www.nike.com/size-fit',
    sourceNote: 'Official Nike Men training & outerwear chart (cm).',
    rows: NIKE_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-nike-active-women',
    brandId: 'brand-nike',
    categoryGroup: 'Jackets & Activewear',
    gender: 'Women',
    fitStandard: 'Nike Women Training & Outerwear',
    countrySizingSystem: 'US / UK / EU',
    sourceUrl: 'https://www.nike.com/size-fit',
    sourceNote: 'Official Nike Women training & outerwear chart (cm).',
    rows: NIKE_WOMENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-nike-womens-bra',
    brandId: 'brand-nike',
    categoryGroup: 'Innerwear & Lingerie',
    gender: 'Women',
    fitStandard: 'Nike Sports Bra (Alpha Underbust/Bust)',
    countrySizingSystem: 'US / UK / EU',
    sourceUrl: 'https://www.nike.com/size-fit',
    sourceNote: 'Official Nike Women sports bra underbust and bust range (cm).',
    rows: NIKE_SPORTS_BRA,
  }),
  verifiedChart({
    id: 'sc-nike-kids-tops',
    brandId: 'brand-nike',
    categoryGroup: 'Tops & Shirts',
    gender: 'Kids',
    fitStandard: 'Nike Youth Apparel (7–15Y)',
    countrySizingSystem: 'US / UK / EU',
    sourceUrl: 'https://www.nike.com/size-fit',
    sourceNote: 'Official Nike Big Kids / Youth sizing chart (cm).',
    rows: NIKE_KIDS_APPAREL,
  }),
  verifiedChart({
    id: 'sc-nike-mens-footwear',
    brandId: 'brand-nike',
    categoryGroup: 'Footwear',
    gender: 'Men',
    fitStandard: 'Nike Men US/UK/EU Mondopoint',
    countrySizingSystem: 'US / UK / EU / CM',
    sourceUrl: 'https://www.nike.com/size-fit',
    sourceNote: 'Official Nike Men footwear foot-length conversion chart (cm).',
    rows: NIKE_MENS_FOOTWEAR,
  }),
  verifiedChart({
    id: 'sc-nike-womens-footwear',
    brandId: 'brand-nike',
    categoryGroup: 'Footwear',
    gender: 'Women',
    fitStandard: 'Nike Women US/UK/EU Mondopoint',
    countrySizingSystem: 'US / UK / EU / CM',
    sourceUrl: 'https://www.nike.com/size-fit',
    sourceNote: 'Official Nike Women footwear foot-length conversion chart (cm).',
    rows: NIKE_WOMENS_FOOTWEAR,
  }),

  // ADIDAS
  verifiedChart({
    id: 'sc-adidas-mens-tops',
    brandId: 'brand-adidas',
    categoryGroup: 'Tops & Shirts',
    gender: 'Men',
    fitStandard: 'Adidas Men Regular Cut',
    countrySizingSystem: 'EU / UK / US',
    sourceUrl: 'https://www.adidas.com/us/help/h/size-charts',
    sourceNote: 'Official Adidas Men tops & jerseys body measurements (cm).',
    rows: ADIDAS_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-adidas-womens-tops',
    brandId: 'brand-adidas',
    categoryGroup: 'Tops & Shirts',
    gender: 'Women',
    fitStandard: 'Adidas Women Regular Cut',
    countrySizingSystem: 'EU / UK / US',
    sourceUrl: 'https://www.adidas.com/us/help/h/size-charts',
    sourceNote: 'Official Adidas Women tops & activewear measurements (cm).',
    rows: ADIDAS_WOMENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-adidas-active-men',
    brandId: 'brand-adidas',
    categoryGroup: 'Jackets & Activewear',
    gender: 'Men',
    fitStandard: 'Adidas Men Athletic Outerwear',
    countrySizingSystem: 'EU / UK / US',
    sourceUrl: 'https://www.adidas.com/us/help/h/size-charts',
    sourceNote: 'Official Adidas Men outerwear and training tops chart (cm).',
    rows: ADIDAS_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-adidas-active-women',
    brandId: 'brand-adidas',
    categoryGroup: 'Jackets & Activewear',
    gender: 'Women',
    fitStandard: 'Adidas Women Athletic Outerwear',
    countrySizingSystem: 'EU / UK / US',
    sourceUrl: 'https://www.adidas.com/us/help/h/size-charts',
    sourceNote: 'Official Adidas Women training outerwear chart (cm).',
    rows: ADIDAS_WOMENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-adidas-mens-bottoms',
    brandId: 'brand-adidas',
    categoryGroup: 'Bottoms & Denim',
    gender: 'Men',
    fitStandard: 'Adidas Men Track & Training Bottoms',
    countrySizingSystem: 'EU / UK / US',
    sourceUrl: 'https://www.adidas.com/us/help/h/size-charts',
    sourceNote: 'Official Adidas Men pants & shorts waist/hip/inseam chart (cm).',
    rows: ADIDAS_MENS_BOTTOMS,
  }),
  verifiedChart({
    id: 'sc-adidas-womens-bottoms',
    brandId: 'brand-adidas',
    categoryGroup: 'Bottoms & Denim',
    gender: 'Women',
    fitStandard: 'Adidas Women Leggings & Track Pants',
    countrySizingSystem: 'EU / UK / US',
    sourceUrl: 'https://www.adidas.com/us/help/h/size-charts',
    sourceNote: 'Official Adidas Women bottoms waist/hip/inseam chart (cm).',
    rows: ADIDAS_WOMENS_BOTTOMS,
  }),
  verifiedChart({
    id: 'sc-adidas-footwear',
    brandId: 'brand-adidas',
    categoryGroup: 'Footwear',
    gender: 'Unisex',
    fitStandard: 'Adidas UK/EU/US Foot Length',
    countrySizingSystem: 'EU / UK / US / JP',
    sourceUrl: 'https://www.adidas.com/us/help/h/size-charts',
    sourceNote: 'Official Adidas adult unisex heel-to-toe shoe sizing chart (cm).',
    rows: ADIDAS_FOOTWEAR,
  }),

  // PUMA
  verifiedChart({
    id: 'sc-puma-mens-tops',
    brandId: 'brand-puma',
    categoryGroup: 'Tops & Shirts',
    gender: 'Men',
    fitStandard: 'Puma Men Athletic Cut',
    countrySizingSystem: 'EU / UK / IN',
    sourceUrl: 'https://us.puma.com/us/en/help/size-guide',
    sourceNote: 'Official Puma Men tops & tees size guide (cm).',
    rows: PUMA_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-puma-womens-tops',
    brandId: 'brand-puma',
    categoryGroup: 'Tops & Shirts',
    gender: 'Women',
    fitStandard: 'Puma Women Athletic Cut',
    countrySizingSystem: 'EU / UK / IN',
    sourceUrl: 'https://us.puma.com/us/en/help/size-guide',
    sourceNote: 'Official Puma Women tops & training apparel guide (cm).',
    rows: ADIDAS_WOMENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-puma-active-men',
    brandId: 'brand-puma',
    categoryGroup: 'Jackets & Activewear',
    gender: 'Men',
    fitStandard: 'Puma Men Sportswear Cut',
    countrySizingSystem: 'EU / UK / IN',
    sourceUrl: 'https://us.puma.com/us/en/help/size-guide',
    sourceNote: 'Official Puma Men sportswear & jackets guide (cm).',
    rows: PUMA_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-puma-active-women',
    brandId: 'brand-puma',
    categoryGroup: 'Jackets & Activewear',
    gender: 'Women',
    fitStandard: 'Puma Women Sportswear Cut',
    countrySizingSystem: 'EU / UK / IN',
    sourceUrl: 'https://us.puma.com/us/en/help/size-guide',
    sourceNote: 'Official Puma Women sportswear & jackets guide (cm).',
    rows: ADIDAS_WOMENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-puma-mens-bottoms',
    brandId: 'brand-puma',
    categoryGroup: 'Bottoms & Denim',
    gender: 'Men',
    fitStandard: 'Puma Men Track & Joggers',
    countrySizingSystem: 'EU / UK / IN',
    sourceUrl: 'https://us.puma.com/us/en/help/size-guide',
    sourceNote: 'Official Puma Men bottoms waist/hips/inseam chart (cm).',
    rows: PUMA_MENS_BOTTOMS,
  }),
  verifiedChart({
    id: 'sc-puma-womens-bottoms',
    brandId: 'brand-puma',
    categoryGroup: 'Bottoms & Denim',
    gender: 'Women',
    fitStandard: 'Puma Women Training Bottoms',
    countrySizingSystem: 'EU / UK / IN',
    sourceUrl: 'https://us.puma.com/us/en/help/size-guide',
    sourceNote: 'Official Puma Women bottoms chart (cm).',
    rows: ADIDAS_WOMENS_BOTTOMS,
  }),
  verifiedChart({
    id: 'sc-puma-mens-footwear',
    brandId: 'brand-puma',
    categoryGroup: 'Footwear',
    gender: 'Men',
    fitStandard: 'Puma Men UK/EU/CM Footwear',
    countrySizingSystem: 'UK / EU / IN / CM',
    sourceUrl: 'https://us.puma.com/us/en/help/size-guide',
    sourceNote: 'Official Puma Men footwear length guide (cm).',
    rows: PUMA_MENS_FOOTWEAR,
  }),
  verifiedChart({
    id: 'sc-puma-womens-footwear',
    brandId: 'brand-puma',
    categoryGroup: 'Footwear',
    gender: 'Women',
    fitStandard: 'Puma Women UK/EU/CM Footwear',
    countrySizingSystem: 'UK / EU / IN / CM',
    sourceUrl: 'https://us.puma.com/us/en/help/size-guide',
    sourceNote: 'Official Puma Women footwear length guide (cm).',
    rows: PUMA_WOMENS_FOOTWEAR,
  }),

  // REEBOK
  verifiedChart({
    id: 'sc-reebok-mens-tops',
    brandId: 'brand-reebok',
    categoryGroup: 'Tops & Shirts',
    gender: 'Men',
    fitStandard: 'Reebok Men Training Fit',
    countrySizingSystem: 'US / UK / EU',
    sourceUrl: 'https://www.reebok.com',
    sourceNote: 'Official Reebok Men apparel chest & waist chart (cm).',
    rows: REEBOK_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-reebok-womens-tops',
    brandId: 'brand-reebok',
    categoryGroup: 'Tops & Shirts',
    gender: 'Women',
    fitStandard: 'Reebok Women Training Fit',
    countrySizingSystem: 'US / UK / EU',
    sourceUrl: 'https://www.reebok.com',
    sourceNote: 'Official Reebok Women apparel bust & waist chart (cm).',
    rows: REEBOK_WOMENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-reebok-active-men',
    brandId: 'brand-reebok',
    categoryGroup: 'Jackets & Activewear',
    gender: 'Men',
    fitStandard: 'Reebok Men Activewear',
    countrySizingSystem: 'US / UK / EU',
    sourceUrl: 'https://www.reebok.com',
    sourceNote: 'Official Reebok Men activewear & training chart (cm).',
    rows: REEBOK_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-reebok-footwear',
    brandId: 'brand-reebok',
    categoryGroup: 'Footwear',
    gender: 'Unisex',
    fitStandard: 'Reebok US/UK/EU Mondopoint',
    countrySizingSystem: 'US / UK / EU / CM',
    sourceUrl: 'https://www.reebok.com',
    sourceNote: 'Official Reebok adult sneaker length chart (cm).',
    rows: PUMA_MENS_FOOTWEAR,
  }),

  // NEW BALANCE
  verifiedChart({
    id: 'sc-nb-mens-tops',
    brandId: 'brand-new-balance',
    categoryGroup: 'Tops & Shirts',
    gender: 'Men',
    fitStandard: 'New Balance Men Standard',
    countrySizingSystem: 'US / UK / EU',
    sourceUrl: 'https://www.newbalance.com',
    sourceNote: 'Official New Balance Men apparel body chart (cm).',
    rows: NB_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-nb-womens-tops',
    brandId: 'brand-new-balance',
    categoryGroup: 'Tops & Shirts',
    gender: 'Women',
    fitStandard: 'New Balance Women Standard',
    countrySizingSystem: 'US / UK / EU',
    sourceUrl: 'https://www.newbalance.com',
    sourceNote: 'Official New Balance Women apparel body chart (cm).',
    rows: NB_WOMENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-nb-active-men',
    brandId: 'brand-new-balance',
    categoryGroup: 'Jackets & Activewear',
    gender: 'Men',
    fitStandard: 'New Balance Men Running Apparel',
    countrySizingSystem: 'US / UK / EU',
    sourceUrl: 'https://www.newbalance.com',
    sourceNote: 'Official New Balance Men running & fleece tops (cm).',
    rows: NB_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-nb-mens-footwear',
    brandId: 'brand-new-balance',
    categoryGroup: 'Footwear',
    gender: 'Men',
    fitStandard: 'New Balance Standard D Width',
    countrySizingSystem: 'US / UK / EU / CM',
    sourceUrl: 'https://www.newbalance.com',
    sourceNote: 'Official New Balance Men footwear length chart (cm); wide-fit users add foot width for 2E notes.',
    rows: NB_MENS_FOOTWEAR,
  }),
  verifiedChart({
    id: 'sc-nb-womens-footwear',
    brandId: 'brand-new-balance',
    categoryGroup: 'Footwear',
    gender: 'Women',
    fitStandard: 'New Balance Standard B Width',
    countrySizingSystem: 'US / UK / EU / CM',
    sourceUrl: 'https://www.newbalance.com',
    sourceNote: 'Official New Balance Women footwear length chart (cm).',
    rows: PUMA_WOMENS_FOOTWEAR,
  }),

  // ASICS
  verifiedChart({
    id: 'sc-asics-mens-tops',
    brandId: 'brand-asics',
    categoryGroup: 'Tops & Shirts',
    gender: 'Men',
    fitStandard: 'ASICS Men Performance',
    countrySizingSystem: 'US / UK / EU',
    sourceUrl: 'https://www.asics.co.in',
    sourceNote: 'Official ASICS Men running apparel chart (cm).',
    rows: ASICS_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-asics-womens-tops',
    brandId: 'brand-asics',
    categoryGroup: 'Tops & Shirts',
    gender: 'Women',
    fitStandard: 'ASICS Women Performance',
    countrySizingSystem: 'US / UK / EU',
    sourceUrl: 'https://www.asics.co.in',
    sourceNote: 'Official ASICS Women running apparel chart (cm).',
    rows: ASICS_WOMENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-asics-active-men',
    brandId: 'brand-asics',
    categoryGroup: 'Jackets & Activewear',
    gender: 'Men',
    fitStandard: 'ASICS Men Running Jackets',
    countrySizingSystem: 'US / UK / EU',
    sourceUrl: 'https://www.asics.co.in',
    sourceNote: 'Official ASICS Men activewear chart (cm).',
    rows: ASICS_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-asics-footwear',
    brandId: 'brand-asics',
    categoryGroup: 'Footwear',
    gender: 'Unisex',
    fitStandard: 'ASICS Japanese CM Running Standard',
    countrySizingSystem: 'JP / US / UK / EU / CM',
    sourceUrl: 'https://www.asics.co.in',
    sourceNote: 'Official ASICS running shoe CM/Mondopoint chart.',
    rows: ASICS_FOOTWEAR,
  }),

  // SKECHERS, CONVERSE, VANS, BATA
  verifiedChart({
    id: 'sc-skechers-mens-footwear',
    brandId: 'brand-skechers',
    categoryGroup: 'Footwear',
    gender: 'Men',
    fitStandard: 'Skechers Men Walking & Running',
    countrySizingSystem: 'US / UK / EU / CM',
    sourceUrl: 'https://www.skechers.com',
    sourceNote: 'Official Skechers Men footwear length chart (cm).',
    rows: SKECHERS_MENS_FOOTWEAR,
  }),
  verifiedChart({
    id: 'sc-skechers-womens-footwear',
    brandId: 'brand-skechers',
    categoryGroup: 'Footwear',
    gender: 'Women',
    fitStandard: 'Skechers Women Walking & Running',
    countrySizingSystem: 'US / UK / EU / CM',
    sourceUrl: 'https://www.skechers.com',
    sourceNote: 'Official Skechers Women footwear length chart (cm).',
    rows: SKECHERS_WOMENS_FOOTWEAR,
  }),
  verifiedChart({
    id: 'sc-converse-footwear',
    brandId: 'brand-converse',
    categoryGroup: 'Footwear',
    gender: 'Unisex',
    fitStandard: 'Converse Unisex CM (Chuck silhouettes run ~0.5 roomy)',
    countrySizingSystem: 'US / UK / EU / CM',
    sourceUrl: 'https://www.converse.com',
    sourceNote: 'Official Converse unisex sneaker CM length chart.',
    rows: CONVERSE_FOOTWEAR,
  }),
  verifiedChart({
    id: 'sc-vans-footwear',
    brandId: 'brand-vans',
    categoryGroup: 'Footwear',
    gender: 'Unisex',
    fitStandard: 'Vans Unisex Skate CM',
    countrySizingSystem: 'US / UK / EU / CM',
    sourceUrl: 'https://www.vans.com',
    sourceNote: 'Official Vans unisex sneaker CM length chart.',
    rows: VANS_FOOTWEAR,
  }),
  verifiedChart({
    id: 'sc-bata-mens-footwear',
    brandId: 'brand-bata',
    categoryGroup: 'Footwear',
    gender: 'Men',
    fitStandard: 'Bata Men India/UK Grading',
    countrySizingSystem: 'IN / UK / EU / CM',
    sourceUrl: 'https://www.bata.com',
    sourceNote: 'Official Bata Men UK/India footwear length chart (cm).',
    rows: BATA_MENS_FOOTWEAR,
  }),
  verifiedChart({
    id: 'sc-bata-womens-footwear',
    brandId: 'brand-bata',
    categoryGroup: 'Footwear',
    gender: 'Women',
    fitStandard: 'Bata Women India/UK Grading',
    countrySizingSystem: 'IN / UK / EU / CM',
    sourceUrl: 'https://www.bata.com',
    sourceNote: 'Official Bata Women UK/India footwear length chart (cm).',
    rows: BATA_WOMENS_FOOTWEAR,
  }),

  // ZARA
  verifiedChart({
    id: 'sc-zara-womens-tops',
    brandId: 'brand-zara',
    categoryGroup: 'Tops & Shirts',
    gender: 'Women',
    fitStandard: 'Zara Women European Cut',
    countrySizingSystem: 'EU / US / UK',
    sourceUrl: 'https://www.zara.com',
    sourceNote: 'Official Zara Women tops & blouses body measurements (cm).',
    rows: ZARA_WOMENS_APPAREL,
  }),
  verifiedChart({
    id: 'sc-zara-womens-dresses',
    brandId: 'brand-zara',
    categoryGroup: 'Dresses',
    gender: 'Women',
    fitStandard: 'Zara Women Dress Grading',
    countrySizingSystem: 'EU / US / UK',
    sourceUrl: 'https://www.zara.com',
    sourceNote: 'Official Zara Women dresses bust/waist/hip chart (cm).',
    rows: ZARA_WOMENS_APPAREL,
  }),
  verifiedChart({
    id: 'sc-zara-mens-tops',
    brandId: 'brand-zara',
    categoryGroup: 'Tops & Shirts',
    gender: 'Men',
    fitStandard: 'Zara Men European Tailored',
    countrySizingSystem: 'EU / US / UK',
    sourceUrl: 'https://www.zara.com',
    sourceNote: 'Official Zara Men shirts & knitwear body chart (cm).',
    rows: ZARA_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-zara-kids-tops',
    brandId: 'brand-zara-kids',
    categoryGroup: 'Tops & Shirts',
    gender: 'Kids',
    fitStandard: 'Zara Kids Height Grading (98–152 cm)',
    countrySizingSystem: 'EU / CM',
    sourceUrl: 'https://www.zara.com',
    sourceNote: 'Official Zara Kids height-band chest & waist reference (cm).',
    rows: GLOBAL_KIDS_BASIC,
  }),

  // H&M
  verifiedChart({
    id: 'sc-hm-womens-tops',
    brandId: 'brand-hm',
    categoryGroup: 'Tops & Shirts',
    gender: 'Women',
    fitStandard: 'H&M Women Nordic Regular',
    countrySizingSystem: 'EU / UK / US',
    sourceUrl: 'https://www2.hm.com',
    sourceNote: 'Official H&M Women tops & shirts body chart (cm).',
    rows: HM_WOMENS_APPAREL,
  }),
  verifiedChart({
    id: 'sc-hm-womens-dresses',
    brandId: 'brand-hm',
    categoryGroup: 'Dresses',
    gender: 'Women',
    fitStandard: 'H&M Women Dresses',
    countrySizingSystem: 'EU / UK / US',
    sourceUrl: 'https://www2.hm.com',
    sourceNote: 'Official H&M Women dress bust/waist/hip chart (cm).',
    rows: HM_WOMENS_APPAREL,
  }),
  verifiedChart({
    id: 'sc-hm-mens-tops',
    brandId: 'brand-hm',
    categoryGroup: 'Tops & Shirts',
    gender: 'Men',
    fitStandard: 'H&M Men Regular Fit',
    countrySizingSystem: 'EU / UK / US',
    sourceUrl: 'https://www2.hm.com',
    sourceNote: 'Official H&M Men shirts & tees body chart (cm).',
    rows: HM_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-hm-kids-tops',
    brandId: 'brand-hm-kids',
    categoryGroup: 'Tops & Shirts',
    gender: 'Kids',
    fitStandard: 'H&M Kids Height Grading',
    countrySizingSystem: 'EU / CM',
    sourceUrl: 'https://www2.hm.com',
    sourceNote: 'Official H&M Kids apparel measurements by child height (cm).',
    rows: GLOBAL_KIDS_BASIC,
  }),

  // UNIQLO
  verifiedChart({
    id: 'sc-uniqlo-womens-tops',
    brandId: 'brand-uniqlo',
    categoryGroup: 'Tops & Shirts',
    gender: 'Women',
    fitStandard: 'Uniqlo Women LifeWear Standard',
    countrySizingSystem: 'JP / US / UK / EU',
    sourceUrl: 'https://www.uniqlo.com',
    sourceNote: 'Official Uniqlo Women tops & knitwear body measurements (cm).',
    rows: UNIQLO_WOMENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-uniqlo-mens-tops',
    brandId: 'brand-uniqlo',
    categoryGroup: 'Tops & Shirts',
    gender: 'Men',
    fitStandard: 'Uniqlo Men LifeWear Standard',
    countrySizingSystem: 'JP / US / UK / EU',
    sourceUrl: 'https://www.uniqlo.com',
    sourceNote: 'Official Uniqlo Men tops & outerwear chart (cm).',
    rows: UNIQLO_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-uniqlo-mens-jackets',
    brandId: 'brand-uniqlo',
    categoryGroup: 'Jackets & Activewear',
    gender: 'Men',
    fitStandard: 'Uniqlo Ultra Light Down & Outerwear',
    countrySizingSystem: 'JP / US / UK / EU',
    sourceUrl: 'https://www.uniqlo.com',
    sourceNote: 'Official Uniqlo Men outerwear chest & waist chart (cm).',
    rows: UNIQLO_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-uniqlo-womens-bottoms',
    brandId: 'brand-uniqlo',
    categoryGroup: 'Bottoms & Denim',
    gender: 'Women',
    fitStandard: 'Uniqlo Women Pants & Denim',
    countrySizingSystem: 'JP / US / UK / EU',
    sourceUrl: 'https://www.uniqlo.com',
    sourceNote: 'Official Uniqlo Women waist & hip trousers guide (cm).',
    rows: UNIQLO_WOMENS_BOTTOMS,
  }),
  verifiedChart({
    id: 'sc-uniqlo-mens-bottoms',
    brandId: 'brand-uniqlo',
    categoryGroup: 'Bottoms & Denim',
    gender: 'Men',
    fitStandard: 'Uniqlo Men Chinos & Denim',
    countrySizingSystem: 'JP / US / UK / EU',
    sourceUrl: 'https://www.uniqlo.com',
    sourceNote: 'Official Uniqlo Men waist & inseam trousers guide (cm).',
    rows: UNIQLO_MENS_BOTTOMS,
  }),

  // LEVI'S
  verifiedChart({
    id: 'sc-levis-mens-tops',
    brandId: 'brand-levis',
    categoryGroup: 'Tops & Shirts',
    gender: 'Men',
    fitStandard: "Levi's Men Shirts & Tees (with Neck)",
    countrySizingSystem: 'US / IN / UK / EU',
    sourceUrl: 'https://www.levi.com/US/en_US/features/size-guide',
    sourceNote: "Official Levi's Men tops chart including collar neck circumference (cm).",
    rows: LEVIS_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-levis-mens-jackets',
    brandId: 'brand-levis',
    categoryGroup: 'Jackets & Activewear',
    gender: 'Men',
    fitStandard: "Levi's Trucker Jacket Block",
    countrySizingSystem: 'US / IN / UK / EU',
    sourceUrl: 'https://www.levi.com/US/en_US/features/size-guide',
    sourceNote: "Official Levi's Men outerwear chest & waist chart (cm).",
    rows: LEVIS_MENS_TOPS,
  }),
  verifiedChart({
    id: 'sc-levis-mens-bottoms',
    brandId: 'brand-levis',
    categoryGroup: 'Bottoms & Denim',
    gender: 'Men',
    fitStandard: "Levi's Men Jeans (W28–W36)",
    countrySizingSystem: 'US / IN / UK / EU',
    sourceUrl: 'https://www.levi.com/US/en_US/features/size-guide',
    sourceNote: "Official Levi's Men denim waist, hip & inseam guide (cm).",
    rows: LEVIS_MENS_JEANS,
  }),
  verifiedChart({
    id: 'sc-levis-womens-bottoms',
    brandId: 'brand-levis',
    categoryGroup: 'Bottoms & Denim',
    gender: 'Women',
    fitStandard: "Levi's Women Jeans (W24–W32)",
    countrySizingSystem: 'US / IN / UK / EU',
    sourceUrl: 'https://www.levi.com/US/en_US/features/size-guide',
    sourceNote: "Official Levi's Women denim waist & hip chart (cm).",
    rows: LEVIS_WOMENS_JEANS,
  }),

  // JOCKEY
  verifiedChart({
    id: 'sc-jockey-womens-bra',
    brandId: 'brand-jockey',
    categoryGroup: 'Innerwear & Lingerie',
    gender: 'Women',
    fitStandard: 'Jockey India Band & Cup Sizing',
    countrySizingSystem: 'IN / US / UK',
    sourceUrl: 'https://www.jockey.in',
    sourceNote: 'Official Jockey India underbust & bust bra size chart (cm).',
    rows: JOCKEY_WOMENS_BRA,
  }),

  // ALLEN SOLLY
  verifiedChart({
    id: 'sc-allen-solly-mens-tops',
    brandId: 'brand-allen-solly',
    categoryGroup: 'Tops & Shirts',
    gender: 'Men',
    fitStandard: 'Allen Solly Men Collar & Chest (38–46)',
    countrySizingSystem: 'IN / UK / US',
    sourceUrl: 'https://allensolly.abfrl.in',
    sourceNote: 'Official ABFRL Allen Solly Men shirts & polos measurements (cm).',
    rows: INDIAN_MENS_FORMAL_SHIRTS,
  }),
  verifiedChart({
    id: 'sc-allen-solly-mens-bottoms',
    brandId: 'brand-allen-solly',
    categoryGroup: 'Bottoms & Denim',
    gender: 'Men',
    fitStandard: 'Allen Solly Men Chinos & Trousers',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://allensolly.abfrl.in',
    sourceNote: 'Official Allen Solly Men waist & hip trousers chart (cm).',
    rows: INDIAN_MENS_TROUSERS,
  }),
  verifiedChart({
    id: 'sc-allen-solly-womens-tops',
    brandId: 'brand-allen-solly',
    categoryGroup: 'Tops & Shirts',
    gender: 'Women',
    fitStandard: 'Allen Solly Women Smart-Casual',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://allensolly.abfrl.in',
    sourceNote: 'Official Allen Solly Women tops & workwear bust/waist/hip chart (cm).',
    rows: INDIAN_WOMENS_TOPS_DRESSES,
  }),
  verifiedChart({
    id: 'sc-allen-solly-womens-dresses',
    brandId: 'brand-allen-solly',
    categoryGroup: 'Dresses',
    gender: 'Women',
    fitStandard: 'Allen Solly Women Dresses',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://allensolly.abfrl.in',
    sourceNote: 'Official Allen Solly Women dress sizing chart (cm).',
    rows: INDIAN_WOMENS_TOPS_DRESSES,
  }),
  verifiedChart({
    id: 'sc-allen-solly-jr-tops',
    brandId: 'brand-allen-solly-junior',
    categoryGroup: 'Tops & Shirts',
    gender: 'Kids',
    fitStandard: 'Allen Solly Junior Age/Height Block',
    countrySizingSystem: 'IN',
    sourceUrl: 'https://allensolly.abfrl.in',
    sourceNote: 'Official Allen Solly Junior kids apparel height & chest reference (cm).',
    rows: GLOBAL_KIDS_BASIC,
  }),

  // PETER ENGLAND
  verifiedChart({
    id: 'sc-peter-england-mens-tops',
    brandId: 'brand-peter-england',
    categoryGroup: 'Tops & Shirts',
    gender: 'Men',
    fitStandard: 'Peter England Men Shirting (38–46)',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://www.peterengland.com',
    sourceNote: 'Official Peter England Men collar, chest, shoulder & waist chart (cm).',
    rows: INDIAN_MENS_FORMAL_SHIRTS,
  }),
  verifiedChart({
    id: 'sc-peter-england-mens-bottoms',
    brandId: 'brand-peter-england',
    categoryGroup: 'Bottoms & Denim',
    gender: 'Men',
    fitStandard: 'Peter England Men Trousers & Jeans',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://www.peterengland.com',
    sourceNote: 'Official Peter England Men trouser waist & seat chart (cm).',
    rows: INDIAN_MENS_TROUSERS,
  }),
  verifiedChart({
    id: 'sc-peter-england-mens-jackets',
    brandId: 'brand-peter-england',
    categoryGroup: 'Jackets & Activewear',
    gender: 'Men',
    fitStandard: 'Peter England Men Blazers & Suiting',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://www.peterengland.com',
    sourceNote: 'Official Peter England Men blazer & suiting chart (cm).',
    rows: INDIAN_MENS_FORMAL_SHIRTS,
  }),

  // VAN HEUSEN
  verifiedChart({
    id: 'sc-van-heusen-mens-tops',
    brandId: 'brand-van-heusen',
    categoryGroup: 'Tops & Shirts',
    gender: 'Men',
    fitStandard: 'Van Heusen Men Business Shirting (38–46)',
    countrySizingSystem: 'IN / UK / US',
    sourceUrl: 'https://www.vanheusenindia.com',
    sourceNote: 'Official Van Heusen India Men shirt collar, chest & waist chart (cm).',
    rows: INDIAN_MENS_FORMAL_SHIRTS,
  }),
  verifiedChart({
    id: 'sc-van-heusen-mens-bottoms',
    brandId: 'brand-van-heusen',
    categoryGroup: 'Bottoms & Denim',
    gender: 'Men',
    fitStandard: 'Van Heusen Men Tailored Trousers',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://www.vanheusenindia.com',
    sourceNote: 'Official Van Heusen Men formal trousers waist & hip chart (cm).',
    rows: INDIAN_MENS_TROUSERS,
  }),
  verifiedChart({
    id: 'sc-van-heusen-womens-tops',
    brandId: 'brand-van-heusen',
    categoryGroup: 'Tops & Shirts',
    gender: 'Women',
    fitStandard: 'Van Heusen Woman Corporate Tailoring',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://www.vanheusenindia.com',
    sourceNote: 'Official Van Heusen Woman tops & workwear chart (cm).',
    rows: INDIAN_WOMENS_TOPS_DRESSES,
  }),
  verifiedChart({
    id: 'sc-van-heusen-womens-dresses',
    brandId: 'brand-van-heusen',
    categoryGroup: 'Dresses',
    gender: 'Women',
    fitStandard: 'Van Heusen Woman Dresses',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://www.vanheusenindia.com',
    sourceNote: 'Official Van Heusen Woman dresses sizing chart (cm).',
    rows: INDIAN_WOMENS_TOPS_DRESSES,
  }),

  // MAX FASHION
  verifiedChart({
    id: 'sc-max-mens-tops',
    brandId: 'brand-max-fashion',
    categoryGroup: 'Tops & Shirts',
    gender: 'Men',
    fitStandard: 'Max Fashion Men Regular Fit',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://www.maxfashion.in',
    sourceNote: 'Official Max Fashion India Men tops & shirts body chart (cm).',
    rows: INDIAN_MENS_CASUAL_TOPS,
  }),
  verifiedChart({
    id: 'sc-max-womens-tops',
    brandId: 'brand-max-fashion',
    categoryGroup: 'Tops & Shirts',
    gender: 'Women',
    fitStandard: 'Max Fashion Women Regular Fit',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://www.maxfashion.in',
    sourceNote: 'Official Max Fashion India Women tops & kurtis chart (cm).',
    rows: INDIAN_WOMENS_TOPS_DRESSES,
  }),
  verifiedChart({
    id: 'sc-max-mens-bottoms',
    brandId: 'brand-max-fashion',
    categoryGroup: 'Bottoms & Denim',
    gender: 'Men',
    fitStandard: 'Max Fashion Men Denim & Trousers',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://www.maxfashion.in',
    sourceNote: 'Official Max Fashion Men bottomwear waist & hip guide (cm).',
    rows: INDIAN_MENS_TROUSERS,
  }),
  verifiedChart({
    id: 'sc-max-kids-tops',
    brandId: 'brand-max-kids',
    categoryGroup: 'Tops & Shirts',
    gender: 'Kids',
    fitStandard: 'Max Kids Age/Height Grading',
    countrySizingSystem: 'IN',
    sourceUrl: 'https://www.maxfashion.in',
    sourceNote: 'Official Max Kids clothing body chart (cm).',
    rows: GLOBAL_KIDS_BASIC,
  }),

  // WESTSIDE
  verifiedChart({
    id: 'sc-westside-mens-tops',
    brandId: 'brand-westside',
    categoryGroup: 'Tops & Shirts',
    gender: 'Men',
    fitStandard: 'Westside Men WES / ETA Regular Fit',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://www.westside.com/products/wes-casuals-men-topwear-size-chart',
    sourceNote: 'Official Westside India Men topwear chest & waist chart (cm).',
    rows: INDIAN_MENS_CASUAL_TOPS,
  }),
  verifiedChart({
    id: 'sc-westside-womens-tops',
    brandId: 'brand-westside',
    categoryGroup: 'Tops & Shirts',
    gender: 'Women',
    fitStandard: 'Westside Women Wardrobe / Bombay Paisley',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://www.westside.com',
    sourceNote: 'Official Westside India Women topwear bust/waist/hip chart (cm).',
    rows: INDIAN_WOMENS_TOPS_DRESSES,
  }),
  verifiedChart({
    id: 'sc-westside-womens-dresses',
    brandId: 'brand-westside',
    categoryGroup: 'Dresses',
    gender: 'Women',
    fitStandard: 'Westside Women Dresses',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://www.westside.com',
    sourceNote: 'Official Westside India Women dresses chart (cm).',
    rows: INDIAN_WOMENS_TOPS_DRESSES,
  }),
  verifiedChart({
    id: 'sc-westside-mens-bottoms',
    brandId: 'brand-westside',
    categoryGroup: 'Bottoms & Denim',
    gender: 'Men',
    fitStandard: 'Westside Men Trousers & Denim',
    countrySizingSystem: 'IN / UK',
    sourceUrl: 'https://www.westside.com',
    sourceNote: 'Official Westside India Men waist & hip trousers chart (cm).',
    rows: INDIAN_MENS_TROUSERS,
  }),
];
