import type {
  CheckProductResponse,
  ComparisonPayload,
  DisambiguationOption,
  ProductCategory,
  ProductReportRecord,
  SupportedLanguage,
} from '@/types/report';

const FORMULA =
  'clamp(0, 100, round(0.35*completeness + 0.30*claim_support + 0.20*source_agreement + 0.15*freshness - safety_penalty))';

const METHODOLOGY = {
  uncertainty_policy:
    'Unverified fields and unsupported claims are explicitly labeled "Could not verify" rather than inferred.',
  safety_priority:
    'Health, safety, banned-ingredient watchlist matches, and missing regulatory certifications are sorted first and penalized up to 30 points.',
  scoring_formula: FORMULA,
};

/**
 * Clearly labeled SAMPLE demonstration reports matching the n8n POST /check-product JSON contract.
 * Source URLs point to illustrative reference paths for offline demo inspection; live verification
 * requires connecting the n8n webhook in Connection settings.
 */
export const SAMPLE_PRODUCTS: Record<string, ProductReportRecord> = {
  'boat-airdopes-141': {
    product_index: 0,
    sample_id: 'boat-airdopes-141',
    is_sample: true,
    canonical_name: 'boAt Airdopes 141 TWS Earbuds (Bold Black)',
    category: 'electronics',
    barcode: '8906080054121',
    successful_source_count: 4,
    source_health: {
      serpapi_marketplace: { status: 'ok', count: 3, error: null },
      serpapi_manufacturer_reg: { status: 'ok', count: 1, error: null },
      serpapi_reviews: { status: 'ok', count: 2, error: null },
      firecrawl_canonical_page: { status: 'failed', count: 0, error: 'HTTP 403 timeout (simulated partial coverage)' },
      open_food_facts: { status: 'not_applicable', count: 0, error: null },
      open_beauty_facts: { status: 'not_applicable', count: 0, error: null },
    },
    sources_catalog: [
      {
        id: 'S1',
        source_key: 'serpapi_marketplace',
        source_type: 'marketplace',
        publisher: 'amazon.in (Sample snapshot)',
        title: 'boAt Airdopes 141 Bluetooth Truly Wireless Earbuds Listing',
        url: 'https://www.amazon.in/dp/B094H74N8R',
        retrieved_at: '2026-12-19T09:15:00.000Z',
        published_date: '2026-10-08',
        status: 'ok',
        excerpt: '42H total playback, ENx environmental noise cancellation, IPX4 water resistance, 8mm drivers, BEAST low-latency mode.',
      },
      {
        id: 'S2',
        source_key: 'serpapi_manufacturer_reg',
        source_type: 'manufacturer',
        publisher: 'boat-lifestyle.com (Sample snapshot)',
        title: 'Airdopes 141 Official Product Sheet',
        url: 'https://www.boat-lifestyle.com/products/airdopes-141',
        retrieved_at: '2026-12-19T09:15:00.000Z',
        published_date: '2026-09-21',
        status: 'ok',
        excerpt: 'Up to 42 hours total playback at 60% volume; earbuds alone up to 6 hours. 1-year domestic warranty. BIS R-number omitted on web card.',
      },
      {
        id: 'S3',
        source_key: 'serpapi_marketplace',
        source_type: 'marketplace',
        publisher: 'flipkart.com (Sample snapshot)',
        title: 'boAt Airdopes 141 — Alternate Seller Listing',
        url: 'https://www.flipkart.com/boat-airdopes-141-bluetooth-headset',
        retrieved_at: '2026-12-19T09:15:00.000Z',
        published_date: '2025-11-12',
        status: 'ok',
        excerpt: 'Listed with 30 hours playback and "Active Noise Cancellation (ANC)" in third-party bullet copy.',
      },
      {
        id: 'S4',
        source_key: 'serpapi_reviews',
        source_type: 'review_site',
        publisher: 'rtings-style-lab.example (Sample)',
        title: 'Independent Runtime & Call-Mic Check',
        url: 'https://www.gadgets360.com/audio/boat-airdopes-141-review',
        retrieved_at: '2026-12-19T09:15:00.000Z',
        published_date: '2026-08-14',
        status: 'ok',
        excerpt: 'No Active Noise Cancellation hardware present; uses ENx dual-mic processing for voice calls only. Splash resistance rated IPX4.',
      },
      {
        id: 'S5',
        source_key: 'firecrawl_canonical_page',
        source_type: 'manufacturer_or_canonical',
        publisher: 'boat-lifestyle.com (Full page)',
        title: 'Full Canonical Spec Sheet Scrape',
        url: 'https://www.boat-lifestyle.com/products/airdopes-141#specs',
        retrieved_at: '2026-12-19T09:15:00.000Z',
        status: 'unavailable',
        excerpt: 'Could not retrieve full rendered PDF/table during sample run.',
      },
    ],
    fact_sheet: {
      brand: 'boAt',
      model: 'Airdopes 141',
      variant: 'Bold Black (Standard)',
      category: 'electronics',
      seller: 'Appario Retail / Third-party seller',
      price_observations: [
        {
          amount: 1099,
          currency: 'INR',
          raw: '₹1,099',
          normalized_amount: 1099,
          normalized_currency: 'INR',
          source_url: 'https://www.amazon.in/dp/B094H74N8R',
          source_type: 'marketplace',
        },
        {
          amount: 1499,
          currency: 'INR',
          raw: '₹1,499',
          normalized_amount: 1499,
          normalized_currency: 'INR',
          source_url: 'https://www.flipkart.com/boat-airdopes-141-bluetooth-headset',
          source_type: 'marketplace',
        },
      ],
      manufacturer_info: {
        name: 'Imagine Marketing Limited',
        address_or_country: 'Mumbai, Maharashtra, India',
        source_url: 'https://www.boat-lifestyle.com/products/airdopes-141',
      },
      warranty: {
        value: '1 year domestic warranty',
        months: 12,
        source_url: 'https://www.boat-lifestyle.com/products/airdopes-141',
      },
      expiry_or_shelf_life: {
        value: '',
        source_url: '',
      },
      listing_last_updated: '2026-10-08',
      date_scraped: '2026-12-19T09:15:00.000Z',
      specs: [
        {
          name: 'Total playback time (Amazon)',
          value: '42',
          unit: 'hours',
          normalized_value: 42,
          normalized_unit: 'hours',
          canonical_key: 'battery_hours',
          raw_text: 'Up to 42H total playback including charging case',
          source_url: 'https://www.amazon.in/dp/B094H74N8R',
          source_type: 'marketplace',
        },
        {
          name: 'Total playback time (Flipkart seller)',
          value: '30',
          unit: 'hours',
          normalized_value: 30,
          normalized_unit: 'hours',
          canonical_key: 'battery_hours',
          raw_text: '30 hrs backup on single charge cycle',
          source_url: 'https://www.flipkart.com/boat-airdopes-141-bluetooth-headset',
          source_type: 'marketplace',
        },
        {
          name: 'Single-bud playback',
          value: '6',
          unit: 'hours',
          normalized_value: 6,
          normalized_unit: 'hours',
          raw_text: 'Up to 6 hours per earbud at 60% volume',
          source_url: 'https://www.boat-lifestyle.com/products/airdopes-141',
          source_type: 'manufacturer',
        },
        {
          name: 'Driver size',
          value: '8',
          unit: 'mm',
          normalized_value: 8,
          normalized_unit: 'mm',
          canonical_key: 'driver_mm',
          raw_text: '8mm dynamic drivers',
          source_url: 'https://www.amazon.in/dp/B094H74N8R',
          source_type: 'marketplace',
        },
        {
          name: 'Ingress protection',
          value: 'IPX4',
          unit: '',
          raw_text: 'IPX4 sweat and splash resistant',
          source_url: 'https://www.gadgets360.com/audio/boat-airdopes-141-review',
          source_type: 'review_site',
        },
        {
          name: 'Charging case capacity (mAh)',
          value: '',
          unit: 'mAh',
          raw_text: '',
          source_url: '',
          source_type: 'missing',
        },
      ],
      ingredients: [],
      allergens: [],
      nutrition_facts: [],
      certifications: [],
      claims: [
        {
          claim_text: 'IPX4 sweat and splash resistance',
          claim_type: 'performance',
          source_url: 'https://www.amazon.in/dp/B094H74N8R',
          source_type: 'marketplace',
        },
        {
          claim_text: 'Active Noise Cancellation (ANC) blocks ambient sound',
          claim_type: 'performance',
          source_url: 'https://www.flipkart.com/boat-airdopes-141-bluetooth-headset',
          source_type: 'marketplace',
        },
        {
          claim_text: 'Studio-grade signature sound',
          claim_type: 'other',
          source_url: 'https://www.amazon.in/dp/B094H74N8R',
          source_type: 'marketplace',
        },
        {
          claim_text: 'BEAST mode ultra-low latency (80 ms)',
          claim_type: 'performance',
          source_url: 'https://www.boat-lifestyle.com/products/airdopes-141',
          source_type: 'manufacturer',
        },
      ],
      jargon_terms: ['ENx / ENC', 'ANC', 'IPX4', 'BIS CRS'],
    },
    verified_claims: [
      {
        claim_text: 'Active Noise Cancellation (ANC) blocks ambient sound',
        claim_type: 'performance',
        claim_source_url: 'https://www.flipkart.com/boat-airdopes-141-bluetooth-headset',
        verdict: 'Contradicted',
        severity: 'high',
        could_not_verify: false,
        reasoning:
          'Third-party seller copy claims ANC, but official specs and independent testing confirm ENx call-mic noise reduction only — there is no outward-facing ANC hardware to quiet background sound in your ears.',
        evidence_quotes: [
          {
            source_url: 'https://www.flipkart.com/boat-airdopes-141-bluetooth-headset',
            source_type: 'marketplace',
            quote: 'Bullet copy states: "Active Noise Cancellation (ANC)"',
          },
          {
            source_url: 'https://www.gadgets360.com/audio/boat-airdopes-141-review',
            source_type: 'review_site',
            quote: 'No ANC hardware present; uses ENx dual-mic processing for voice calls only.',
          },
        ],
        missing_evidence: [],
      },
      {
        claim_text: 'IPX4 sweat and splash resistance',
        claim_type: 'performance',
        claim_source_url: 'https://www.amazon.in/dp/B094H74N8R',
        verdict: 'Supported',
        severity: 'low',
        could_not_verify: false,
        reasoning:
          'Amazon listing, brand product sheet, and review coverage consistently report IPX4 splash resistance (light sweat/rain splashes, not submersion).',
        evidence_quotes: [
          {
            source_url: 'https://www.gadgets360.com/audio/boat-airdopes-141-review',
            source_type: 'review_site',
            quote: 'Splash resistance rated IPX4.',
          },
        ],
        missing_evidence: [],
      },
      {
        claim_text: 'BEAST mode ultra-low latency (80 ms)',
        claim_type: 'performance',
        claim_source_url: 'https://www.boat-lifestyle.com/products/airdopes-141',
        verdict: 'Unsupported',
        severity: 'medium',
        could_not_verify: true,
        reasoning:
          'Could not verify the exact 80 ms figure independently in the retrieved review snippets. No standardized Bluetooth codec latency report was included.',
        evidence_quotes: [],
        missing_evidence: ['Independent audio-visual latency measurement report'],
      },
      {
        claim_text: 'Studio-grade signature sound',
        claim_type: 'other',
        claim_source_url: 'https://www.amazon.in/dp/B094H74N8R',
        verdict: 'Vague',
        severity: 'low',
        could_not_verify: false,
        reasoning:
          'Marketing phrase without a testable standard, frequency response target, or certification criteria.',
        evidence_quotes: [
          {
            source_url: 'https://www.amazon.in/dp/B094H74N8R',
            source_type: 'marketplace',
            quote: 'boAt Signature Sound with studio-grade clarity.',
          },
        ],
        missing_evidence: [],
      },
    ],
    claim_counts: { total: 4, supported: 1, vague: 1, unsupported: 1, contradicted: 1 },
    red_flags: {
      total_flags: 6,
      by_severity: { critical: 1, high: 2, medium: 1, low: 2 },
      safety_flag_count: 1,
      could_not_verify_count: 2,
      uncertainty_notes: [
        'Full canonical manufacturer page scrape failed during collection; battery mAh capacity and BIS R-number may appear on the printed box label.',
      ],
      flags: [
        {
          flag_type: 'safety_missing_info',
          severity: 'critical',
          is_safety_flag: true,
          field: 'certifications',
          title: 'BIS registration number not found online',
          message:
            'Missing required electronics field: Safety certifications (BIS/ISI/CE). Could not verify the BIS CRS registration number from online listings alone. Note: a missing listing disclosure does not prove the product lacks certification — check the printed case label before buying.',
          could_not_verify: true,
          source_evidence: [],
        },
        {
          flag_type: 'safety_semantic_conflict',
          severity: 'high',
          is_safety_flag: false,
          field: 'noise_cancellation',
          title: 'ANC vs ENx wording mismatch',
          message:
            'One seller listing markets Active Noise Cancellation (ANC), while the brand sheet and review confirm ENx microphone noise cancellation for calls only.',
          could_not_verify: false,
          source_evidence: [
            {
              source_url: 'https://www.flipkart.com/boat-airdopes-141-bluetooth-headset',
              source_type: 'marketplace',
              value: 'Active Noise Cancellation (ANC)',
              date: '2025-11-12',
              label: 'Flipkart seller listing',
            },
            {
              source_url: 'https://www.gadgets360.com/audio/boat-airdopes-141-review',
              source_type: 'review_site',
              value: 'ENx dual-mic call processing only (no ANC)',
              date: '2026-08-14',
              label: 'Independent review',
            },
          ],
        },
        {
          flag_type: 'numeric_conflict',
          severity: 'high',
          is_safety_flag: false,
          field: 'battery_hours',
          title: 'Playback time differs across listings (29% variance)',
          message:
            'Sources report total playback time ranging from 30 hours to 42 hours. The older Flipkart seller page shows 30 hours while Amazon and the official sheet state up to 42 hours at 60% volume.',
          could_not_verify: false,
          source_evidence: [
            {
              source_url: 'https://www.amazon.in/dp/B094H74N8R',
              source_type: 'marketplace',
              value: '42 hours total',
              date: '2026-10-08',
              label: 'Amazon listing',
            },
            {
              source_url: 'https://www.flipkart.com/boat-airdopes-141-bluetooth-headset',
              source_type: 'marketplace',
              value: '30 hours total',
              date: '2025-11-12',
              label: 'Flipkart listing',
            },
          ],
        },
        {
          flag_type: 'claim_unsupported',
          severity: 'medium',
          is_safety_flag: false,
          field: 'claim',
          title: '80 ms gaming latency could not be verified',
          message:
            'Could not verify independent latency test numbers for BEAST mode from collected sources.',
          could_not_verify: true,
          source_evidence: [],
        },
        {
          flag_type: 'price_variance',
          severity: 'low',
          is_safety_flag: false,
          field: 'price',
          title: 'Price spread of 27% across sellers',
          message:
            'Observed prices range from ₹1,099 to ₹1,499 across two marketplace listings. Confirm seller warranty eligibility and variant.',
          could_not_verify: false,
          source_evidence: [
            {
              source_url: 'https://www.amazon.in/dp/B094H74N8R',
              source_type: 'marketplace',
              value: '₹1,099',
              date: '2026-10-08',
            },
            {
              source_url: 'https://www.flipkart.com/boat-airdopes-141-bluetooth-headset',
              source_type: 'marketplace',
              value: '₹1,499',
              date: '2025-11-12',
            },
          ],
        },
        {
          flag_type: 'claim_vague',
          severity: 'low',
          is_safety_flag: false,
          field: 'claim',
          title: 'Vague claim: "Studio-grade signature sound"',
          message: 'Claim lacks a measurable acoustic benchmark or standard definition.',
          could_not_verify: false,
          source_evidence: [],
        },
      ],
    },
    trust_score: {
      overall_score: 56,
      checklist_version: 'electronics-v1.0',
      formula: FORMULA,
      breakdown: {
        completeness_score: { value: 88, weight: 0.35, present: 7, total: 8 },
        claim_support_score: { value: 40, weight: 0.3, status: 'verified' },
        source_agreement_score: {
          value: 65,
          weight: 0.2,
          status: 'cross_checked',
          numeric_conflicts: 1,
          semantic_conflicts: 1,
        },
        freshness_score: {
          value: 100,
          weight: 0.15,
          status: 'fresh',
          days_since_update: 72,
        },
        safety_penalty: {
          value: 10,
          critical_safety_flags: 0,
          missing_certifications: 1,
          max_cap: 30,
        },
      },
    },
    plain_language: {
      language: 'en',
      what_this_means_for_you:
        'Seven of eight standard electronics fields are published, so basic product facts are clear. However, one seller falsely describes call-mic reduction (ENx) as Active Noise Cancellation (ANC), battery hours conflict between 30 hr and 42 hr across listings, and the BIS registration number could not be verified online.',
      top_takeaways: [
        'Do not expect traffic-canceling ANC — this model uses ENx to reduce noise for the person calling you.',
        'Check the exact variant and printed battery case label before assuming 42 hours applies.',
        'Confirm the BIS R-number stamped on the bottom of the box or inside the lid for warranty protection.',
      ],
      safety_highlights: [
        'Could not verify the BIS registration number online (missing disclosure is not proof of a violation — check physical packaging).',
        'IPX4 covers light sweat and splashes only, not immersion or showering.',
      ],
      jargon_explanations: [
        {
          term: 'ENx / ENC',
          simple_explanation: 'Environmental Noise Cancellation filters wind and crowd sounds from your voice microphone during phone calls.',
          why_it_matters: 'It helps the listener hear you better, but does not block outside noise inside your own ears.',
        },
        {
          term: 'ANC',
          simple_explanation: 'Active Noise Cancellation uses outward mics to play opposing sound waves so steady noise like bus engines sounds quieter to you.',
          why_it_matters: 'Listings mixing up ENC and ANC can set misleading expectations.',
        },
        {
          term: 'IPX4',
          simple_explanation: 'Rated against splashing water from any direction, such as light rain or workout sweat.',
          why_it_matters: 'The X means dust protection was not tested; do not submerge or rinse under a tap.',
        },
        {
          term: 'BIS CRS',
          simple_explanation: 'Bureau of Indian Standards Compulsory Registration Scheme mark required for lithium-battery audio electronics sold in India.',
          why_it_matters: 'Checking the printed R-number on the product confirms electrical safety compliance.',
        },
      ],
    },
    localized: {
      hi: {
        language: 'hi',
        what_this_means_for_you:
          'आठ में से सात ज़रूरी इलेक्ट्रॉनिक्स जानकारी उपलब्ध हैं, लेकिन एक सेलर लिस्टिंग कॉल-माइक तकनीक (ENx) को गलत तरीके से Active Noise Cancellation (ANC) बता रही है। बैटरी टाइम 30 से 42 घंटे के बीच अलग-अलग लिखा है, और ऑनलाइन BIS रजिस्ट्रेशन नंबर सत्यापित नहीं हो सका।',
        top_takeaways: [
          'ट्रैफिक कम करने वाले असली ANC की उम्मीद न करें — ENx केवल कॉल पर सामने वाले को आपकी आवाज़ साफ़ सुनाने में मदद करता है।',
          '42 घंटे के दावे को मानने से पहले वेरिएंट और बॉक्स पर लिखी जानकारी देखें।',
          'खरीदने से पहले केस या बॉक्स पर छपा BIS R-number ज़रूर जांचें।',
        ],
        safety_highlights: [
          'ऑनलाइन लिस्टिंग में BIS नंबर नहीं मिला (इसका मतलब यह नहीं कि प्रोडक्ट गैर-कानूनी है — बॉक्स लेबल देखें)।',
          'IPX4 केवल हल्के पसीने और छींटों से बचाव है, पानी में डुबोने के लिए नहीं।',
        ],
        jargon_explanations: [
          {
            term: 'ENx / ENC',
            simple_explanation: 'कॉल करते समय माइक से आस-पास का शोर कम करने की तकनीक।',
            why_it_matters: 'यह आपके कानों में आने वाला ट्रैफिक शोर नहीं रोकता, बल्कि दूसरी तरफ़ आवाज़ साफ़ भेजता है।',
          },
          {
            term: 'ANC',
            simple_explanation: 'एक्टिव नॉइज़ कैंसिलेशन — बाहरी शोर को सुनने से कम करता है।',
            why_it_matters: 'कई सेलर ENC और ANC को एक जैसा लिख देते हैं, जिससे गलत उम्मीद बन सकती है।',
          },
          {
            term: 'IPX4',
            simple_explanation: 'पसीने और हल्की बारिश के छींटों से सुरक्षा।',
            why_it_matters: 'इसे पानी में डुबोएं या नल के नीचे न धोएं।',
          },
          {
            term: 'BIS CRS',
            simple_explanation: 'भारत में बिकने वाले इलेक्ट्रॉनिक सामान के लिए ज़रूरी सुरक्षा रजिस्ट्रेशन।',
            why_it_matters: 'असली और सुरक्षित बैटरी उत्पाद की पहचान के लिए R-number देखें।',
          },
        ],
      },
      gu: {
        language: 'gu',
        what_this_means_for_you:
          'આઠમાંથી સાત મુખ્ય ઇલેક્ટ્રોનિક્સ વિગતો ઉપલબ્ધ છે, પરંતુ એક સેલર લિસ્ટિંગ કૉલ-માઇક ટેક્નોલોજી (ENx) ને ખોટી રીતે Active Noise Cancellation (ANC) તરીકે દર્શાવે છે. બેટરી બેકઅપ 30 થી 42 કલાક વચ્ચે અલગ-અલગ લખાયેલો છે, અને BIS રજિસ્ટ્રેશન નંબર ઓનલાઇન ચકાસાયો નથી.',
        top_takeaways: [
          'ટ્રાફિકનો અવાજ દબાવતા અસલી ANC ની અપેક્ષા ન રાખો — ENx ફક્ત કૉલ દરમિયાન માઇકનો અવાજ સાફ કરે છે.',
          '42 કલાકના દાવા પહેલા ચોક્કસ વેરિયન્ટ અને બોક્સ લેબલ તપાસો.',
          'ખરીદી કરતા પહેલા બોક્સ કે કેસ પર છપાયેલો BIS R-number ચકાસો.',
        ],
        safety_highlights: [
          'ઓનલાઇન લિસ્ટિંગમાં BIS નંબર મળ્યો નથી (આનો અર્થ સલામતી ભંગની સાબિતી નથી — બોક્સ પર તપાસો).',
          'IPX4 ફક્ત હળવા પરસેવા અને છાંટા સામે રક્ષણ આપે છે.',
        ],
        jargon_explanations: [
          {
            term: 'ENx / ENC',
            simple_explanation: 'કૉલ સમયે માઇકમાંથી બહારનો અવાજ ઘટાડવાની ટેક્નોલોજી.',
            why_it_matters: 'આ તમારા પોતાના કાનમાં આવતો બહારનો અવાજ બંધ કરતું નથી.',
          },
          {
            term: 'ANC',
            simple_explanation: 'એક્ટિવ નોઇઝ કેન્સલેશન — બહારના સતત અવાજને ઘટાડે છે.',
            why_it_matters: 'સેલર દ્વારા ENC અને ANC ની ભેળસેળ ખોટી અપેક્ષા ઊભી કરે છે.',
          },
          {
            term: 'IPX4',
            simple_explanation: 'પરસેવા અને પાણીના છાંટા સામે રક્ષણ.',
            why_it_matters: 'પાણીમાં ડુબાડવું કે ધોવું સુરક્ષિત નથી.',
          },
          {
            term: 'BIS CRS',
            simple_explanation: 'ભારતમાં લિથિયમ-બેટરી ઇલેક્ટ્રોનિક્સ માટે ફરજિયાત સલામતી માર્ક.',
            why_it_matters: 'બોક્સ પરનો R-number સલામતીની ખાતરી કરવામાં મદદ કરે છે.',
          },
        ],
      },
    },
  },

  'noise-buds-vs104-max': {
    product_index: 1,
    sample_id: 'noise-buds-vs104-max',
    is_sample: true,
    canonical_name: 'Noise Buds VS104 Max TWS Earbuds (Jet Black)',
    category: 'electronics',
    barcode: '8906129512041',
    successful_source_count: 4,
    source_health: {
      serpapi_marketplace: { status: 'ok', count: 2, error: null },
      serpapi_manufacturer_reg: { status: 'ok', count: 1, error: null },
      serpapi_reviews: { status: 'ok', count: 1, error: null },
      firecrawl_canonical_page: { status: 'ok', count: 1, error: null },
      open_food_facts: { status: 'not_applicable', count: 0, error: null },
      open_beauty_facts: { status: 'not_applicable', count: 0, error: null },
    },
    sources_catalog: [
      {
        id: 'S1',
        source_key: 'firecrawl_canonical_page',
        source_type: 'manufacturer_or_canonical',
        publisher: 'gonoise.com (Sample snapshot)',
        title: 'Noise Buds VS104 Max Official Specification Sheet',
        url: 'https://www.gonoise.com/products/noise-buds-vs104-max',
        retrieved_at: '2026-12-19T09:18:00.000Z',
        published_date: '2026-11-04',
        status: 'ok',
        excerpt: 'Active Noise Cancellation up to 25 dB, 45 hours playtime (with ANC off), 13mm drivers, IPX5, BIS CRS R-41208341 listed.',
      },
      {
        id: 'S2',
        source_key: 'serpapi_marketplace',
        source_type: 'marketplace',
        publisher: 'amazon.in (Sample snapshot)',
        title: 'Noise Buds VS104 Max Product Listing',
        url: 'https://www.amazon.in/dp/B0BVS104MX',
        retrieved_at: '2026-12-19T09:18:00.000Z',
        published_date: '2026-11-10',
        status: 'ok',
        excerpt: '45H total playtime, 25dB ANC, Instacharge 10 min = 180 min playback, IPX5 water resistant.',
      },
      {
        id: 'S3',
        source_key: 'serpapi_reviews',
        source_type: 'review_site',
        publisher: 'audio-test-notes.example (Sample)',
        title: 'Lab Check: Buds VS104 Max',
        url: 'https://www.91mobiles.com/hub/noise-buds-vs104-max-review',
        retrieved_at: '2026-12-19T09:18:00.000Z',
        published_date: '2026-10-19',
        status: 'ok',
        excerpt: 'Confirms entry-level ANC hardware reducing low-frequency hum (~20-25 dB range in controlled check); battery drops to ~33 hr with ANC on.',
      },
    ],
    fact_sheet: {
      brand: 'Noise',
      model: 'Buds VS104 Max',
      variant: 'Jet Black',
      category: 'electronics',
      seller: 'Noise Official Store',
      price_observations: [
        {
          amount: 1699,
          currency: 'INR',
          raw: '₹1,699',
          normalized_amount: 1699,
          normalized_currency: 'INR',
          source_url: 'https://www.amazon.in/dp/B0BVS104MX',
          source_type: 'marketplace',
        },
      ],
      manufacturer_info: {
        name: 'Nexxbase Marketing Pvt. Ltd.',
        address_or_country: 'Gurugram, Haryana, India',
        source_url: 'https://www.gonoise.com/products/noise-buds-vs104-max',
      },
      warranty: {
        value: '1 year manufacturer warranty',
        months: 12,
        source_url: 'https://www.gonoise.com/products/noise-buds-vs104-max',
      },
      expiry_or_shelf_life: { value: '', source_url: '' },
      listing_last_updated: '2026-11-10',
      date_scraped: '2026-12-19T09:18:00.000Z',
      specs: [
        {
          name: 'Total playback time (ANC off)',
          value: '45',
          unit: 'hours',
          normalized_value: 45,
          normalized_unit: 'hours',
          canonical_key: 'battery_hours',
          raw_text: 'Up to 45H playtime with ANC off',
          source_url: 'https://www.gonoise.com/products/noise-buds-vs104-max',
          source_type: 'manufacturer',
        },
        {
          name: 'Driver size',
          value: '13',
          unit: 'mm',
          normalized_value: 13,
          normalized_unit: 'mm',
          canonical_key: 'driver_mm',
          source_url: 'https://www.gonoise.com/products/noise-buds-vs104-max',
          source_type: 'manufacturer',
        },
        {
          name: 'Ingress protection',
          value: 'IPX5',
          unit: '',
          source_url: 'https://www.amazon.in/dp/B0BVS104MX',
          source_type: 'marketplace',
        },
        {
          name: 'Noise cancellation depth',
          value: '25',
          unit: 'dB',
          source_url: 'https://www.91mobiles.com/hub/noise-buds-vs104-max-review',
          source_type: 'review_site',
        },
      ],
      ingredients: [],
      allergens: [],
      nutrition_facts: [],
      certifications: [
        {
          name: 'BIS CRS Registration',
          code_or_number: 'R-41208341',
          source_url: 'https://www.gonoise.com/products/noise-buds-vs104-max',
          source_type: 'manufacturer',
        },
      ],
      claims: [
        {
          claim_text: 'Active Noise Cancellation up to 25 dB',
          claim_type: 'performance',
          source_url: 'https://www.gonoise.com/products/noise-buds-vs104-max',
          source_type: 'manufacturer',
        },
        {
          claim_text: '45 hours total playback (ANC off)',
          claim_type: 'performance',
          source_url: 'https://www.amazon.in/dp/B0BVS104MX',
          source_type: 'marketplace',
        },
        {
          claim_text: 'All-day comfort fit',
          claim_type: 'other',
          source_url: 'https://www.amazon.in/dp/B0BVS104MX',
          source_type: 'marketplace',
        },
      ],
      jargon_terms: ['ANC', 'IPX5', 'BIS CRS'],
    },
    verified_claims: [
      {
        claim_text: 'Active Noise Cancellation up to 25 dB',
        claim_type: 'performance',
        claim_source_url: 'https://www.gonoise.com/products/noise-buds-vs104-max',
        verdict: 'Supported',
        severity: 'low',
        could_not_verify: false,
        reasoning: 'Official page and review check agree the earbuds carry active noise cancellation hardware tuned around 20–25 dB low-frequency reduction.',
        evidence_quotes: [
          {
            source_url: 'https://www.91mobiles.com/hub/noise-buds-vs104-max-review',
            source_type: 'review_site',
            quote: 'Entry-level ANC hardware reducing low-frequency hum (~20–25 dB range).',
          },
        ],
        missing_evidence: [],
      },
      {
        claim_text: '45 hours total playback (ANC off)',
        claim_type: 'performance',
        claim_source_url: 'https://www.amazon.in/dp/B0BVS104MX',
        verdict: 'Supported',
        severity: 'low',
        could_not_verify: false,
        reasoning: 'Manufacturer and marketplace both disclose the ANC-off test condition; review notes runtime drops to ~33 hr when ANC stays on.',
        evidence_quotes: [
          {
            source_url: 'https://www.gonoise.com/products/noise-buds-vs104-max',
            source_type: 'manufacturer',
            quote: '45 hours playtime (with ANC off).',
          },
        ],
        missing_evidence: [],
      },
      {
        claim_text: 'All-day comfort fit',
        claim_type: 'other',
        claim_source_url: 'https://www.amazon.in/dp/B0BVS104MX',
        verdict: 'Vague',
        severity: 'low',
        could_not_verify: false,
        reasoning: 'Subjective claim that depends on individual ear shape and cannot be verified objectively.',
        evidence_quotes: [],
        missing_evidence: [],
      },
    ],
    claim_counts: { total: 3, supported: 2, vague: 1, unsupported: 0, contradicted: 0 },
    red_flags: {
      total_flags: 1,
      by_severity: { critical: 0, high: 0, medium: 0, low: 1 },
      safety_flag_count: 0,
      could_not_verify_count: 0,
      uncertainty_notes: [
        'BIS R-number is published on the brand page; cross-verification against the live BIS portal was not performed in this sample report.',
      ],
      flags: [
        {
          flag_type: 'claim_vague',
          severity: 'low',
          is_safety_flag: false,
          field: 'claim',
          title: 'Vague claim: "All-day comfort fit"',
          message: 'Comfort is subjective and lacks a testable metric.',
          could_not_verify: false,
          source_evidence: [],
        },
      ],
    },
    trust_score: {
      overall_score: 91,
      checklist_version: 'electronics-v1.0',
      formula: FORMULA,
      breakdown: {
        completeness_score: { value: 100, weight: 0.35, present: 8, total: 8 },
        claim_support_score: { value: 80, weight: 0.3, status: 'verified' },
        source_agreement_score: {
          value: 100,
          weight: 0.2,
          status: 'cross_checked',
          numeric_conflicts: 0,
          semantic_conflicts: 0,
        },
        freshness_score: {
          value: 100,
          weight: 0.15,
          status: 'fresh',
          days_since_update: 39,
        },
        safety_penalty: {
          value: 0,
          critical_safety_flags: 0,
          missing_certifications: 0,
          max_cap: 30,
        },
      },
    },
    plain_language: {
      language: 'en',
      what_this_means_for_you:
        'All eight standard electronics checklist fields are published online, including the BIS registration number and ANC-off battery conditions. No conflicting spec numbers were found across retrieved sources.',
      top_takeaways: [
        'Published BIS CRS code R-41208341 is disclosed on the brand sheet (still verify on the live box).',
        'Expect roughly 33 hours of playback with ANC enabled rather than the 45-hour ANC-off figure.',
      ],
      safety_highlights: [
        'No safety watchlist items or missing certification disclosures flagged in this sample report.',
      ],
      jargon_explanations: [
        {
          term: 'ANC',
          simple_explanation: 'Active Noise Cancellation uses outward mics to reduce low steady noises like fans or traffic hum.',
          why_it_matters: 'Turning ANC on lowers battery playback time noticeably.',
        },
        {
          term: 'IPX5',
          simple_explanation: 'Protected against low-pressure water jets such as heavy sweat or rain.',
          why_it_matters: 'Still not meant for swimming or full submersion.',
        },
        {
          term: 'BIS CRS',
          simple_explanation: 'Compulsory Indian safety registration for electronics containing lithium cells.',
          why_it_matters: 'Match the R-number printed on the case against the official specification.',
        },
      ],
    },
  },

  'dermaglow-spf50': {
    product_index: 0,
    sample_id: 'dermaglow-spf50',
    is_sample: true,
    canonical_name: 'DermaGlow Matte Shield SPF 50+ PA++++ Gel (50 g)',
    category: 'cosmetics',
    barcode: '8904320703218',
    successful_source_count: 3,
    source_health: {
      serpapi_marketplace: { status: 'ok', count: 2, error: null },
      open_beauty_facts: { status: 'ok', count: 1, error: null },
      serpapi_manufacturer_reg: { status: 'no_match', count: 0, error: null },
      serpapi_reviews: { status: 'ok', count: 1, error: null },
      open_food_facts: { status: 'not_applicable', count: 0, error: null },
    },
    sources_catalog: [
      {
        id: 'S1',
        source_key: 'serpapi_marketplace',
        source_type: 'marketplace',
        publisher: 'nykaa.com (Sample snapshot)',
        title: 'DermaGlow Matte Shield SPF 50+ PA++++ Gel Listing',
        url: 'https://www.nykaa.com/dermaglow-matte-shield-spf50',
        retrieved_at: '2026-12-19T09:20:00.000Z',
        published_date: '2025-07-10',
        status: 'ok',
        excerpt: 'Claims: "Paraben-free", "Dermatologically tested", "Broad spectrum SPF 50+ PA++++". Expiry and CDSCO license number not shown on listing.',
      },
      {
        id: 'S2',
        source_key: 'open_beauty_facts',
        source_type: 'open_beauty_facts',
        publisher: 'world.openbeautyfacts.org (Sample)',
        title: 'Open Beauty Facts Entry — DermaGlow SPF 50+ Gel',
        url: 'https://world.openbeautyfacts.org/product/8904320703218',
        retrieved_at: '2026-12-19T09:20:00.000Z',
        published_date: '2025-04-02',
        status: 'ok',
        excerpt: 'Ingredients: Aqua, Homosalate, Ethylhexyl Methoxycinnamate, Oxybenzone, Niacinamide, Phenoxyethanol, Methylparaben, Fragrance.',
      },
      {
        id: 'S3',
        source_key: 'serpapi_reviews',
        source_type: 'community_review',
        publisher: 'reddit.com/r/IndianSkincareAddicts (Sample)',
        title: 'User Ingredient Label Photo Check',
        url: 'https://www.reddit.com/r/IndianSkincareAddicts/comments/sample-spf50',
        retrieved_at: '2026-12-19T09:20:00.000Z',
        published_date: '2025-08-22',
        status: 'ok',
        excerpt: 'Box photo from 2025 batch lists Methylparaben near the end of INCI despite front-of-pack "Paraben-free" sticker.',
      },
    ],
    fact_sheet: {
      brand: 'DermaGlow (Sample Brand)',
      model: 'Matte Shield SPF 50+ PA++++',
      variant: '50 g Gel Tube',
      category: 'cosmetics',
      seller: 'Third-party beauty reseller',
      price_observations: [
        {
          amount: 499,
          currency: 'INR',
          raw: '₹499',
          normalized_amount: 499,
          normalized_currency: 'INR',
          source_url: 'https://www.nykaa.com/dermaglow-matte-shield-spf50',
          source_type: 'marketplace',
        },
      ],
      manufacturer_info: {
        name: 'DermaGlow Cosmetics Pvt. Ltd. (Sample)',
        address_or_country: 'India',
        source_url: 'https://www.nykaa.com/dermaglow-matte-shield-spf50',
      },
      warranty: { value: '', source_url: '' },
      expiry_or_shelf_life: { value: '', source_url: '' },
      listing_last_updated: '2025-07-10',
      date_scraped: '2026-12-19T09:20:00.000Z',
      specs: [
        {
          name: 'SPF rating',
          value: '50',
          unit: 'SPF',
          normalized_value: 50,
          normalized_unit: 'SPF',
          canonical_key: 'spf',
          source_url: 'https://www.nykaa.com/dermaglow-matte-shield-spf50',
          source_type: 'marketplace',
        },
        {
          name: 'Net weight',
          value: '50',
          unit: 'g',
          normalized_value: 50,
          normalized_unit: 'g',
          canonical_key: 'weight_g',
          source_url: 'https://www.nykaa.com/dermaglow-matte-shield-spf50',
          source_type: 'marketplace',
        },
      ],
      ingredients: [
        { name: 'Aqua', source_url: 'https://world.openbeautyfacts.org/product/8904320703218' },
        { name: 'Homosalate', source_url: 'https://world.openbeautyfacts.org/product/8904320703218' },
        { name: 'Oxybenzone', source_url: 'https://world.openbeautyfacts.org/product/8904320703218' },
        { name: 'Niacinamide', source_url: 'https://world.openbeautyfacts.org/product/8904320703218' },
        { name: 'Phenoxyethanol', source_url: 'https://world.openbeautyfacts.org/product/8904320703218' },
        { name: 'Methylparaben', source_url: 'https://world.openbeautyfacts.org/product/8904320703218' },
        { name: 'Fragrance', source_url: 'https://world.openbeautyfacts.org/product/8904320703218' },
      ],
      allergens: [],
      nutrition_facts: [],
      certifications: [],
      claims: [
        {
          claim_text: '100% Paraben-free formula',
          claim_type: 'ingredient',
          source_url: 'https://www.nykaa.com/dermaglow-matte-shield-spf50',
          source_type: 'marketplace',
        },
        {
          claim_text: 'Dermatologically tested',
          claim_type: 'safety',
          source_url: 'https://www.nykaa.com/dermaglow-matte-shield-spf50',
          source_type: 'marketplace',
        },
        {
          claim_text: 'Broad spectrum SPF 50+ PA++++',
          claim_type: 'performance',
          source_url: 'https://www.nykaa.com/dermaglow-matte-shield-spf50',
          source_type: 'marketplace',
        },
      ],
      jargon_terms: ['SPF vs PA++++', 'Methylparaben', 'Oxybenzone', 'CDSCO'],
    },
    verified_claims: [
      {
        claim_text: '100% Paraben-free formula',
        claim_type: 'ingredient',
        claim_source_url: 'https://www.nykaa.com/dermaglow-matte-shield-spf50',
        verdict: 'Contradicted',
        severity: 'critical',
        could_not_verify: false,
        reasoning:
          'Both the Open Beauty Facts ingredient record and a user-submitted 2025 label photo list Methylparaben in the formula.',
        evidence_quotes: [
          {
            source_url: 'https://world.openbeautyfacts.org/product/8904320703218',
            source_type: 'open_beauty_facts',
            quote: 'Ingredients include: ... Phenoxyethanol, Methylparaben, Fragrance.',
          },
          {
            source_url: 'https://www.reddit.com/r/IndianSkincareAddicts/comments/sample-spf50',
            source_type: 'community_review',
            quote: 'Box photo from 2025 batch lists Methylparaben near the end of INCI.',
          },
        ],
        missing_evidence: [],
      },
      {
        claim_text: 'Dermatologically tested',
        claim_type: 'safety',
        claim_source_url: 'https://www.nykaa.com/dermaglow-matte-shield-spf50',
        verdict: 'Unsupported',
        severity: 'medium',
        could_not_verify: true,
        reasoning:
          'Could not verify who performed the test, sample size, or study standard. This phrase is unregulated in several markets unless paired with lab details.',
        evidence_quotes: [],
        missing_evidence: ['Independent patch-test summary or clinical testing lab reference'],
      },
      {
        claim_text: 'Broad spectrum SPF 50+ PA++++',
        claim_type: 'performance',
        claim_source_url: 'https://www.nykaa.com/dermaglow-matte-shield-spf50',
        verdict: 'Unsupported',
        severity: 'high',
        could_not_verify: true,
        reasoning:
          'Could not verify independent ISO 24444 (SPF) or ISO 24442 (PA) test results because no official brand spec page was found.',
        evidence_quotes: [],
        missing_evidence: ['In-vivo SPF / PA laboratory test report'],
      },
    ],
    claim_counts: { total: 3, supported: 0, vague: 0, unsupported: 2, contradicted: 1 },
    red_flags: {
      total_flags: 6,
      by_severity: { critical: 1, high: 3, medium: 2, low: 0 },
      safety_flag_count: 5,
      could_not_verify_count: 4,
      uncertainty_notes: [
        'Formulation may have changed since the 2025 label snapshot. Always inspect the physical tube carton for the current batch INCI list.',
      ],
      flags: [
        {
          flag_type: 'safety_missing_info',
          severity: 'critical',
          is_safety_flag: true,
          field: 'expiry_or_shelf_life',
          title: 'Expiry or PAO date not found',
          message:
            'Missing required cosmetics field: Expiry / Shelf life / PAO. UV filters lose effectiveness after expiry; check stamped tube crimp before use.',
          could_not_verify: true,
          source_evidence: [],
        },
        {
          flag_type: 'safety_watchlist',
          severity: 'medium',
          is_safety_flag: true,
          field: 'ingredients',
          title: 'Watchlist match: Methylparaben & Oxybenzone',
          message:
            'Contains Methylparaben (flagged for sensitivity awareness and directly contradicts the "paraben-free" listing claim) and Oxybenzone (UV filter with irritation warnings in some markets).',
          could_not_verify: false,
          source_evidence: [
            {
              source_url: 'https://world.openbeautyfacts.org/product/8904320703218',
              source_type: 'open_beauty_facts',
              value: 'Methylparaben, Oxybenzone',
              date: '2025-04-02',
            },
          ],
        },
        {
          flag_type: 'safety_missing_info',
          severity: 'high',
          is_safety_flag: true,
          field: 'certifications',
          title: 'CDSCO / GMP license details not found',
          message:
            'Missing regulatory/manufacturing certification disclosure online. This does not prove non-compliance; check the printed M.L. number on the carton.',
          could_not_verify: true,
          source_evidence: [],
        },
        {
          flag_type: 'safety_missing_info',
          severity: 'high',
          is_safety_flag: true,
          field: 'allergens',
          title: 'Patch-test / allergen warning missing',
          message:
            'Fragrance is present in INCI, but no patch-test or allergen sensitivity note appeared on the marketplace listing.',
          could_not_verify: true,
          source_evidence: [],
        },
        {
          flag_type: 'outdated_info',
          severity: 'high',
          is_safety_flag: false,
          field: 'listing_last_updated',
          title: 'Source data is more than 1 year old',
          message:
            'Most recent source date is from 22 Aug 2025 (~484 days ago). Formulation or packaging claims may have changed since then.',
          could_not_verify: false,
          source_evidence: [
            {
              source_url: 'https://www.reddit.com/r/IndianSkincareAddicts/comments/sample-spf50',
              value: '2025-08-22',
              date: '2025-08-22',
            },
          ],
        },
        {
          flag_type: 'claim_contradicted',
          severity: 'high',
          is_safety_flag: true,
          field: 'claim',
          title: '"Paraben-free" contradicts ingredient list',
          message: 'Ingredient list contains Methylparaben while the listing claims 100% paraben-free.',
          could_not_verify: false,
          source_evidence: [
            {
              source_url: 'https://www.nykaa.com/dermaglow-matte-shield-spf50',
              value: '100% Paraben-free formula',
              date: '2025-07-10',
            },
            {
              source_url: 'https://world.openbeautyfacts.org/product/8904320703218',
              value: 'Methylparaben in INCI',
              date: '2025-04-02',
            },
          ],
        },
      ],
    },
    trust_score: {
      overall_score: 36,
      checklist_version: 'cosmetics-v1.0',
      formula: FORMULA,
      breakdown: {
        completeness_score: { value: 63, weight: 0.35, present: 5, total: 8 },
        claim_support_score: { value: 13, weight: 0.3, status: 'verified' },
        source_agreement_score: {
          value: 85,
          weight: 0.2,
          status: 'cross_checked',
          numeric_conflicts: 0,
          semantic_conflicts: 1,
        },
        freshness_score: {
          value: 20,
          weight: 0.15,
          status: 'outdated',
          days_since_update: 484,
        },
        safety_penalty: {
          value: 10,
          critical_safety_flags: 0,
          missing_certifications: 1,
          max_cap: 30,
        },
      },
    },
    plain_language: {
      language: 'en',
      what_this_means_for_you:
        'Multiple safety and accuracy gaps were found in this sample record: the listing claims "100% Paraben-free" while the older 2025 ingredient list names Methylparaben, expiry and CDSCO license numbers are missing online, and SPF test proof could not be verified.',
      top_takeaways: [
        'Compare the physical carton ingredients for the word "Methylparaben" before purchasing.',
        'Because the latest source snapshot is over a year old, verify whether a reformulated batch exists.',
        'Look for a printed manufacturing license (M.L.) number and Best Before / PAO symbol on the tube.',
      ],
      safety_highlights: [
        'Methylparaben appears in the retrieved INCI list, directly contradicting the "paraben-free" claim.',
        'Oxybenzone and Fragrance are present — sensitive skin users should patch test.',
        'Missing CDSCO/GMP numbers online could not be verified (check carton label).',
      ],
      jargon_explanations: [
        {
          term: 'SPF vs PA++++',
          simple_explanation: 'SPF measures UVB (sunburn) protection; PA++++ measures UVA (tanning and skin aging) protection.',
          why_it_matters: 'Both numbers should be backed by lab testing to know your real sun coverage.',
        },
        {
          term: 'Methylparaben',
          simple_explanation: 'A common cosmetic preservative used to prevent mold and bacteria growth.',
          why_it_matters: 'While permitted in small regulated limits, listing it contradicts a "paraben-free" claim.',
        },
        {
          term: 'Oxybenzone',
          simple_explanation: 'A chemical UV filter that absorbs UV light.',
          why_it_matters: 'Some people with sensitive skin experience irritation; certain markets cap its concentration.',
        },
        {
          term: 'CDSCO',
          simple_explanation: 'Central Drugs Standard Control Organisation — India’s cosmetics regulator.',
          why_it_matters: 'Legitimate cosmetics sold in India print a manufacturing license number on the pack.',
        },
      ],
    },
    localized: {
      hi: {
        language: 'hi',
        what_this_means_for_you:
          'इस सैंपल रिकॉर्ड में कई सुरक्षा और जानकारी से जुड़े अंतर मिले हैं: लिस्टिंग में "100% Paraben-free" लिखा है, जबकि 2025 की सामग्री सूची में Methylparaben शामिल है। एक्सपायरी डेट और CDSCO लाइसेंस नंबर ऑनलाइन नहीं मिले।',
        top_takeaways: [
          'खरीदने से पहले पैक पर छपी सामग्री सूची में "Methylparaben" शब्द ज़रूर देखें।',
          'नवीनतम डेटा एक साल से ज़्यादा पुराना है — नए बैच का फ़ॉर्मूला बदल चुका हो सकता है।',
          'ट्यूब पर छपा मैन्युफैक्चरिंग लाइसेंस (M.L.) और बेस्ट-बिफोर/PAO चिह्न जांचें।',
        ],
        safety_highlights: [
          'INCI सूची में Methylparaben मौजूद है, जो "paraben-free" दावे के खिलाफ है।',
          'Oxybenzone और Fragrance मौजूद हैं — संवेदनशील त्वचा पर पैच टेस्ट करें।',
          'CDSCO/GMP नंबर ऑनलाइन सत्यापित नहीं हो सका (पैकेजिंग देखें)।',
        ],
        jargon_explanations: [
          {
            term: 'SPF vs PA++++',
            simple_explanation: 'SPF धूप से जलन (UVB) और PA++++ टैनिंग/त्वचा की उम्र बढ़ने (UVA) से बचाव बताता है।',
            why_it_matters: 'असली सुरक्षा जानने के लिए लैब टेस्ट रिपोर्ट जरूरी है।',
          },
          {
            term: 'Methylparaben',
            simple_explanation: 'क्रीम/जेल को खराब होने से बचाने वाला एक प्रिज़रवेटिव।',
            why_it_matters: 'यदि यह सूची में है, तो "paraben-free" दावा सही नहीं है।',
          },
        ],
      },
      gu: {
        language: 'gu',
        what_this_means_for_you:
          'આ સેમ્પલ રિપોર્ટમાં અનેક સુરક્ષા અને માહિતીનો તફાવત મળ્યો છે: લિસ્ટિંગમાં "100% Paraben-free" લખ્યું છે, પરંતુ 2025 ની સામગ્રી યાદીમાં Methylparaben જોવા મળે છે. એક્સપાયરી તારીખ અને CDSCO લાઇસન્સ નંબર ઓનલાઇન મળ્યા નથી.',
        top_takeaways: [
          'ખરીદી કરતા પહેલા બોક્સ પરની યાદીમાં "Methylparaben" છે કે નહીં તે તપાસો.',
          'સૌથી તાજો સ્ત્રોત એક વર્ષ કરતાં જૂનો છે — નવો બેચ અલગ હોઈ શકે છે.',
          'ટ્યુબ પર M.L. નંબર અને Best Before / PAO ચિહ્ન ચકાસો.',
        ],
        safety_highlights: [
          'INCI યાદીમાં Methylparaben હોવાથી "paraben-free" દાવો વિરોધાભાસી છે.',
          'Oxybenzone અને Fragrance હોવાથી સંવેદનશીલ ત્વચા માટે પેચ ટેસ્ટ કરો.',
        ],
        jargon_explanations: [
          {
            term: 'SPF vs PA++++',
            simple_explanation: 'SPF એ UVB (સનબર્ન) અને PA++++ એ UVA (ટેનિંગ) સામે રક્ષણ દર્શાવે છે.',
            why_it_matters: 'બંને આંકડાઓ પાછળ લેબ ટેસ્ટ પુરાવો હોવો જરૂરી છે.',
          },
          {
            term: 'Methylparaben',
            simple_explanation: 'કોસ્મેટિકને બગડતું અટકાવવા વપરાતું પ્રિઝર્વેટિવ.',
            why_it_matters: 'યાદીમાં હોવા છતાં "paraben-free" લખવું ગેરમાર્ગે દોરે છે.',
          },
        ],
      },
    },
  },

  'pureshield-mineral-spf50': {
    product_index: 1,
    sample_id: 'pureshield-mineral-spf50',
    is_sample: true,
    canonical_name: 'PureShield Mineral Fluid SPF 50 PA++++ (50 ml)',
    category: 'cosmetics',
    barcode: '8904320709913',
    successful_source_count: 3,
    source_health: {
      serpapi_marketplace: { status: 'ok', count: 2, error: null },
      open_beauty_facts: { status: 'ok', count: 1, error: null },
      serpapi_manufacturer_reg: { status: 'ok', count: 1, error: null },
    },
    sources_catalog: [
      {
        id: 'S1',
        source_key: 'serpapi_manufacturer_reg',
        source_type: 'manufacturer',
        publisher: 'pureshield.example (Sample)',
        title: 'PureShield Mineral Fluid — Published INCI & Test Note',
        url: 'https://pureshield.example/products/mineral-fluid-spf50',
        retrieved_at: '2026-12-19T09:22:00.000Z',
        published_date: '2026-11-18',
        status: 'ok',
        excerpt: 'Zinc Oxide 20%, fragrance-free, paraben-free. ISO 24444 lab report reference disclosed. Shelf life 24 months / PAO 12M. M.L. No. COS-2024/118.',
      },
      {
        id: 'S2',
        source_key: 'open_beauty_facts',
        source_type: 'open_beauty_facts',
        publisher: 'world.openbeautyfacts.org (Sample)',
        title: 'Open Beauty Facts — PureShield Mineral SPF 50',
        url: 'https://world.openbeautyfacts.org/product/8904320709913',
        retrieved_at: '2026-12-19T09:22:00.000Z',
        published_date: '2026-10-30',
        status: 'ok',
        excerpt: 'Ingredients: Aqua, Zinc Oxide, Caprylic/Capric Triglyceride, Glycerin, Phenoxyethanol, Tocopherol.',
      },
    ],
    fact_sheet: {
      brand: 'PureShield (Sample Brand)',
      model: 'Mineral Fluid SPF 50 PA++++',
      variant: '50 ml Bottle',
      category: 'cosmetics',
      seller: 'PureShield Direct',
      price_observations: [
        {
          amount: 649,
          currency: 'INR',
          raw: '₹649',
          normalized_amount: 649,
          normalized_currency: 'INR',
          source_url: 'https://pureshield.example/products/mineral-fluid-spf50',
          source_type: 'manufacturer',
        },
      ],
      manufacturer_info: {
        name: 'PureShield Skincare Labs (Sample)',
        address_or_country: 'Pune, Maharashtra, India',
        source_url: 'https://pureshield.example/products/mineral-fluid-spf50',
      },
      warranty: { value: '', source_url: '' },
      expiry_or_shelf_life: {
        value: '24 months from mfg (PAO 12M)',
        source_url: 'https://pureshield.example/products/mineral-fluid-spf50',
      },
      listing_last_updated: '2026-11-18',
      date_scraped: '2026-12-19T09:22:00.000Z',
      specs: [
        {
          name: 'SPF rating',
          value: '50',
          unit: 'SPF',
          normalized_value: 50,
          normalized_unit: 'SPF',
          canonical_key: 'spf',
          source_url: 'https://pureshield.example/products/mineral-fluid-spf50',
          source_type: 'manufacturer',
        },
        {
          name: 'Net volume',
          value: '50',
          unit: 'ml',
          normalized_value: 50,
          normalized_unit: 'ml',
          canonical_key: 'volume_ml',
          source_url: 'https://pureshield.example/products/mineral-fluid-spf50',
          source_type: 'manufacturer',
        },
      ],
      ingredients: [
        { name: 'Aqua', source_url: 'https://world.openbeautyfacts.org/product/8904320709913' },
        { name: 'Zinc Oxide (20%)', source_url: 'https://world.openbeautyfacts.org/product/8904320709913' },
        { name: 'Glycerin', source_url: 'https://world.openbeautyfacts.org/product/8904320709913' },
        { name: 'Phenoxyethanol', source_url: 'https://world.openbeautyfacts.org/product/8904320709913' },
      ],
      allergens: [
        { name: 'Patch test recommended before first full-face use', source_url: 'https://pureshield.example/products/mineral-fluid-spf50' },
      ],
      nutrition_facts: [],
      certifications: [
        {
          name: 'CDSCO Mfg License',
          code_or_number: 'COS-2024/118',
          source_url: 'https://pureshield.example/products/mineral-fluid-spf50',
          source_type: 'manufacturer',
        },
      ],
      claims: [
        {
          claim_text: 'Paraben-free formula',
          claim_type: 'ingredient',
          source_url: 'https://pureshield.example/products/mineral-fluid-spf50',
          source_type: 'manufacturer',
        },
        {
          claim_text: 'Fragrance-free mineral UV protection',
          claim_type: 'ingredient',
          source_url: 'https://pureshield.example/products/mineral-fluid-spf50',
          source_type: 'manufacturer',
        },
      ],
      jargon_terms: ['PAO 12M', 'Zinc Oxide', 'ISO 24444'],
    },
    verified_claims: [
      {
        claim_text: 'Paraben-free formula',
        claim_type: 'ingredient',
        claim_source_url: 'https://pureshield.example/products/mineral-fluid-spf50',
        verdict: 'Supported',
        severity: 'low',
        could_not_verify: false,
        reasoning: 'No paraben compounds appear in the published Open Beauty Facts INCI list.',
        evidence_quotes: [
          {
            source_url: 'https://world.openbeautyfacts.org/product/8904320709913',
            source_type: 'open_beauty_facts',
            quote: 'Aqua, Zinc Oxide, Caprylic/Capric Triglyceride, Glycerin, Phenoxyethanol, Tocopherol.',
          },
        ],
        missing_evidence: [],
      },
      {
        claim_text: 'Fragrance-free mineral UV protection',
        claim_type: 'ingredient',
        claim_source_url: 'https://pureshield.example/products/mineral-fluid-spf50',
        verdict: 'Supported',
        severity: 'low',
        could_not_verify: false,
        reasoning: 'Contains Zinc Oxide (20%) with no fragrance/parfum listed in the disclosed ingredients.',
        evidence_quotes: [],
        missing_evidence: [],
      },
    ],
    claim_counts: { total: 2, supported: 2, vague: 0, unsupported: 0, contradicted: 0 },
    red_flags: {
      total_flags: 0,
      by_severity: { critical: 0, high: 0, medium: 0, low: 0 },
      safety_flag_count: 0,
      could_not_verify_count: 0,
      uncertainty_notes: ['Sample record — verify live batch details against printed box packaging.'],
      flags: [],
    },
    trust_score: {
      overall_score: 100,
      checklist_version: 'cosmetics-v1.0',
      formula: FORMULA,
      breakdown: {
        completeness_score: { value: 100, weight: 0.35, present: 8, total: 8 },
        claim_support_score: { value: 100, weight: 0.3, status: 'verified' },
        source_agreement_score: {
          value: 100,
          weight: 0.2,
          status: 'cross_checked',
          numeric_conflicts: 0,
          semantic_conflicts: 0,
        },
        freshness_score: { value: 100, weight: 0.15, status: 'fresh', days_since_update: 31 },
        safety_penalty: { value: 0, critical_safety_flags: 0, missing_certifications: 0, max_cap: 30 },
      },
    },
    plain_language: {
      language: 'en',
      what_this_means_for_you:
        'All eight cosmetics disclosure fields are published and consistent across the brand sheet and Open Beauty Facts sample entry, with zero watchlist ingredients detected. Note that a 100/100 score reflects documentation coverage, not a personal skin-safety guarantee.',
      top_takeaways: [
        'Ingredient list matches paraben-free and fragrance-free claims.',
        'Expiry/PAO and manufacturing license number are both stated transparently.',
      ],
      safety_highlights: [
        'Patch test still advised for individual sensitivity even with high evidence coverage.',
      ],
      jargon_explanations: [
        {
          term: 'PAO 12M',
          simple_explanation: 'Period After Opening — use within 12 months of first opening the bottle.',
          why_it_matters: 'Helps avoid using degraded sunscreen filters.',
        },
        {
          term: 'ISO 24444',
          simple_explanation: 'International human-skin laboratory method used to test SPF ratings.',
          why_it_matters: 'Provides comparable proof behind printed SPF numbers.',
        },
      ],
    },
  },

  'nutricrunch-granola': {
    product_index: 0,
    sample_id: 'nutricrunch-granola',
    is_sample: true,
    canonical_name: 'NutriCrunch Oats & Honey Granola (400 g)',
    category: 'packaged_food',
    barcode: '8901030865279',
    successful_source_count: 3,
    source_health: {
      barcode_open_food_facts: { status: 'ok', count: 1, error: null },
      serpapi_marketplace: { status: 'ok', count: 2, error: null },
      serpapi_manufacturer_reg: { status: 'failed', count: 0, error: 'Brand site unreachable' },
      open_beauty_facts: { status: 'not_applicable', count: 0, error: null },
    },
    sources_catalog: [
      {
        id: 'S1',
        source_key: 'barcode_open_food_facts',
        source_type: 'open_food_facts',
        publisher: 'world.openfoodfacts.org (Sample)',
        title: 'Barcode 8901030865279 — NutriCrunch Granola',
        url: 'https://world.openfoodfacts.org/product/8901030865279',
        retrieved_at: '2026-12-19T09:25:00.000Z',
        published_date: '2026-09-05',
        status: 'ok',
        excerpt: 'Ingredients: Rolled Oats (52%), High Fructose Corn Syrup, Palm Oil, Honey (4%), Almonds, Soy Lecithin. Contains oats, tree nuts (almonds), and soy. FSSAI Lic: 10018022007999.',
      },
      {
        id: 'S2',
        source_key: 'serpapi_marketplace',
        source_type: 'marketplace',
        publisher: 'bigbasket.com (Sample snapshot)',
        title: 'NutriCrunch Oats & Honey Granola 400 g Pouch',
        url: 'https://www.bigbasket.com/pd/nutricrunch-oats-honey-400g',
        retrieved_at: '2026-12-19T09:25:00.000Z',
        published_date: '2026-10-14',
        status: 'ok',
        excerpt: 'Claims "100% Natural" and "Sweetened with pure honey". Net weight 400 g. Best before 9 months from packaging.',
      },
    ],
    fact_sheet: {
      brand: 'NutriCrunch (Sample Brand)',
      model: 'Oats & Honey Granola',
      variant: '400 g Resealable Pouch',
      category: 'packaged_food',
      seller: 'BigBasket Retail',
      price_observations: [
        {
          amount: 299,
          currency: 'INR',
          raw: '₹299',
          normalized_amount: 299,
          normalized_currency: 'INR',
          source_url: 'https://www.bigbasket.com/pd/nutricrunch-oats-honey-400g',
          source_type: 'marketplace',
        },
      ],
      manufacturer_info: {
        name: 'NutriCrunch Foods Pvt. Ltd. (Sample)',
        address_or_country: 'Bengaluru, Karnataka, India',
        source_url: 'https://world.openfoodfacts.org/product/8901030865279',
      },
      warranty: { value: '', source_url: '' },
      expiry_or_shelf_life: {
        value: 'Best before 9 months from packaging',
        source_url: 'https://www.bigbasket.com/pd/nutricrunch-oats-honey-400g',
      },
      listing_last_updated: '2026-10-14',
      date_scraped: '2026-12-19T09:25:00.000Z',
      specs: [
        {
          name: 'Net weight',
          value: '400',
          unit: 'g',
          normalized_value: 400,
          normalized_unit: 'g',
          canonical_key: 'weight_g',
          source_url: 'https://www.bigbasket.com/pd/nutricrunch-oats-honey-400g',
          source_type: 'marketplace',
        },
      ],
      ingredients: [
        { name: 'Rolled Oats (52%)', source_url: 'https://world.openfoodfacts.org/product/8901030865279' },
        { name: 'High Fructose Corn Syrup', source_url: 'https://world.openfoodfacts.org/product/8901030865279' },
        { name: 'Palm Oil', source_url: 'https://world.openfoodfacts.org/product/8901030865279' },
        { name: 'Honey (4%)', source_url: 'https://world.openfoodfacts.org/product/8901030865279' },
        { name: 'Almonds', source_url: 'https://world.openfoodfacts.org/product/8901030865279' },
        { name: 'Soy Lecithin', source_url: 'https://world.openfoodfacts.org/product/8901030865279' },
      ],
      allergens: [
        { name: 'Tree nuts (Almonds)', source_url: 'https://world.openfoodfacts.org/product/8901030865279' },
        { name: 'Soy', source_url: 'https://world.openfoodfacts.org/product/8901030865279' },
      ],
      nutrition_facts: [
        { name: 'Energy', value: '445', unit: 'kcal', per_serving: 'per 100 g', source_url: 'https://world.openfoodfacts.org/product/8901030865279' },
        { name: 'Added Sugars', value: '18.5', unit: 'g', per_serving: 'per 100 g', source_url: 'https://world.openfoodfacts.org/product/8901030865279' },
        { name: 'Total Fat', value: '14.2', unit: 'g', per_serving: 'per 100 g', source_url: 'https://world.openfoodfacts.org/product/8901030865279' },
        { name: 'Dietary Fiber', value: '6.8', unit: 'g', per_serving: 'per 100 g', source_url: 'https://world.openfoodfacts.org/product/8901030865279' },
      ],
      certifications: [
        {
          name: 'FSSAI License',
          code_or_number: '10018022007999',
          source_url: 'https://world.openfoodfacts.org/product/8901030865279',
          source_type: 'regulatory',
        },
      ],
      claims: [
        {
          claim_text: 'Sweetened with pure honey',
          claim_type: 'ingredient',
          source_url: 'https://www.bigbasket.com/pd/nutricrunch-oats-honey-400g',
          source_type: 'marketplace',
        },
        {
          claim_text: '100% Natural breakfast choice',
          claim_type: 'other',
          source_url: 'https://www.bigbasket.com/pd/nutricrunch-oats-honey-400g',
          source_type: 'marketplace',
        },
        {
          claim_text: 'Contains almonds & soy allergens disclosed',
          claim_type: 'safety',
          source_url: 'https://world.openfoodfacts.org/product/8901030865279',
          source_type: 'open_food_facts',
        },
      ],
      jargon_terms: ['FSSAI', 'HFCS', 'Added Sugars'],
    },
    verified_claims: [
      {
        claim_text: 'Sweetened with pure honey',
        claim_type: 'ingredient',
        claim_source_url: 'https://www.bigbasket.com/pd/nutricrunch-oats-honey-400g',
        verdict: 'Contradicted',
        severity: 'high',
        could_not_verify: false,
        reasoning:
          'Honey makes up only 4% of ingredients, while High Fructose Corn Syrup is listed second (higher share than honey by weight).',
        evidence_quotes: [
          {
            source_url: 'https://world.openfoodfacts.org/product/8901030865279',
            source_type: 'open_food_facts',
            quote: 'Rolled Oats (52%), High Fructose Corn Syrup, Palm Oil, Honey (4%)...',
          },
        ],
        missing_evidence: [],
      },
      {
        claim_text: 'Contains almonds & soy allergens disclosed',
        claim_type: 'safety',
        claim_source_url: 'https://world.openfoodfacts.org/product/8901030865279',
        verdict: 'Supported',
        severity: 'low',
        could_not_verify: false,
        reasoning: 'Open Food Facts barcode entry explicitly lists both tree nuts (almonds) and soy.',
        evidence_quotes: [],
        missing_evidence: [],
      },
      {
        claim_text: '100% Natural breakfast choice',
        claim_type: 'other',
        claim_source_url: 'https://www.bigbasket.com/pd/nutricrunch-oats-honey-400g',
        verdict: 'Vague',
        severity: 'low',
        could_not_verify: false,
        reasoning: '"100% Natural" lacks a strict enforceable definition here and is weakened by the presence of refined corn syrup.',
        evidence_quotes: [],
        missing_evidence: [],
      },
    ],
    claim_counts: { total: 3, supported: 1, vague: 1, unsupported: 0, contradicted: 1 },
    red_flags: {
      total_flags: 2,
      by_severity: { critical: 0, high: 1, medium: 1, low: 0 },
      safety_flag_count: 1,
      could_not_verify_count: 0,
      uncertainty_notes: [
        'Official brand website was unreachable during sample run; trans-fat value was not shown in retrieved nutrition excerpt.',
      ],
      flags: [
        {
          flag_type: 'safety_watchlist',
          severity: 'medium',
          is_safety_flag: true,
          field: 'ingredients',
          title: 'Watchlist match: High Fructose Corn Syrup',
          message: 'Contains High Fructose Corn Syrup (refined added sugar sweetener), listed ahead of honey (4%).',
          could_not_verify: false,
          source_evidence: [
            {
              source_url: 'https://world.openfoodfacts.org/product/8901030865279',
              source_type: 'open_food_facts',
              value: 'High Fructose Corn Syrup (2nd ingredient)',
              date: '2026-09-05',
            },
          ],
        },
        {
          flag_type: 'claim_contradicted',
          severity: 'high',
          is_safety_flag: false,
          field: 'claim',
          title: '"Sweetened with pure honey" omits HFCS as main sweetener',
          message: 'Honey is 4% while High Fructose Corn Syrup appears before it in descending ingredient order.',
          could_not_verify: false,
          source_evidence: [
            {
              source_url: 'https://www.bigbasket.com/pd/nutricrunch-oats-honey-400g',
              value: 'Sweetened with pure honey',
              date: '2026-10-14',
            },
            {
              source_url: 'https://world.openfoodfacts.org/product/8901030865279',
              value: 'High Fructose Corn Syrup before Honey (4%)',
              date: '2026-09-05',
            },
          ],
        },
      ],
    },
    trust_score: {
      overall_score: 79,
      checklist_version: 'packaged_food-v1.0',
      formula: FORMULA,
      breakdown: {
        completeness_score: { value: 100, weight: 0.35, present: 9, total: 9 },
        claim_support_score: { value: 47, weight: 0.3, status: 'verified' },
        source_agreement_score: {
          value: 85,
          weight: 0.2,
          status: 'cross_checked',
          numeric_conflicts: 0,
          semantic_conflicts: 1,
        },
        freshness_score: { value: 100, weight: 0.15, status: 'fresh', days_since_update: 66 },
        safety_penalty: { value: 0, critical_safety_flags: 0, missing_certifications: 0, max_cap: 30 },
      },
    },
    plain_language: {
      language: 'en',
      what_this_means_for_you:
        'All nine packaged food fields (including FSSAI license, allergens, and shelf life) are present, but the primary sweetener is High Fructose Corn Syrup rather than honey (4%). Check the back nutrition panel for trans fat, which was missing from the online snapshot.',
      top_takeaways: [
        'Ingredients are listed in descending weight — HFCS appearing 2nd means there is more corn syrup than honey (4%).',
        'Contains tree nuts (almonds) and soy.',
      ],
      safety_highlights: [
        'FSSAI license number is disclosed, and allergens are labeled in the barcode record.',
      ],
      jargon_explanations: [
        {
          term: 'HFCS',
          simple_explanation: 'High Fructose Corn Syrup — an industrial liquid sweetener made from corn starch.',
          why_it_matters: 'Contributes directly to added sugar intake even when honey is highlighted on the front.',
        },
        {
          term: 'FSSAI',
          simple_explanation: 'Food Safety and Standards Authority of India license required on packaged food labels.',
          why_it_matters: 'Lets consumers trace the licensed food business operator.',
        },
      ],
    },
    localized: {
      hi: {
        language: 'hi',
        what_this_means_for_you:
          'पैकेज्ड फ़ूड की सभी नौ ज़रूरी जानकारी (FSSAI लाइसेंस, एलर्जेन और शेल्फ लाइफ़ सहित) मौजूद हैं, लेकिन मुख्य मिठास शहद (4%) के बजाय High Fructose Corn Syrup से आती है। पैक के पीछे ट्रांस फ़ैट की मात्रा देखें।',
        top_takeaways: [
          'सामग्री वजन के घटते क्रम में लिखी होती है — HFCS दूसरे नंबर पर है, यानी यह शहद (4%) से ज़्यादा है।',
          'इसमें बादाम (tree nuts) और सोया (soy) एलर्जेन हैं।',
        ],
        safety_highlights: [
          'FSSAI लाइसेंस नंबर उपलब्ध है और एलर्जेन स्पष्ट बताए गए हैं।',
        ],
        jargon_explanations: [
          {
            term: 'HFCS',
            simple_explanation: 'मकई के स्टार्च से बना एक तरल चीनी विकल्प।',
            why_it_matters: 'पैकेट पर शहद लिखा होने पर भी अतिरिक्त शुगर मुख्यतः इसी से आती है।',
          },
          {
            term: 'FSSAI',
            simple_explanation: 'भारत में पैकेज्ड खाद्य उत्पादों के लिए ज़रूरी फ़ूड सेफ्टी लाइसेंस।',
            why_it_matters: 'इससे निर्माता और लाइसेंस की पहचान की जा सकती है।',
          },
        ],
      },
      gu: {
        language: 'gu',
        what_this_means_for_you:
          'પેકેજ્ડ ફૂડની તમામ નવ મુખ્ય વિગતો (FSSAI લાઇસન્સ, એલર્જન અને શેલ્ફ લાઇફ સહિત) ઉપલબ્ધ છે, પરંતુ મુખ્ય મીઠાશ મધ (4%) ના બદલે High Fructose Corn Syrup માંથી આવે છે.',
        top_takeaways: [
          'સામગ્રી વજનના ઉતરતા ક્રમમાં હોય છે — HFCS બીજા ક્રમે છે એટલે કે તે મધ (4%) કરતાં વધુ છે.',
          'બદામ (tree nuts) અને સોયા (soy) એલર્જન ધરાવે છે.',
        ],
        safety_highlights: [
          'FSSAI લાઇસન્સ નંબર અને એલર્જન બંને બારકોડ રેકોર્ડમાં દર્શાવેલ છે.',
        ],
        jargon_explanations: [
          {
            term: 'HFCS',
            simple_explanation: 'મકાઈના સ્ટાર્ચમાંથી બનતું પ્રવાહી મીઠાશનું તત્વ.',
            why_it_matters: 'આગળ મધ લખ્યું હોવા છતાં વધારાની ખાંડ મુખ્યત્વે આમાંથી આવે છે.',
          },
          {
            term: 'FSSAI',
            simple_explanation: 'ભારતમાં પેકેજ્ડ ખોરાક માટે ફરજિયાત ફૂડ સેફ્ટી લાઇસન્સ.',
            why_it_matters: 'ઉત્પાદકની ઓળખ અને નિયમન ચકાસવામાં મદદ કરે છે.',
          },
        ],
      },
    },
  },
};

