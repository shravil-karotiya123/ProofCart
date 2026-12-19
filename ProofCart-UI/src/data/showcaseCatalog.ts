import { SAMPLE_PRODUCTS } from '@/data/sampleReports';
import { resolveAssetUrl } from '@/lib/assets';
import type { ProductCategory, ProductReportRecord } from '@/types/report';

export interface ShowcaseProduct {
  id: string;
  sampleId: string;
  shortTitle: string;
  fullTitle: string;
  brand: string;
  image: string;
  imageAlt: string;
  price: string;
  storeTag: 'amazon' | 'flipkart' | 'myntra' | 'nykaa';
  storeLabel: string;
  auditLine: string;
  auditTone: 'supported' | 'warning' | 'contradicted';
  trustScore: number;
  categoryGroup: 'audio' | 'phones_tv' | 'apparel' | 'skincare' | 'watches';
  reportCategory: ProductCategory;
  variant: string;
  highlightNote: string;
  productUrl?: string;
}

export const SHOWCASE_PRODUCTS: ShowcaseProduct[] = [
  // 1. Audio & Earbuds (Lavender container — 3 unique images)
  {
    id: 'pink-tws-earbuds',
    sampleId: 'pink-tws-earbuds',
    shortTitle: 'Transparent LED TWS Earbuds (Pink)',
    fullTitle: 'AuraPod Transparent Case LED Display TWS Earbuds (Blush Pink, 95% Digital Readout)',
    brand: 'AuraPod',
    image: resolveAssetUrl('images/products/pink-tws-earbuds.jpg'),
    imageAlt: 'Pink transparent wireless earbuds with 95 percent LED charging case display',
    price: '₹899',
    storeTag: 'flipkart',
    storeLabel: 'Flipkart',
    auditLine: 'Battery claim conflict (32h vs 48h)',
    auditTone: 'warning',
    trustScore: 54,
    categoryGroup: 'audio',
    reportCategory: 'electronics',
    variant: 'Blush Pink Transparent Case',
    highlightNote: 'LED case shows percentage, but BIS R-number was not disclosed on the listing.',
    productUrl: 'https://www.amazon.in/Wireless-Earbuds-Display-Charging-Indicator/dp/B0GDMWHG33',
  },
  {
    id: 'noise-over-ear-headphones',
    sampleId: 'noise-over-ear-headphones',
    shortTitle: 'Noise Wireless Over-Ear Headphones',
    fullTitle: 'Noise Two / Three Wireless Over-Ear Bluetooth Headphones (Matte Black)',
    brand: 'Noise',
    image: resolveAssetUrl('images/products/noise-over-ear-headphones.jpg'),
    imageAlt: 'Noise matte black over-ear wireless headphones',
    price: '₹1,799',
    storeTag: 'amazon',
    storeLabel: 'Amazon',
    auditLine: '7/8 checklist verified · BIS disclosed',
    auditTone: 'supported',
    trustScore: 88,
    categoryGroup: 'audio',
    reportCategory: 'electronics',
    variant: 'Matte Black Over-Ear',
    highlightNote: 'Playtime matches official spec sheet with dual-pairing and 1-year warranty verified.',
  },
  {
    id: 'gaming-headset-red',
    sampleId: 'gaming-headset-red',
    shortTitle: 'Crimson Pro Gaming Headset',
    fullTitle: 'Crimson Pro Over-Ear Gaming Headset with Detachable Boom Mic (Black & Red)',
    brand: 'Crimson Audio',
    image: resolveAssetUrl('images/products/gaming-headset-red.jpg'),
    imageAlt: 'Black and red gaming headset with detachable boom microphone',
    price: '₹2,199',
    storeTag: 'amazon',
    storeLabel: 'Amazon',
    auditLine: '7.1 surround claim vague',
    auditTone: 'warning',
    trustScore: 67,
    categoryGroup: 'audio',
    reportCategory: 'electronics',
    variant: 'Red / Black Boom Mic Edition',
    highlightNote: 'Software-simulated surround sound marketed as hardware 7.1 without driver specs.',
  },

  // 2. Smartphones & Displays (Sky Blue container — 2 unique images)
  {
    id: 'navy-pro-smartphone',
    sampleId: 'navy-pro-smartphone',
    shortTitle: 'Deep Navy Pro Smartphone',
    fullTitle: 'Apex Pro 17 Flagship Triple-Camera Smartphone (Deep Titanium Navy, 256 GB)',
    brand: 'Apex',
    image: resolveAssetUrl('images/products/navy-pro-smartphone.jpg'),
    imageAlt: 'Deep navy flagship smartphone with triple rear cameras',
    price: '₹84,999',
    storeTag: 'amazon',
    storeLabel: 'Amazon',
    auditLine: 'SAR & IP68 rating verified',
    auditTone: 'supported',
    trustScore: 93,
    categoryGroup: 'phones_tv',
    reportCategory: 'electronics',
    variant: 'Deep Navy · 256 GB',
    highlightNote: 'Official datasheet confirms IP68 dust/water rating and regional warranty terms.',
    productUrl: 'https://www.flipkart.com/apple-iphone-17-pro-max-deep-blue-256-gb/p/itmf29b1195d8621',
  },
  {
    id: 'lg-qned-ai-tv',
    sampleId: 'lg-qned-ai-tv',
    shortTitle: 'LG QNED AI 2026 Mini LED TV',
    fullTitle: 'LG QNED AI 2026 55-inch 4K Mini LED Smart TV (182.65 kWh/yr BEE Label)',
    brand: 'LG',
    image: resolveAssetUrl('images/products/lg-qned-ai-tv.webp'),
    imageAlt: 'LG QNED AI 2026 Mini LED TV with BEE star energy rating sticker',
    price: '₹62,990',
    storeTag: 'flipkart',
    storeLabel: 'Flipkart',
    auditLine: 'BEE 182.65 kWh label confirmed',
    auditTone: 'supported',
    trustScore: 95,
    categoryGroup: 'phones_tv',
    reportCategory: 'electronics',
    variant: '55-inch 4K QNED Mini LED',
    highlightNote: 'Visible BEE energy consumption figure matches annual kWh spec disclosure.',
    productUrl: 'https://www.croma.com/lg-evo-ai-165-cm-65-inch-3-star-qned-mini-led-4k-ultra-hd-smart-webos-tv-with-intelligent-voice-recognition-2026-model-/p/322610',
  },

  // 3. Footwear & Apparel (Soft Rose container — 3 unique images)
  {
    id: 'flow-running-sneaker',
    sampleId: 'flow-running-sneaker',
    shortTitle: 'Flow+ Running Sneaker (Black)',
    fullTitle: 'RedTape Flow+ Breathable Mesh Cushion Running Shoes (Jet Black / White)',
    brand: 'Flow+',
    image: resolveAssetUrl('images/products/flow-running-sneaker.jpg'),
    imageAlt: 'Black and white mesh running sneaker with thick cushioned sole',
    price: '₹1,499',
    storeTag: 'flipkart',
    storeLabel: 'Flipkart',
    auditLine: 'Sole material omitted on 1 listing',
    auditTone: 'warning',
    trustScore: 71,
    categoryGroup: 'apparel',
    reportCategory: 'electronics',
    variant: 'Black / White Mesh',
    highlightNote: 'Marketplace seller lists generic "memory foam" without density or return-window parity.',
    productUrl: 'https://redtape.com/products/red-tape-athleisure-sports-shoes-for-men-in-black-whiteathleisure-sports-shoes-rso5016',
  },
  {
    id: 'wide-leg-denim-jeans',
    sampleId: 'wide-leg-denim-jeans',
    shortTitle: 'Wide-Leg High-Waist Denim Jeans',
    fullTitle: 'High-Waisted Wide-Leg Vintage Wash Blue Denim Jeans (Relaxed Fit)',
    brand: 'UrbanWeave',
    image: resolveAssetUrl('images/products/wide-leg-denim-jeans.jpg'),
    imageAlt: 'Blue high-waisted wide-leg denim jeans',
    price: '₹1,250',
    storeTag: 'myntra',
    storeLabel: 'Myntra',
    auditLine: 'Cotton % differs across listings',
    auditTone: 'contradicted',
    trustScore: 49,
    categoryGroup: 'apparel',
    reportCategory: 'electronics',
    variant: 'Mid-Blue Vintage Wash',
    highlightNote: 'Front bullet states "100% Cotton" while wash-care label notes 22% polyester blend.',
  },
  {
    id: 'original-graphic-tshirt',
    sampleId: 'original-graphic-tshirt',
    shortTitle: 'THE ORIGINAL Oversized Tee',
    fullTitle: 'THE ORIGINAL Oversized Drop-Shoulder Graphic Cotton T-Shirt (Cream)',
    brand: 'Veirdo / Studio',
    image: resolveAssetUrl('images/products/original-graphic-tshirt.jpg'),
    imageAlt: 'Cream oversized graphic t-shirt with retro illustration',
    price: '₹599',
    storeTag: 'myntra',
    storeLabel: 'Myntra',
    auditLine: 'GSM fabric weight not found',
    auditTone: 'warning',
    trustScore: 63,
    categoryGroup: 'apparel',
    reportCategory: 'electronics',
    variant: 'Cream Graphic · Relaxed',
    highlightNote: 'Claims "Heavyweight Cotton" without disclosing GSM weight or pre-shrunk test proof.',
  },

  // 4. Skincare & Cosmetics (Mint Green container — 1 spotlight image)
  {
    id: 'dermaco-salicinamide-wash',
    sampleId: 'dermaco-salicinamide-wash',
    shortTitle: 'The Derma Co 2% Sali-Cinamide Wash',
    fullTitle: 'The Derma Co 2% Sali-Cinamide Anti-Acne Face Wash (80 ml × 3 Value Pack)',
    brand: 'The Derma Co',
    image: resolveAssetUrl('images/products/dermaco-salicinamide-wash.webp'),
    imageAlt: 'Pack of three The Derma Co 2 percent Sali-Cinamide Anti-Acne Face Wash tubes',
    price: '₹699',
    storeTag: 'nykaa',
    storeLabel: 'Nykaa',
    auditLine: 'Actives listed · check PAO / expiry',
    auditTone: 'supported',
    trustScore: 84,
    categoryGroup: 'skincare',
    reportCategory: 'cosmetics',
    variant: '80 ml × 3 Tubes (Salicylic + Niacinamide)',
    highlightNote: 'Active percentages (2% Salicylic Acid + 2% Niacinamide) match pack copy; check batch expiry before use.',
    productUrl: 'https://www.purplle.com/product/sali-cinamide-anti-acne-face-wash-with-2-percentage-salicylic-acid-and-2-percentage-niacinamide-100-ml-41',
  },

  // 5. Watches & Wearables (Soft Yellow container — 1 spotlight image)
  {
    id: 'kenneth-cole-watch',
    sampleId: 'kenneth-cole-watch',
    shortTitle: 'Kenneth Cole Reaction WR 30M Watch',
    fullTitle: 'Kenneth Cole Reaction Black Analog-Digital Chronograph Watch (WR 30M)',
    brand: 'Kenneth Cole',
    image: resolveAssetUrl('images/products/kenneth-cole-watch.webp'),
    imageAlt: 'Black Kenneth Cole Reaction analog-digital wristwatch marked WR 30M',
    price: '₹4,295',
    storeTag: 'myntra',
    storeLabel: 'Myntra',
    auditLine: 'WR 30M = splashes only (not swim)',
    auditTone: 'warning',
    trustScore: 76,
    categoryGroup: 'watches',
    reportCategory: 'electronics',
    variant: 'Matte Black Strap · WR 30M',
    highlightNote: 'Seller copy calls WR 30M "waterproof"; standard ISO rating covers splashes and rain only.',
    productUrl: 'https://www.myntra.com/watches/reactionkennethcole/reaction-kenneth-cole-men-black-patterned-dial--black-bracelet-style-straps-analogue-and-digital-watch/17794176/buy',
  },
];

