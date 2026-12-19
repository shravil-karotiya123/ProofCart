const fs = require('fs');
const path = require('path');

const wf = JSON.parse(fs.readFileSync(path.join(__dirname, 'product_truth_checker.json'), 'utf8'));
const byName = new Map(wf.nodes.map(n => [n.name, n]));

// Build reverse subnode map for validate_node_config
const subnodesByParent = new Map();
for (const [src, typesObj] of Object.entries(wf.connections)) {
  const srcNode = byName.get(src);
  for (const [connType, branches] of Object.entries(typesObj)) {
    if (!connType.startsWith('ai_')) continue;
    for (const targets of branches) {
      for (const t of targets) {
        if (!subnodesByParent.has(t.node)) subnodesByParent.set(t.node, {});
        const slot = connType === 'ai_languageModel' ? 'model' : (connType === 'ai_outputParser' ? 'outputParser' : connType);
        subnodesByParent.get(t.node)[slot] = { type: srcNode.type, version: srcNode.typeVersion };
      }
    }
  }
}

const valNodes = wf.nodes.map(n => {
  const entry = {
    name: n.name,
    type: n.type,
    typeVersion: n.typeVersion,
    parameters: n.parameters,
  };
  if (subnodesByParent.has(n.name)) {
    entry.subnodes = subnodesByParent.get(n.name);
  }
  return entry;
});

fs.writeFileSync(path.join(__dirname, 'validate_payload.json'), JSON.stringify({ nodes: valNodes }));
console.log('Compact workflow bytes:', JSON.stringify(wf).length);
console.log('Pretty workflow bytes:', JSON.stringify(wf, null, 2).length);

// --- Runtime simulation of ALL Code nodes + validator IIFE ---
const runCode = (nodeName, inputItems, nodeOutputs) => {
  const n = byName.get(nodeName);
  const $input = { all: () => inputItems, first: () => inputItems[0] };
  const $ = (target) => {
    if (!(target in nodeOutputs)) throw new Error(`Node "${target}" hasn't been executed`);
    const arr = nodeOutputs[target];
    return { all: () => arr, first: () => arr[0], item: arr[0] };
  };
  const fn = new Function('$input', '$', '$now', 'DateTime', '$execution', n.parameters.jsCode);
  return fn($input, $, {}, {}, { id: 'exec-123' });
};

const evalExpr = (expr, $json, nodeOutputs) => {
  const inner = expr.slice(3, -2);
  const $ = (target) => {
    if (!(target in nodeOutputs)) throw new Error(`Node "${target}" hasn't been executed`);
    const arr = nodeOutputs[target];
    return { all: () => arr, first: () => arr[0], item: arr[0] };
  };
  const fn = new Function('$json', '$', '$now', 'DateTime', '$execution', `return (${inner});`);
  return fn($json, $, {}, {}, { id: 'exec-123' });
};

const assert = (cond, msg) => { if (!cond) throw new Error('ASSERT FAIL: ' + msg); };

// Test A: Invalid payload -> valid: false
const badOut = { 'Receive Product Check': [{ json: { body: {} } }] };
const badValExpr = byName.get('Validate Request Payload').parameters.assignments.assignments[0].value;
const badVal = evalExpr(badValExpr, {}, badOut);
assert(badVal.valid === false && badVal.validationError.includes('Provide one of'), 'Bad payload should fail');

// Test B: Single product invalid URL
const badUrl = evalExpr(badValExpr, {}, { 'Receive Product Check': [{ json: { body: { url: 'ftp://bad' } } }] });
assert(badUrl.valid === false, 'ftp url should fail');

// Test C: Comparison request with mixed URL + text + Hindi
const compBody = {
  products: [
    { url: 'https://www.amazon.in/boAt-Airdopes-141-Bluetooth/dp/B09ABC1234?utm_source=test&tag=xyz', category: 'electronics' },
    { product: 'Noise Buds VS104', category: 'electronics' },
  ],
  language: 'hi',
};
const state = { 'Receive Product Check': [{ json: { body: compBody } }] };
const valRes = evalExpr(badValExpr, {}, state);
assert(valRes.valid === true, 'Comparison payload should be valid: ' + valRes.validationError);
state['Validate Request Payload'] = [{ json: { validation: valRes } }];