export const SAMPLE_DISAMBIGUATION: DisambiguationOption[] = [
  {
    id: 'd1',
    sample_id: 'boat-airdopes-141',
    brand: 'boAt',
    model: 'Airdopes 141',
    variant: 'Bold Black (Standard)',
    canonical_name: 'boAt Airdopes 141 TWS Earbuds (Bold Black)',
    category: 'electronics',
    barcode: '8906080054121',
    summary_note: 'Battery conflict (30 hr vs 42 hr) and ENx vs ANC seller mismatch',
  },
  {
    id: 'd2',
    sample_id: 'noise-buds-vs104-max',
    brand: 'Noise',
    model: 'Buds VS104 Max',
    variant: 'Jet Black',
    canonical_name: 'Noise Buds VS104 Max TWS Earbuds (Jet Black)',
    category: 'electronics',
    barcode: '8906129512041',
    summary_note: 'Published BIS CRS R-41208341 and 25 dB ANC verified',
  },
  {
    id: 'd3',
    sample_id: 'dermaglow-spf50',
    brand: 'DermaGlow (Sample)',
    model: 'Matte Shield SPF 50+ PA++++',
    variant: '50 g Gel Tube',
    canonical_name: 'DermaGlow Matte Shield SPF 50+ PA++++ Gel (50 g)',
    category: 'cosmetics',
    barcode: '8904320703218',
    summary_note: '"Paraben-free" claim contradicted by Methylparaben in INCI',
  },
  {
    id: 'd4',
    sample_id: 'pureshield-mineral-spf50',
    brand: 'PureShield (Sample)',
    model: 'Mineral Fluid SPF 50 PA++++',
    variant: '50 ml Bottle',
    canonical_name: 'PureShield Mineral Fluid SPF 50 PA++++ (50 ml)',
    category: 'cosmetics',
    barcode: '8904320709913',
    summary_note: 'Fragrance-free mineral UV filter with disclosed license & PAO',
  },
  {
    id: 'd5',
    sample_id: 'nutricrunch-granola',
    brand: 'NutriCrunch (Sample)',
    model: 'Oats & Honey Granola',
    variant: '400 g Pouch',
    canonical_name: 'NutriCrunch Oats & Honey Granola (400 g)',
    category: 'packaged_food',
    barcode: '8901030865279',
    summary_note: 'FSSAI present; "pure honey" headline weakened by HFCS',
  },
];