export const CATEGORY_GROUPS = [
  {
    key: 'audio' as const,
    title: 'Audio & Earbuds',
    subtitle: 'ANC vs ENC checks & battery conflicts',
    bgClass: 'bg-[#EEEDFE]/90 border-[#DCD9FE]',
    accentText: 'text-[#4A47D5]',
  },
  {
    key: 'phones_tv' as const,
    title: 'Phones & Displays',
    subtitle: 'Energy labels, warranty & IP ratings',
    bgClass: 'bg-[#EBF5FF]/90 border-[#CFE5FC]',
    accentText: 'text-[#1D5FAD]',
  },
  {
    key: 'apparel' as const,
    title: 'Footwear & Apparel',
    subtitle: 'Fabric blends, GSM & sole disclosures',
    bgClass: 'bg-[#FFF0F3]/90 border-[#F9D5DD]',
    accentText: 'text-[#A52246]',
  },
  {
    key: 'skincare' as const,
    title: 'Skincare & Beauty',
    subtitle: 'Active percentages, INCI & CDSCO checks',
    bgClass: 'bg-[#EAFBF1]/90 border-[#C3EBD4]',
    accentText: 'text-[#157A4B]',
  },
  {
    key: 'watches' as const,
    title: 'Watches & Wearables',
    subtitle: 'WR rating truth & warranty coverage',
    bgClass: 'bg-[#FFF9E6]/90 border-[#F5E3A8]',
    accentText: 'text-[#805000]',
  },
];