const expanded = runCode('Expand Product Inputs', state['Validate Request Payload'], state);
assert(expanded.length === 2, 'Expected 2 expanded products');
assert(expanded[0].json.input_type === 'url' && !expanded[0].json.clean_input.includes('utm_source'), 'URL tracking params should be stripped');
assert(expanded[1].json.input_type === 'text', 'Second item should be text');
state['Expand Product Inputs'] = expanded;

// Simulate Firecrawl URL failure on product 0 (should fall back to slug hint!)
state['Scrape Submitted URL'] = [{ json: { error: { message: 'timeout' } } }];
// Lookup Barcode API NOT executed!
const seeds = runCode('Prepare Seed Context', [], state);
assert(seeds.length === 2, 'Expected 2 seeds');
assert(seeds[0].json.seed_source_status === 'url_scrape_failed' && seeds[0].json.seed_text.includes('boAt Airdopes 141'), 'Slug fallback failed: ' + seeds[0].json.seed_text);
state['Prepare Seed Context'] = seeds;

state['Resolve Product Identity'] = [
  { json: { output: { brand: 'boAt', model: 'Airdopes 141', variant: '', canonical_name: 'boAt Airdopes 141', category: 'electronics', search_query: 'boAt Airdopes 141', manufacturer_query: 'boAt Airdopes 141 official specs', review_query: 'boAt Airdopes 141 review', resolution_confidence: 0.9 } } },
  { json: { output: { brand: 'Noise', model: 'Buds VS104', variant: '', canonical_name: 'Noise Buds VS104', category: 'electronics', search_query: 'Noise Buds VS104', manufacturer_query: 'Noise Buds VS104 official specs', review_query: 'Noise Buds VS104 review', resolution_confidence: 0.92 } } },
];
const normRes = runCode('Normalize Resolved Product', [], state);
assert(normRes.length === 2 && normRes[0].json.brand === 'boAt', 'Normalize resolved failed');
state['Normalize Resolved Product'] = normRes;

state['Fetch Marketplace Search (SerpAPI)'] = [
  { json: { organic_results: [{ title: 'boAt Airdopes 141', link: 'https://www.amazon.in/dp/B09', snippet: '42H playback, ₹1,299' }] } },
  { json: { error: '429 Too Many Requests' } },
];
state['Fetch Open Food Facts'] = [{ json: { count: 0, products: [] } }, { json: { count: 0, products: [] } }];
state['Fetch Open Beauty Facts'] = [{ json: { count: 0, products: [] } }, { json: { count: 0, products: [] } }];
state['Fetch Manufacturer & Reg Search (SerpAPI)'] = [
  { json: { organic_results: [{ title: 'boAt Official', link: 'https://www.boat-lifestyle.com/products/airdopes-141', snippet: '30 hours battery playback, 1 year warranty' }] } },
  { json: { organic_results: [{ title: 'Noise Official', link: 'https://www.gonoise.com/products/buds-vs104', snippet: '45H playtime, IPX5, 1 year warranty' }] } },
];
state['Fetch Community Reviews (SerpAPI)'] = [
  { json: { organic_results: [{ title: 'Reddit review', link: 'https://www.reddit.com/r/headphones/1', snippet: 'Actual battery ~28h' }] } },
  { json: { organic_results: [] } },
];
state['Fetch Price Comparison (SerpAPI)'] = [
  {
    json: {
      shopping_results: [
        { source: 'Flipkart', title: 'boAt Airdopes 141', price: '₹1,499', extracted_price: 1499, link: 'https://www.flipkart.com/boat-141', serpapi_product_api_link: 'https://serpapi.com/internal' },
        { source: 'Amazon.in', title: 'boAt Airdopes 141', price: '₹1,199', extracted_price: 1199, link: 'https://www.amazon.in/dp/B09', rating: 4.1, reviews: 12000 },
        { source: 'Amazon.in', title: 'boAt Airdopes 141', price: '₹1,199', extracted_price: 1199, link: 'https://www.amazon.in/dp/B09' },
        { source: 'Croma', title: 'boAt Airdopes 141', price: '₹1,299', extracted_price: 1299, product_link: 'https://www.croma.com/boat-141' },
      ],
    },
  },
  { json: { shopping_results: [] } },
];