export const QUICK_SAMPLES = [
  { label: 'boAt Airdopes 141', sample_id: 'boat-airdopes-141', category: 'electronics' as ProductCategory },
  { label: 'DermaGlow SPF 50+', sample_id: 'dermaglow-spf50', category: 'cosmetics' as ProductCategory },
  { label: 'NutriCrunch Granola', sample_id: 'nutricrunch-granola', category: 'packaged_food' as ProductCategory },
  { label: 'Noise Buds VS104 Max', sample_id: 'noise-buds-vs104-max', category: 'electronics' as ProductCategory },
];

export function localizeProduct(
  product: ProductReportRecord,
  language: SupportedLanguage
): ProductReportRecord {
  const localizedSummary = product.localized?.[language];
  if (localizedSummary) {
    return {
      ...product,
      plain_language: localizedSummary,
    };
  }
  return product;
}

export function buildComparisonPayload(products: ProductReportRecord[]): ComparisonPayload {
  const rows = [
    {
      metric: 'Trust / completeness score (0–100)',
      values: products.map((p) => p.trust_score.overall_score),
    },
    {
      metric: 'Checklist coverage',
      values: products.map(
        (p) =>
          `${p.trust_score.breakdown.completeness_score.value}% (${p.trust_score.breakdown.completeness_score.present}/${p.trust_score.breakdown.completeness_score.total})`
      ),
    },
    {
      metric: 'Claim support score (%)',
      values: products.map((p) => p.trust_score.breakdown.claim_support_score.value),
    },
    {
      metric: 'Source agreement score (%)',
      values: products.map((p) => p.trust_score.breakdown.source_agreement_score.value),
    },
    {
      metric: 'Data freshness score (%)',
      values: products.map((p) => p.trust_score.breakdown.freshness_score.value),
    },
    {
      metric: 'Safety penalty',
      values: products.map((p) => `−${p.trust_score.breakdown.safety_penalty.value}`),
    },
    {
      metric: 'Safety / regulatory flags',
      values: products.map((p) => p.red_flags.safety_flag_count),
    },
    {
      metric: 'Critical / high flags',
      values: products.map(
        (p) => `${p.red_flags.by_severity.critical} critical / ${p.red_flags.by_severity.high} high`
      ),
    },
    {
      metric: 'Claims supported / total',
      values: products.map((p) => `${p.claim_counts.supported}/${p.claim_counts.total}`),
    },
    {
      metric: 'Claims contradicted',
      values: products.map((p) => p.claim_counts.contradicted),
    },
    {
      metric: 'Could not verify',
      values: products.map((p) => p.claim_counts.unsupported),
    },
    {
      metric: 'Sources available',
      values: products.map((p) => p.successful_source_count),
    },
    {
      metric: 'Certifications disclosed',
      values: products.map((p) =>
        p.fact_sheet.certifications.length > 0
          ? p.fact_sheet.certifications
              .map((c) => `${c.name}${c.code_or_number ? ` (${c.code_or_number})` : ''}`)
              .join(', ')
          : 'Not found'
      ),
    },
    {
      metric: 'Warranty',
      values: products.map((p) => p.fact_sheet.warranty.value || 'Not found'),
    },
    {
      metric: 'Expiry / shelf life',
      values: products.map((p) => p.fact_sheet.expiry_or_shelf_life.value || 'Not found'),
    },
  ];

  const ranked = [...products].sort(
    (a, b) => b.trust_score.overall_score - a.trust_score.overall_score
  );
  const topScore = ranked[0].trust_score.overall_score;
  const secondScore = ranked[1]?.trust_score.overall_score ?? topScore;
  const margin = topScore - secondScore;

  const leader =
    margin <= 3
      ? {
          status: 'tie_within_margin' as const,
          margin,
          products: ranked
            .filter((p) => topScore - p.trust_score.overall_score <= 3)
            .map((p) => p.canonical_name),
        }
      : {
          status: 'clear_leader' as const,
          margin,
          products: [ranked[0].canonical_name],
        };

  const keyDifferences = products.map((p) => {
    const missing = p.trust_score.breakdown.completeness_score.total - p.trust_score.breakdown.completeness_score.present;
    return `${p.fact_sheet.brand}: ${p.claim_counts.supported}/${p.claim_counts.total} claims supported, ${p.claim_counts.contradicted} contradicted, ${missing} checklist ${missing === 1 ? 'field' : 'fields'} not found.`;
  });

  const safetyLead =
    products.filter((p) => p.red_flags.safety_flag_count === 0).length > 0
      ? 'Products with zero online safety flags still require checking printed packaging labels for the batch you receive.'
      : 'All selected products carry at least one safety disclosure gap or watchlist match. Review the individual reports before buying.';

  return {
    matrix: {
      columns: products.map((p) => p.canonical_name),
      scoring_formula: FORMULA,
      rows,
    },
    evidence_leader: leader,
    narrative: {
      headline:
        leader.status === 'tie_within_margin'
          ? 'Evidence coverage is within 3 points across top products'
          : `${ranked[0].fact_sheet.brand} shows stronger published evidence coverage`,
      evidence_based_verdict:
        leader.status === 'tie_within_margin'
          ? 'Available online documentation is similar in completeness and conflict count. No overall winner is declared — price and personal fit are excluded from this comparison.'
          : `${ranked[0].canonical_name} leads on documentation completeness and fewer conflicts by ${margin} points. This does not imply better value or guaranteed safety.`,
      key_differences: keyDifferences,
      safety_comparison: safetyLead,
      limitations:
        'Built from sample demonstration snapshots. Price and star ratings are deliberately excluded from scoring.',
    },
  };
}