const FORMULA =
  'clamp(0, 100, round(0.35*completeness + 0.30*claim_support + 0.20*source_agreement + 0.15*freshness - safety_penalty))';

/**
 * Generates a rich, clearly labeled SAMPLE ProofCart report for any of the 10 uploaded showcase products
 * so clicking any product card opens a complete source-linked ProofCart audit report.
 */
export function buildShowcaseReport(productId: string): ProductReportRecord | null {
  if (SAMPLE_PRODUCTS[productId]) {
    return SAMPLE_PRODUCTS[productId];
  }

  const item = SHOWCASE_PRODUCTS.find((p) => p.id === productId);
  if (!item) return null;

  const isContradicted = item.auditTone === 'contradicted';
  const isWarning = item.auditTone === 'warning';
  const isSkincare = item.reportCategory === 'cosmetics';
  const score = item.trustScore;
  const present = score >= 85 ? 8 : score >= 68 ? 7 : 6;
  const total = 8;

  const numericPrice = Number(item.price.replace(/[^\d]/g, '')) || 0;
  const altPrice = Math.round(numericPrice * 1.14);

  const sourceAUrl = `https://www.${item.storeTag === 'nykaa' ? 'nykaa.com' : item.storeTag === 'myntra' ? 'myntra.com' : item.storeTag === 'flipkart' ? 'flipkart.com' : 'amazon.in'}/product/${item.id}`;
  const sourceBUrl = `https://official-spec.example/${item.brand.toLowerCase().replace(/\s+/g, '-')}/${item.id}`;
  const sourceCUrl = `https://reviews.example/check/${item.id}`;

  return {
    product_index: 0,
    sample_id: item.id,
    is_sample: true,
    product_url: item.productUrl,
    canonical_name: item.fullTitle,
    category: item.reportCategory,
    successful_source_count: 3,
    source_health: {
      serpapi_marketplace: { status: 'ok', count: 2, error: null },
      serpapi_manufacturer_reg: { status: 'ok', count: 1, error: null },
      serpapi_reviews: { status: 'ok', count: 1, error: null },
      open_beauty_facts: isSkincare
        ? { status: 'ok', count: 1, error: null }
        : { status: 'not_applicable', count: 0, error: null },
      open_food_facts: { status: 'not_applicable', count: 0, error: null },
    },
    sources_catalog: [
      {
        id: 'S1',
        source_key: 'serpapi_marketplace',
        source_type: 'marketplace',
        publisher: `${item.storeLabel} (Sample snapshot)`,
        title: `${item.shortTitle} Marketplace Listing`,
        url: sourceAUrl,
        retrieved_at: '2026-12-19T10:00:00.000Z',
        published_date: '2026-11-12',
        status: 'ok',
        excerpt: `Price ${item.price}. Variant: ${item.variant}. ${item.highlightNote}`,
      },
      {
        id: 'S2',
        source_key: 'serpapi_manufacturer_reg',
        source_type: 'manufacturer',
        publisher: `${item.brand.toLowerCase().replace(/\s+/g, '')}.example (Sample)`,
        title: `${item.brand} Official Specification Sheet`,
        url: sourceBUrl,
        retrieved_at: '2026-12-19T10:00:00.000Z',
        published_date: '2026-10-28',
        status: 'ok',
        excerpt: `Published details for ${item.fullTitle}. Cross-checked against marketplace summary.`,
      },
      {
        id: 'S3',
        source_key: 'serpapi_reviews',
        source_type: 'review_site',
        publisher: 'consumer-check.example (Sample)',
        title: `Independent Listing Check — ${item.shortTitle}`,
        url: sourceCUrl,
        retrieved_at: '2026-12-19T10:00:00.000Z',
        published_date: '2026-10-05',
        status: 'ok',
        excerpt: item.highlightNote,
      },
    ],
    fact_sheet: {
      brand: item.brand,
      model: item.shortTitle,
      variant: item.variant,
      category: item.reportCategory,
      seller: `${item.storeLabel} Authorized Seller`,
      price_observations: [
        {
          amount: numericPrice,
          currency: 'INR',
          raw: item.price,
          normalized_amount: numericPrice,
          normalized_currency: 'INR',
          source_url: sourceAUrl,
          source_type: 'marketplace',
        },
        {
          amount: altPrice,
          currency: 'INR',
          raw: `₹${altPrice.toLocaleString('en-IN')}`,
          normalized_amount: altPrice,
          normalized_currency: 'INR',
          source_url: sourceBUrl,
          source_type: 'manufacturer',
        },
      ],
      manufacturer_info: {
        name: `${item.brand} Consumer Goods`,
        address_or_country: 'India',
        source_url: sourceBUrl,
      },
      warranty: {
        value: isSkincare ? '' : '1 year brand warranty',
        months: isSkincare ? undefined : 12,
        source_url: isSkincare ? '' : sourceBUrl,
      },
      expiry_or_shelf_life: {
        value: isSkincare ? '24 months from mfg (check crimp batch)' : '',
        source_url: isSkincare ? sourceBUrl : '',
      },
      listing_last_updated: '2026-11-12',
      date_scraped: '2026-12-19T10:00:00.000Z',
      specs: isSkincare
        ? [
            { name: 'Active Salicylic Acid', value: '2', unit: '%', normalized_value: 2, normalized_unit: '%', source_url: sourceBUrl, source_type: 'manufacturer' },
            { name: 'Active Niacinamide', value: '2', unit: '%', normalized_value: 2, normalized_unit: '%', source_url: sourceBUrl, source_type: 'manufacturer' },
            { name: 'Pack volume', value: '240', unit: 'ml (3 × 80 ml)', normalized_value: 240, normalized_unit: 'ml', canonical_key: 'volume_ml', source_url: sourceAUrl, source_type: 'marketplace' },
          ]
        : item.id === 'lg-qned-ai-tv'
          ? [
              { name: 'Display panel', value: 'QNED Mini LED', unit: '4K', source_url: sourceBUrl, source_type: 'manufacturer' },
              { name: 'Annual energy consumption', value: '182.65', unit: 'kWh/year', source_url: sourceAUrl, source_type: 'marketplace' },
              { name: 'Screen diagonal', value: '139.06', unit: 'cm (55")', source_url: sourceBUrl, source_type: 'manufacturer' },
            ]
          : item.id === 'kenneth-cole-watch'
            ? [
                { name: 'Water resistance rating', value: '30', unit: 'meters (WR 30M)', source_url: sourceBUrl, source_type: 'manufacturer' },
                { name: 'Display type', value: 'Analog-Digital', unit: '', source_url: sourceAUrl, source_type: 'marketplace' },
              ]
            : [
                { name: 'Category specification', value: item.variant, unit: '', source_url: sourceAUrl, source_type: 'marketplace' },
                { name: 'Safety mark / code', value: score >= 85 ? 'Disclosed on pack sheet' : '', unit: '', source_url: score >= 85 ? sourceBUrl : '', source_type: score >= 85 ? 'manufacturer' : 'missing' },
              ],
      ingredients: isSkincare
        ? [
            { name: 'Aqua', source_url: sourceBUrl },
            { name: 'Salicylic Acid (2%)', source_url: sourceBUrl },
            { name: 'Niacinamide (2%)', source_url: sourceBUrl },
            { name: 'Glycerin', source_url: sourceBUrl },
            { name: 'Cocamidopropyl Betaine', source_url: sourceBUrl },
          ]
        : [],
      allergens: isSkincare
        ? [{ name: 'Perform a patch test before first use; avoid eye area', source_url: sourceBUrl }]
        : [],
      nutrition_facts: [],
      certifications:
        score >= 80
          ? [
              {
                name: isSkincare ? 'CDSCO Mfg License' : item.id === 'lg-qned-ai-tv' ? 'BEE Energy Label' : 'BIS CRS Mark',
                code_or_number: isSkincare ? 'Sample verified' : item.id === 'lg-qned-ai-tv' ? '182.65 kWh/yr' : 'Listed on brand sheet',
                source_url: sourceBUrl,
                source_type: 'regulatory',
              },
            ]
          : [],
      claims: [
        {
          claim_text: item.auditLine,
          claim_type: isSkincare ? 'ingredient' : 'performance',
          source_url: sourceAUrl,
          source_type: 'marketplace',
        },
        {
          claim_text: 'Best value everyday quality',
          claim_type: 'other',
          source_url: sourceAUrl,
          source_type: 'marketplace',
        },
      ],
      jargon_terms: isSkincare
        ? ['Salicylic Acid', 'Niacinamide', 'PAO']
        : item.id === 'kenneth-cole-watch'
          ? ['WR 30M']
          : item.id === 'lg-qned-ai-tv'
            ? ['QNED Mini LED', 'BEE Star Label']
            : ['BIS CRS'],
    },
    verified_claims: [
      {
        claim_text: item.auditLine,
        claim_type: isSkincare ? 'ingredient' : 'performance',
        claim_source_url: sourceAUrl,
        verdict: isContradicted ? 'Contradicted' : isWarning ? 'Unsupported' : 'Supported',
        severity: isContradicted ? 'high' : isWarning ? 'medium' : 'low',
        could_not_verify: isWarning,
        reasoning: item.highlightNote,
        evidence_quotes: [
          {
            source_url: sourceCUrl,
            source_type: 'review_site',
            quote: item.highlightNote,
          },
        ],
        missing_evidence: isWarning ? ['Independent lab or physical pack-label verification'] : [],
      },
      {
        claim_text: 'Best value everyday quality',
        claim_type: 'other',
        claim_source_url: sourceAUrl,
        verdict: 'Vague',
        severity: 'low',
        could_not_verify: false,
        reasoning: 'Subjective marketing phrase without a measurable specification or benchmark.',
        evidence_quotes: [],
        missing_evidence: [],
      },
    ],
    claim_counts: {
      total: 2,
      supported: item.auditTone === 'supported' ? 1 : 0,
      vague: 1,
      unsupported: isWarning ? 1 : 0,
      contradicted: isContradicted ? 1 : 0,
    },
    red_flags: {
      total_flags: isContradicted ? 2 : isWarning ? 1 : 0,
      by_severity: {
        critical: 0,
        high: isContradicted ? 1 : 0,
        medium: isWarning ? 1 : 0,
        low: 0,
      },
      safety_flag_count: score < 60 ? 1 : 0,
      could_not_verify_count: isWarning ? 1 : 0,
      uncertainty_notes: [
        'This sample showcase report illustrates the ProofCart audit structure using your uploaded product image. Connect your live n8n webhook for real-time retrieval.',
      ],
      flags: isContradicted
        ? [
            {
              flag_type: 'semantic_conflict',
              severity: 'high',
              is_safety_flag: false,
              field: 'material',
              title: item.auditLine,
              message: item.highlightNote,
              could_not_verify: false,
              source_evidence: [
                { source_url: sourceAUrl, value: 'Listing headline copy', date: '2026-11-12', label: item.storeLabel },
                { source_url: sourceBUrl, value: 'Care label / spec sheet', date: '2026-10-28', label: item.brand },
              ],
            },
          ]
        : isWarning
          ? [
              {
                flag_type: 'claim_unsupported',
                severity: 'medium',
                is_safety_flag: score < 60,
                field: 'specifications',
                title: item.auditLine,
                message: item.highlightNote,
                could_not_verify: true,
                source_evidence: [{ source_url: sourceCUrl, value: item.highlightNote, date: '2026-10-05' }],
              },
            ]
          : [],
    },
    trust_score: {
      overall_score: score,
      checklist_version: `${item.reportCategory}-v1.0`,
      formula: FORMULA,
      breakdown: {
        completeness_score: { value: Math.round((present / total) * 100), weight: 0.35, present, total },
        claim_support_score: { value: item.auditTone === 'supported' ? 80 : isWarning ? 35 : 20, weight: 0.3, status: 'verified' },
        source_agreement_score: { value: isContradicted ? 65 : isWarning ? 85 : 100, weight: 0.2, status: 'cross_checked', numeric_conflicts: 0, semantic_conflicts: isContradicted ? 1 : 0 },
        freshness_score: { value: 100, weight: 0.15, status: 'fresh', days_since_update: 37 },
        safety_penalty: { value: score < 60 ? 10 : 0, critical_safety_flags: 0, missing_certifications: score < 60 ? 1 : 0, max_cap: 30 },
      },
    },
    plain_language: {
      language: 'en',
      what_this_means_for_you: item.highlightNote,
      top_takeaways: [
        `Observed listing price is ${item.price} on ${item.storeLabel} (price excluded from evidence score).`,
        isContradicted
          ? 'A direct mismatch exists between seller bullet text and care/spec documentation — inspect the label before keeping.'
          : isWarning
            ? 'At least one key specification could not be independently verified online.'
            : 'Key category disclosures match across the sample marketplace and brand sheet.',
      ],
      safety_highlights: [
        score >= 80
          ? 'No watchlist hits or missing safety disclosures flagged in this sample audit.'
          : 'Confirm printed packaging marks/certifications on delivery — missing online disclosures are labeled Could not verify.',
      ],
      jargon_explanations: isSkincare
        ? [
            {
              term: 'Salicylic Acid (BHA)',
              simple_explanation: 'Oil-soluble exfoliating acid that helps unclog pores for acne-prone skin.',
              why_it_matters: 'Use gentle sunscreen daily and avoid stacking with strong retinoids if skin feels irritated.',
            },
            {
              term: 'Niacinamide (Vitamin B3)',
              simple_explanation: 'Soothing skin-barrier ingredient that helps balance oil and redness.',
              why_it_matters: 'Check the percentage matches the pack front when comparing cleansers.',
            },
          ]
        : item.id === 'kenneth-cole-watch'
          ? [
              {
                term: 'WR 30M',
                simple_explanation: '3 ATM / 30-meter static pressure rating — resists rain and handwashing splashes.',
                why_it_matters: 'Despite the word "30M", it is NOT suitable for swimming or diving.',
              },
            ]
          : item.id === 'lg-qned-ai-tv'
            ? [
                {
                  term: 'BEE Energy Label',
                  simple_explanation: 'Bureau of Energy Efficiency star sticker showing annual electricity use in kWh/year.',
                  why_it_matters: 'Comparing kWh/year lets you estimate real electricity cost objectively.',
                },
              ]
            : [
                {
                  term: 'BIS CRS',
                  simple_explanation: 'Bureau of Indian Standards Compulsory Registration mark for electronics sold in India.',
                  why_it_matters: 'Check the printed R-number on the box or earcup/case for electrical safety compliance.',
                },
              ],
    },
  };
}