const bundles = runCode('Build Source Bundle', [], state);
assert(bundles.length === 2, 'Expected 2 bundles');
assert(bundles[0].json.canonical_page_url.includes('boat-lifestyle.com'), 'Expected official URL picked');
assert(bundles[1].json.source_health.serpapi_marketplace.status === 'failed', 'String error should be marked failed');
assert(bundles[0].json.source_health.open_food_facts.status === 'not_applicable', 'OFF should be not_applicable for electronics');
assert(bundles[0].json.source_health.serpapi_shopping.status === 'ok' && bundles[0].json.price_comparison.length === 3, 'Shopping dedupe failed');
assert(bundles[0].json.price_comparison[0].store === 'Amazon.in' && bundles[0].json.price_comparison[2].store === 'Flipkart', 'Shopping sort low->high failed');
assert(bundles[0].json.price_comparison.every(o => !String(o.link).includes('serpapi.com')), 'Internal SerpAPI link must never leak');
state['Build Source Bundle'] = bundles;

state['Scrape Canonical Page (Firecrawl)'] = [
  { json: { data: { markdown: '# boAt Airdopes 141\n30 hours playback, IPX4', metadata: { title: 'boAt Airdopes 141' } } } },
  { json: { error: { message: '404' } } },
];
const prepExt = runCode('Prepare Extraction Input', [], state);
assert(prepExt[0].json.evidence_text.includes('firecrawl_canonical_page') || prepExt[0].json.source_health.firecrawl_canonical_page.status === 'ok', 'Firecrawl markdown should be attached');
state['Prepare Extraction Input'] = prepExt;

state['Extract Structured Facts'] = [
  {
    json: {
      output: {
        brand: 'boAt', model: 'Airdopes 141', variant: '', category: 'electronics', seller: 'Amazon',
        price_observations: [{ amount: 1299, currency: 'INR', raw: '₹1,299', source_url: 'https://www.amazon.in/dp/B09', source_type: 'marketplace' }, { amount: 2299, currency: 'INR', raw: '₹2,299', source_url: 'https://www.boat-lifestyle.com/x', source_type: 'manufacturer' }],
        manufacturer_info: { name: 'Imagine Marketing Ltd', address_or_country: 'India', source_url: 'https://www.boat-lifestyle.com/x' },
        warranty: { value: '1 year', months: 12, source_url: 'https://www.boat-lifestyle.com/x' },
        expiry_or_shelf_life: { value: '', source_url: '' },
        listing_last_updated: '2024-01-10',
        specs: [
          { name: 'Battery playback', value: '42 hours', unit: 'hours', raw_text: '42H', source_url: 'https://www.amazon.in/dp/B09', source_type: 'marketplace' },
          { name: 'Battery playback', value: '30 hours', unit: 'hours', raw_text: '30H', source_url: 'https://www.boat-lifestyle.com/x', source_type: 'manufacturer' },
          { name: 'Battery capacity', value: '0.4 Ah', unit: 'Ah', raw_text: '0.4 Ah', source_url: 'https://www.boat-lifestyle.com/x', source_type: 'manufacturer' },
          { name: 'Water resistance', value: 'IPX4', unit: '', raw_text: 'IPX4', source_url: 'https://www.boat-lifestyle.com/x', source_type: 'manufacturer' },
        ],
        ingredients: [], allergens: [], nutrition_facts: [], certifications: [],
        claims: [{ claim_text: '42H Nonstop Playback', claim_type: 'performance', source_url: 'https://www.amazon.in/dp/B09', source_type: 'marketplace' }],
        jargon_terms: ['IPX4', 'ENx'],
      },
    },
  },
  {
    json: {
      output: {
        brand: 'Noise', model: 'Buds VS104', variant: '', category: 'electronics', seller: 'Noise',
        price_observations: [{ amount: 1199, currency: 'INR', raw: '$15', source_url: 'https://www.gonoise.com/x', source_type: 'manufacturer' }],
        manufacturer_info: { name: 'Nexxbase Marketing', address_or_country: 'India', source_url: 'https://www.gonoise.com/x' },
        warranty: { value: '1 year', months: 12, source_url: 'https://www.gonoise.com/x' },
        expiry_or_shelf_life: { value: '', source_url: '' },
        listing_last_updated: '2026-11-01',
        specs: [{ name: 'Playtime', value: '45 hours', unit: 'hours', raw_text: '45H', source_url: 'https://www.gonoise.com/x', source_type: 'manufacturer' }],
        ingredients: [], allergens: [], nutrition_facts: [],
        certifications: [{ name: 'BIS', code_or_number: 'R-412345', source_url: 'https://www.gonoise.com/x', source_type: 'manufacturer' }],
        claims: [],
        jargon_terms: ['IPX5'],
      },
    },
  },
];
const normGaps = runCode('Normalize Units & Check Gaps', [], state);
assert(normGaps[0].json.numeric_conflict_count === 1, 'Should detect 42h vs 30h battery conflict');
assert(normGaps[0].json.fact_sheet.specs.find(s => s.canonical_key === 'battery_mah')?.normalized_value === 400, '0.4 Ah should normalize to 400 mAh');
assert(normGaps[0].json.deterministic_flags[0].is_safety_flag === true, 'Safety flag (missing BIS) should be sorted first');
assert(normGaps[0].json.freshness_stats.status === 'outdated', '2024 date should be outdated');
state['Normalize Units & Check Gaps'] = normGaps;