export function createSingleSampleResponse(
  sampleId: string,
  language: SupportedLanguage = 'en'
): CheckProductResponse | null {
  const raw = SAMPLE_PRODUCTS[sampleId];
  if (!raw) return null;
  const product = localizeProduct(raw, language);
  return {
    status: 'ok',
    request_id: `sample-${sampleId}-${Date.now()}`,
    mode: 'single_product',
    language,
    generated_at: new Date().toISOString(),
    fact_sheet: product.fact_sheet,
    red_flag_report: product.red_flags,
    plain_language: product.plain_language,
    trust_score: product.trust_score,
    verified_claims: product.verified_claims,
    source_health: product.source_health,
    products: [product],
    comparison: null,
    methodology: METHODOLOGY,
    is_sample: true,
  };
}

export function createComparisonSampleResponse(
  sampleIds: string[],
  language: SupportedLanguage = 'en'
): CheckProductResponse {
  const products = sampleIds
    .slice(0, 3)
    .map((id, idx) => {
      const found = SAMPLE_PRODUCTS[id];
      if (!found) return null;
      return { ...localizeProduct(found, language), product_index: idx };
    })
    .filter((p): p is ProductReportRecord => p !== null);

  return {
    status: 'ok',
    request_id: `sample-compare-${Date.now()}`,
    mode: 'comparison',
    language,
    generated_at: new Date().toISOString(),
    fact_sheet: null,
    red_flag_report: null,
    plain_language: null,
    trust_score: null,
    verified_claims: null,
    source_health: null,
    products,
    comparison: products.length >= 2 ? buildComparisonPayload(products) : null,
    methodology: METHODOLOGY,
    is_sample: true,
  };
}