state['Detect Semantic Conflicts'] = [
  { json: { output: { semantic_conflicts: [], uncertainty_notes: ['Could not verify BIS registration number'] } } },
  { json: { output: { semantic_conflicts: [], uncertainty_notes: [] } } },
];
const expClaims = runCode('Expand Claims for Verification', [], state);
assert(expClaims.length === 2, 'Expected 1 real claim + 1 sentinel for product 2');
assert(expClaims[0].json.skip_verification === false && expClaims[1].json.skip_verification === true, 'Sentinel check failed');
state['Expand Claims for Verification'] = expClaims;

state['Verify Product Claims'] = [
  { json: { output: { verified_claims: [{ claim_index: 0, claim_text: '42H Nonstop Playback', verdict: 'Contradicted', severity: 'high', could_not_verify: false, reasoning: 'Manufacturer states 30 hours.', evidence_quotes: [{ source_url: 'https://www.boat-lifestyle.com/x', source_type: 'manufacturer', quote: '30H' }], missing_evidence: [] }] } } },
];
const agg = runCode('Aggregate Flags & Score', [], state);
assert(agg[0].json.claim_counts.contradicted === 1, 'Should record 1 contradicted claim');
assert(agg[1].json.claim_counts.total === 0, 'Product 2 should have 0 claims');
assert(agg[1].json.trust_score.overall_score > agg[0].json.trust_score.overall_score, 'Noise should score higher on evidence than conflicting boAt');
state['Aggregate Flags & Score'] = agg;

state['Generate Plain-Language Summary'] = [
  { json: { output: { language: 'hi', what_this_means_for_you: 'सारांश 1', jargon_explanations: [], top_takeaways: [], safety_highlights: [] } } },
  { json: { output: { language: 'hi', what_this_means_for_you: 'सारांश 2', jargon_explanations: [], top_takeaways: [], safety_highlights: [] } } },
];
const matrix = runCode('Build Comparison Matrix', [], state);
assert(matrix[0].json.mode === 'comparison' && matrix[0].json.evidence_leader.products[0] === 'Noise Buds VS104', 'Comparison leader wrong');
state['Build Comparison Matrix'] = matrix;

state['Generate Comparison Narrative'] = [
  { json: { output: { headline: 'Comparison', evidence_based_verdict: 'Noise leads on evidence.', key_differences: [], safety_comparison: 'BIS present vs missing', limitations: '1 source failed.' } } },
];
const finalReport = runCode('Assemble Final Report', [], state);
assert(finalReport[0].json.status === 'ok' && finalReport[0].json.comparison.narrative.headline === 'Comparison', 'Final report assembly failed');

// Test D: Verify $ currency parsing fix on an item with empty currency and "$15" raw
const usdCheck = runCode('Normalize Units & Check Gaps', [], {
  ...state,
  'Extract Structured Facts': [
    { json: { output: { ...state['Extract Structured Facts'][1].json.output, price_observations: [{ raw: '$15', source_url: 'https://x.com', source_type: 'marketplace' }] } } },
    state['Extract Structured Facts'][1],
  ],
});
assert(usdCheck[0].json.fact_sheet.price_observations[0].normalized_currency === 'USD', 'USD regex failed!');

// Test E: Respond 5xx error mapping expressions
const r5xx = byName.get('Respond 5xx Pipeline Error');
const code504 = evalExpr(r5xx.parameters.options.responseCode, { error: { message: 'Request timed out' } }, state);
const code503 = evalExpr(r5xx.parameters.options.responseCode, { error: { message: '429 rate limit exceeded' } }, state);
const code502 = evalExpr(r5xx.parameters.options.responseCode, { error: { message: 'OpenAI API error' } }, state);
const code500 = evalExpr(r5xx.parameters.options.responseCode, { error: { message: 'boom' } }, state);
assert(code504 === 504 && code503 === 503 && code502 === 502 && code500 === 500, '5xx status mapping wrong');

// Test F: Static UI feature routes (all 4 functions + invalid feature check)
const sampleProdA = {
  canonical_name: 'boAt Airdopes 141 TWS Earbuds (Bold Black)',
  category: 'electronics',
  fact_sheet: {
    brand: 'boAt',
    model: 'Airdopes 141',
    variant: 'Bold Black',
    price_observations: [
      { amount: 1099, normalized_amount: 1099, raw: '₹1,099', source_url: 'https://www.amazon.in/dp/B094H74N8R', source_type: 'marketplace' },
      { amount: 1499, normalized_amount: 1499, raw: '₹1,499', source_url: 'https://www.flipkart.com/boat-airdopes-141', source_type: 'marketplace' },
    ],
    manufacturer_info: { name: 'Imagine Marketing Ltd', source_url: 'https://www.boat-lifestyle.com/products/airdopes-141' },
    warranty: { value: '1 year domestic warranty', source_url: 'https://www.boat-lifestyle.com/products/airdopes-141' },
    expiry_or_shelf_life: { value: '', source_url: '' },
    specs: [
      { name: 'Total playback (Amazon)', value: '42', unit: 'hours', normalized_value: 42, normalized_unit: 'hours', canonical_key: 'battery_hours', source_url: 'https://www.amazon.in/dp/B094H74N8R', source_type: 'marketplace' },
      { name: 'Total playback (Flipkart)', value: '30', unit: 'hours', normalized_value: 30, normalized_unit: 'hours', canonical_key: 'battery_hours', source_url: 'https://www.flipkart.com/boat-airdopes-141', source_type: 'marketplace' },
    ],
    ingredients: [],
    allergens: [],
    nutrition_facts: [],
    certifications: [],
    claims: [
      { claim_text: 'Unverified ultra-fast charge claim', claim_type: 'performance', source_url: 'https://www.amazon.in/dp/B094H74N8R', source_type: 'marketplace' },
    ],
  },
  verified_claims: [
    { claim_text: 'IPX4 splash resistant', claim_type: 'performance', claim_source_url: 'https://www.amazon.in/dp/B094H74N8R', verdict: 'Supported', severity: 'low', could_not_verify: false, reasoning: 'Confirmed', evidence_quotes: [], missing_evidence: [] },
    { claim_text: 'ANC blocks ambient noise', claim_type: 'performance', claim_source_url: 'https://www.flipkart.com/boat-airdopes-141', verdict: 'Contradicted', severity: 'high', could_not_verify: false, reasoning: 'ENx only', evidence_quotes: [], missing_evidence: [] },
  ],
  red_flags: {
    flags: [
      { flag_type: 'missing_info', severity: 'low', is_safety_flag: false, field: 'case_mah', message: 'Missing mAh', could_not_verify: true, source_evidence: [] },
      { flag_type: 'safety_missing_info', severity: 'critical', is_safety_flag: true, field: 'certifications', message: 'Missing BIS', could_not_verify: true, source_evidence: [] },
    ],
    uncertainty_notes: [],
  },
  source_health: { serpapi_marketplace: { status: 'ok', count: 2, error: null } },
  trust_score: {
    overall_score: 56,
    breakdown: {
      completeness_score: { value: 88, weight: 0.35, present: 7, total: 8 },
      claim_support_score: { value: 25, weight: 0.30, status: 'verified' },
      source_agreement_score: { value: 50, weight: 0.20, status: 'cross_checked', numeric_conflicts: 1, semantic_conflicts: 1 },
      freshness_score: { value: 100, weight: 0.15, status: 'fresh', days_since_update: 10 },
      safety_penalty: { value: 10, critical_safety_flags: 1, missing_certifications: 1, max_cap: 30 },
    },
  },
  plain_language: { language: 'en', what_this_means_for_you: 'Sample summary', jargon_explanations: [], top_takeaways: [], safety_highlights: [] },
  localized: { hi: { language: 'hi', what_this_means_for_you: 'हिंदी सारांश', jargon_explanations: [], top_takeaways: [], safety_highlights: [] } },
};
const sampleProdB = {
  ...sampleProdA,
  canonical_name: 'Noise Buds VS104 Max TWS Earbuds',
  fact_sheet: { ...sampleProdA.fact_sheet, brand: 'Noise', model: 'Buds VS104 Max', certifications: [{ name: 'BIS CRS', code_or_number: 'R-41208341', source_url: 'https://www.gonoise.com/x', source_type: 'regulatory' }] },
  red_flags: { flags: [], uncertainty_notes: [] },
  verified_claims: [{ claim_text: '25 dB ANC', claim_type: 'performance', claim_source_url: 'https://www.gonoise.com/x', verdict: 'Supported', severity: 'low', could_not_verify: false, reasoning: 'Confirmed', evidence_quotes: [], missing_evidence: [] }],
  trust_score: {
    overall_score: 91,
    breakdown: {
      completeness_score: { value: 100, weight: 0.35, present: 8, total: 8 },
      claim_support_score: { value: 100, weight: 0.30, status: 'verified' },
      source_agreement_score: { value: 100, weight: 0.20, status: 'cross_checked', numeric_conflicts: 0, semantic_conflicts: 0 },
      freshness_score: { value: 100, weight: 0.15, status: 'fresh', days_since_update: 5 },
      safety_penalty: { value: 0, critical_safety_flags: 0, missing_certifications: 0, max_cap: 30 },
    },
  },
};

const badFeat = evalExpr(badValExpr, {}, { 'Receive Product Check': [{ json: { body: { feature: 'unknown_fn', static_product: sampleProdA } } }] });
assert(badFeat.valid === false && badFeat.isStaticFeature === true, 'Invalid feature should fail validation');

const badCompare = evalExpr(badValExpr, {}, { 'Receive Product Check': [{ json: { body: { feature: 'evidence_compare', static_products: [sampleProdA] } } }] });
assert(badCompare.valid === false, 'evidence_compare with 1 product should fail validation');

// 1. conflict_alerts
const cfState = { 'Receive Product Check': [{ json: { body: { feature: 'conflict_alerts', language: 'hi', static_product: sampleProdA } } }] };
const cfVal = evalExpr(badValExpr, {}, cfState);
assert(cfVal.valid === true && cfVal.isStaticFeature === true && cfVal.feature === 'conflict_alerts', 'conflict_alerts validation failed');
cfState['Validate Request Payload'] = [{ json: { validation: cfVal } }];
const cfRes = runCode('Process Static Feature Audit', [], cfState)[0].json;
assert(cfRes.feature_executed === 'conflict_alerts' && cfRes.execution_source === 'n8n_static_data', 'conflict_alerts metadata wrong');
assert(cfRes.red_flag_report.flags[0].is_safety_flag === true, 'Safety flag must sort first');
assert(cfRes.red_flag_report.flags.some(f => f.flag_type === 'numeric_conflict'), 'Should auto-detect battery_hours conflict');
assert(cfRes.red_flag_report.flags.some(f => f.flag_type === 'price_variance'), 'Should auto-detect price variance');
assert(cfRes.plain_language.language === 'hi', 'Should localize static plain_language to hi');

// 2. evidence_compare
const ecState = { 'Receive Product Check': [{ json: { body: { feature: 'evidence_compare', language: 'en', static_products: [sampleProdA, sampleProdB] } } }] };
const ecVal = evalExpr(badValExpr, {}, ecState);
assert(ecVal.valid === true && ecVal.isStaticFeature === true && ecVal.feature === 'evidence_compare', 'evidence_compare validation failed');
ecState['Validate Request Payload'] = [{ json: { validation: ecVal } }];
const ecRes = runCode('Process Static Feature Audit', [], ecState)[0].json;
assert(ecRes.mode === 'comparison' && ecRes.comparison.matrix.rows.length === 15, 'evidence_compare matrix rows mismatch');
assert(ecRes.comparison.evidence_leader.products[0].includes('Noise'), 'evidence_compare leader mismatch');

// 3. claim_verifier
const cvState = { 'Receive Product Check': [{ json: { body: { feature: 'claim_verifier', language: 'en', static_product: sampleProdA } } }] };
const cvVal = evalExpr(badValExpr, {}, cvState);
cvState['Validate Request Payload'] = [{ json: { validation: cvVal } }];
const cvRes = runCode('Process Static Feature Audit', [], cvState)[0].json;
assert(cvRes.verified_claims.length === 3, 'claim_verifier should include unverified fact_sheet claim');
assert(cvRes.verified_claims[0].verdict === 'Contradicted', 'claim_verifier should sort Contradicted first');

// 4. source_fact_sheet
const sfState = { 'Receive Product Check': [{ json: { body: { feature: 'source_fact_sheet', language: 'en', static_product: sampleProdA } } }] };
const sfVal = evalExpr(badValExpr, {}, sfState);
sfState['Validate Request Payload'] = [{ json: { validation: sfVal } }];
const sfRes = runCode('Process Static Feature Audit', [], sfState)[0].json;
assert(sfRes.products[0].sources_catalog.length >= 2 && sfRes.products[0].sources_catalog[0].id === 'S1', 'source_fact_sheet catalog normalization failed');

console.log('ALL RUNTIME SIMULATIONS PASSED (LIVE + 4 STATIC FEATURES)!');
console.log('Sample boAt score breakdown:', JSON.stringify(agg[0].json.trust_score));
console.log('Sample Noise score breakdown:', JSON.stringify(agg[1].json.trust_score));
console.log('Static conflict_alerts summary:', JSON.stringify(cfRes.feature_summary));
console.log('Static evidence_compare summary:', JSON.stringify(ecRes.feature_summary));
console.log('Static claim_verifier summary:', JSON.stringify(cvRes.feature_summary));
console.log('Static source_fact_sheet summary:', JSON.stringify(sfRes.feature_summary));

// Test G: Product image upload validation, binary expansion, and Gemini Vision seed context
const fakeB64 = 'A'.repeat(200);
const imgState = {
  'Receive Product Check': [{ json: { body: { image_base64: `data:image/png;base64,${fakeB64}`, image_mime: 'image/png', product_hint: 'Maggi noodles', category: 'auto', language: 'en' } } }],
};
const imgVal = evalExpr(badValExpr, {}, imgState);
assert(imgVal.valid === true && imgVal.isStaticFeature === false, 'Image payload should validate');
imgState['Validate Request Payload'] = [{ json: { validation: imgVal } }];
const imgExpanded = runCode('Expand Product Inputs', [], imgState);
assert(imgExpanded.length === 1 && imgExpanded[0].json.input_type === 'image', 'Expected input_type=image');
assert(imgExpanded[0].binary?.data?.data === fakeB64 && imgExpanded[0].binary?.data?.mimeType === 'image/png', 'Expected clean binary data slot');
assert(!JSON.stringify(imgExpanded[0].json).includes(fakeB64), 'Base64 must stay out of $json');
imgState['Expand Product Inputs'] = imgExpanded;
imgState['Analyze Product Image'] = [{ json: { text: 'Brand: Maggi. Product: 2-Minute Masala Noodles. FSSAI visible.' } }];
const imgSeeds = runCode('Prepare Seed Context', [], imgState);
assert(imgSeeds[0].json.seed_source_status === 'image_analyzed', 'Expected image_analyzed status');
assert(imgSeeds[0].json.vision_summary.includes('Maggi') && imgSeeds[0].json.seed_text.includes('User hint: Maggi noodles'), 'Expected vision summary + hint in seed_text');
console.log('IMAGE SCAN & PRICE COMPARISON SIMULATIONS PASSED!');
