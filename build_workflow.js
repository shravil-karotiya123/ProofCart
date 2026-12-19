const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const uuid = () => crypto.randomUUID();

// Deterministic layout helpers (x increases by 240 per stage; parallel branches differ in y by 160)
const X_STEP = 240;
const Y_CENTER = 320;

const nodes = [];
const connections = {};

function addNode({ name, type, typeVersion, position, parameters, credentials, onError, retryOnFail, maxTries, waitBetweenTries, notes, webhookId, executeOnce }) {
  const node = {
    id: uuid(),
    name,
    type,
    typeVersion,
    position,
    parameters,
  };
  if (webhookId) node.webhookId = webhookId;
  if (credentials) node.credentials = credentials;
  if (onError) node.onError = onError;
  if (retryOnFail !== undefined) node.retryOnFail = retryOnFail;
  if (maxTries !== undefined) node.maxTries = maxTries;
  if (waitBetweenTries !== undefined) node.waitBetweenTries = waitBetweenTries;
  if (executeOnce !== undefined) node.executeOnce = executeOnce;
  if (notes) node.notes = notes;
  nodes.push(node);
  return name;
}

function connect(sourceName, targetName, connType = 'main', sourceIndex = 0, targetIndex = 0) {
  if (!connections[sourceName]) connections[sourceName] = {};
  if (!connections[sourceName][connType]) connections[sourceName][connType] = [];
  while (connections[sourceName][connType].length <= sourceIndex) {
    connections[sourceName][connType].push([]);
  }
  connections[sourceName][connType][sourceIndex].push({
    node: targetName,
    type: connType,
    index: targetIndex,
  });
}

const RETRY_PROMPT = [
  'Instructions:',
  '--------------',
  '{instructions}',
  '--------------',
  'Completion:',
  '--------------',
  '{completion}',
  '--------------',
  '',
  'Above, the Completion did not satisfy the constraints given in the Instructions.',
  'Error:',
  '--------------',
  '{error}',
  '--------------',
  '',
  'Please try again. Only respond with valid raw JSON matching the schema.',
  'DO NOT wrap the output in a markdown code block. DO NOT add prose before or after.',
].join('\n');

const GEMINI_CRED = {
  googlePalmApi: {
    id: 'REPLACE_ME',
    name: 'Google Gemini account',
  },
};

const SERPAPI_CRED = {
  httpQueryAuth: {
    id: 'REPLACE_ME',
    name: 'SerpAPI Key',
  },
};

const FIRECRAWL_CRED = {
  httpBearerAuth: {
    id: 'REPLACE_ME',
    name: 'Firecrawl Bearer Auth',
  },
};

function makeParser(name, position, schema) {
  return addNode({
    name,
    type: '@n8n/n8n-nodes-langchain.outputParserStructured',
    typeVersion: 1.2,
    position,
    parameters: {
      schemaType: 'manual',
      inputSchema: JSON.stringify(schema),
      autoFix: true,
      customizeRetryPrompt: true,
      prompt: RETRY_PROMPT,
    },
  });
}

function makeChain(name, position, systemMessage, userPrompt, notes) {
  return addNode({
    name,
    type: '@n8n/n8n-nodes-langchain.chainLlm',
    typeVersion: 1.5,
    position,
    parameters: {
      promptType: 'define',
      text: userPrompt,
      hasOutputParser: true,
      messages: {
        messageValues: [
          {
            type: 'SystemMessagePromptTemplate',
            message: systemMessage,
          },
        ],
      },
    },
    onError: 'continueErrorOutput',
    retryOnFail: true,
    maxTries: 2,
    waitBetweenTries: 2000,
    notes,
  });
}

// ============================================================================
// STICKY NOTE (Stage 0: Guide & Credentials)
// ============================================================================
addNode({
  name: 'Workflow Guide',
  type: 'n8n-nodes-base.stickyNote',
  typeVersion: 1,
  position: [0, -160],
  parameters: {
    content: [
      '## AI-Powered Product Truth Checker (Full 8-Stage Pipeline)',
      'Receives POST `/check-product` with a product name, URL, barcode, or `products` array (1-3 items for side-by-side comparison), plus optional `category` (`auto` | `electronics` | `cosmetics` | `packaged_food`) and `language` (`en` | `hi` | `gu`).',
      '',
      '**Pipeline:** Input Validation -> Input Resolution (URL/Barcode/Text) -> 5-Source Parallel Collection + Firecrawl v2 Scrape -> Structured Extraction & Unit Normalization -> Category Gap, Numeric/Semantic Conflict & Freshness Detection -> Per-Claim Verification (Supported / Unsupported / Contradicted / Vague) -> Plain-Language Jargon & Translation -> Transparent Trust Score & Fair Comparison Matrix -> JSON Response.',
      '',
      '**Credentials to configure (attach in each node before activating):**',
      '1. **Google Gemini** (`googlePalmApi`, or n8n Cloud Gateway credits) — on `Gemini Model (Deterministic)` & `Gemini Model (Narrative)` (`models/gemini-3.1-flash-lite`)',
      '2. **SerpAPI Key** (`httpQueryAuth`, Name=`api_key`, Value=your SerpAPI key) — on all 3 SerpAPI nodes',
      '3. **Firecrawl Bearer Auth** (`httpBearerAuth`, Token=your rotated Firecrawl API key) — on `Scrape Submitted URL` & `Scrape Canonical Page (Firecrawl)` (`https://api.firecrawl.dev/v2/scrape`)',
      '*(Open Food Facts & Open Beauty Facts are free APIs and require no credentials.)*',
    ].join('\n'),
    width: 960,
    height: 336,
    color: 7,
  },
});

// ============================================================================
// STAGE 1: INPUT & PRODUCT RESOLUTION
// ============================================================================
const webhook = addNode({
  name: 'Receive Product Check',
  type: 'n8n-nodes-base.webhook',
  typeVersion: 2,
  position: [0, Y_CENTER],
  webhookId: uuid(),
  parameters: {
    multipleMethods: false,
    httpMethod: 'POST',
    path: 'check-product',
    authentication: 'none',
    responseMode: 'responseNode',
    options: {
      allowedOrigins: '*',
    },
  },
  notes: 'Accepts single product ({ product | url | barcode, category?, language? }) or comparison ({ products: [...], category?, language? }).',
});

const validatorExpression = `={{ (() => {
  const body = $('Receive Product Check').item.json.body ?? {};
  const REQUIRED_SCHEMA = {
    type: "object",
    description: "Provide either product, url, barcode, OR a products array (1-3 entries).",
    properties: {
      product: { type: "string", description: "Product name text, e.g. 'Boat Airdopes 141'" },
      url: { type: "string", description: "Direct http/https product page URL" },
      barcode: { type: "string", description: "6-14 digit EAN/UPC barcode string" },
      products: { type: "array", description: "1 to 3 product strings or { product, url, barcode, category } objects for fair comparison" },
      category: { type: "string", enum: ["auto", "electronics", "cosmetics", "packaged_food"], description: "Optional product category checklist" },
      language: { type: "string", enum: ["en", "hi", "gu"], description: "Optional plain-language output locale (default: en)" }
    }
  };
  const errors = [];
  const details = {};
  const allowedCategories = ["auto", "electronics", "cosmetics", "packaged_food"];
  const allowedLanguages = ["en", "hi", "gu"];

  const hasSingleProduct = typeof body.product === "string" && body.product.trim().length >= 2;
  const hasSingleUrl = typeof body.url === "string" && /^https?:\\/\\/\\S+/i.test(body.url.trim());
  const hasSingleBarcode = (typeof body.barcode === "string" || typeof body.barcode === "number") && /^\\d{6,14}$/.test(String(body.barcode).trim());
  const hasProductsArray = Array.isArray(body.products) && body.products.length > 0;

  if (!hasSingleProduct && !hasSingleUrl && !hasSingleBarcode && !hasProductsArray) {
    errors.push('Provide one of: "product" (string, min 2 chars), "url" (http/https URL), "barcode" (6-14 digits), or "products" (non-empty array, max 3).');
    details.input = "Missing valid product identifier";
  }

  if (body.url !== undefined && !hasSingleUrl) {
    errors.push('Field "url" must be a valid http:// or https:// URL.');
    details.url = "Invalid URL format";
  }

  if (body.barcode !== undefined && !hasSingleBarcode) {
    errors.push('Field "barcode" must be 6-14 numeric digits.');
    details.barcode = "Invalid barcode format";
  }

  if (body.products !== undefined) {
    if (!Array.isArray(body.products) || body.products.length === 0) {
      errors.push('Field "products" must be a non-empty array.');
      details.products = "Must contain 1 to 3 items";
    } else if (body.products.length > 3) {
      errors.push('Field "products" supports at most 3 products per comparison request.');
      details.products = "Maximum 3 products exceeded";
    } else {
      body.products.forEach((entry, idx) => {
        if (typeof entry === "string") {
          if (entry.trim().length < 2) {
            errors.push('products[' + idx + '] must be at least 2 characters.');
            details['products[' + idx + ']'] = "Too short";
          }
        } else if (entry && typeof entry === "object") {
          const okP = typeof entry.product === "string" && entry.product.trim().length >= 2;
          const okU = typeof entry.url === "string" && /^https?:\\/\\/\\S+/i.test(entry.url.trim());
          const okB = (typeof entry.barcode === "string" || typeof entry.barcode === "number") && /^\\d{6,14}$/.test(String(entry.barcode).trim());
          if (!okP && !okU && !okB) {
            errors.push('products[' + idx + '] must include a valid "product", "url", or "barcode".');
            details['products[' + idx + ']'] = "Missing valid identifier";
          }
          if (entry.category !== undefined && allowedCategories.indexOf(String(entry.category).toLowerCase()) === -1) {
            errors.push('products[' + idx + '].category must be one of: ' + allowedCategories.join(", "));
            details['products[' + idx + '].category'] = "Unsupported category";
          }
        } else {
          errors.push('products[' + idx + '] must be a string or object.');
          details['products[' + idx + ']'] = "Invalid item type";
        }
      });
    }
  }

  if (body.category !== undefined && allowedCategories.indexOf(String(body.category).toLowerCase()) === -1) {
    errors.push('Field "category" must be one of: ' + allowedCategories.join(", ") + '.');
    details.category = "Unsupported category";
  }

  if (body.language !== undefined && allowedLanguages.indexOf(String(body.language).toLowerCase()) === -1) {
    errors.push('Field "language" must be one of: ' + allowedLanguages.join(", ") + '.');
    details.language = "Unsupported language";
  }

  if (errors.length > 0) {
    return {
      valid: false,
      validationError: "Validation failed (" + errors.length + " issue(s)): " + errors.join(" | "),
      details,
      requiredSchema: REQUIRED_SCHEMA,
      requestId: $execution.id
    };
  }

  return {
    valid: true,
    validationError: null,
    details: {},
    requiredSchema: REQUIRED_SCHEMA,
    requestId: $execution.id
  };
})() }}`;

const validatePayload = addNode({
  name: 'Validate Request Payload',
  type: 'n8n-nodes-base.set',
  typeVersion: 3.4,
  position: [X_STEP, Y_CENTER],
  parameters: {
    mode: 'manual',
    assignments: {
      assignments: [
        {
          id: uuid(),
          name: 'validation',
          value: validatorExpression,
          type: 'object',
        },
      ],
    },
    includeOtherFields: false,
    options: {
      ignoreConversionErrors: false,
      dotNotation: true,
    },
  },
  notes: 'Set IIFE schema validator pattern. Emits { valid, validationError, details, requiredSchema, requestId }.',
});

const ifValid = addNode({
  name: 'Is Request Valid?',
  type: 'n8n-nodes-base.if',
  typeVersion: 2,
  position: [X_STEP * 2, Y_CENTER],
  parameters: {
    conditions: {
      options: {
        caseSensitive: true,
        leftValue: '',
        typeValidation: 'strict',
      },
      conditions: [
        {
          id: uuid(),
          leftValue: "={{ $('Validate Request Payload').item.json.validation.valid }}",
          rightValue: true,
          operator: {
            type: 'boolean',
            operation: 'equals',
          },
        },
      ],
      combinator: 'and',
    },
    options: {
      ignoreCase: true,
      looseTypeValidation: false,
    },
  },
});

const respond400 = addNode({
  name: 'Respond 400 Validation Error',
  type: 'n8n-nodes-base.respondToWebhook',
  typeVersion: 1.1,
  position: [X_STEP * 3, Y_CENTER + 220],
  parameters: {
    respondWith: 'json',
    responseBody: `={{ { error: "validation_error", message: $('Validate Request Payload').item.json.validation.validationError, details: $('Validate Request Payload').item.json.validation.details, request_schema: $('Validate Request Payload').item.json.validation.requiredSchema, request_id: $('Validate Request Payload').item.json.validation.requestId } }}`,
    options: {
      responseCode: 400,
      responseHeaders: {
        entries: [
          { name: 'Content-Type', value: 'application/json' },
          { name: 'Access-Control-Allow-Origin', value: '*' },
        ],
      },
    },
  },
});

const expandInputsCode = `const body = $('Receive Product Check').first().json.body ?? {};
const validation = $('Validate Request Payload').first().json.validation ?? {};
const defaultCategory = String(body.category || 'auto').toLowerCase();
const language = String(body.language || 'en').toLowerCase();
const requestId = validation.requestId || String(Date.now());

function stripTrackingParams(rawUrl) {
  try {
    const u = new URL(rawUrl);
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'tag', 'gclid', 'fbclid'].forEach(k => u.searchParams.delete(k));
    return u.toString();
  } catch (e) {
    return rawUrl.trim();
  }
}

function extractUrlHint(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const parts = u.pathname.split('/').filter(Boolean)
      .filter(p => !/^(dp|gp|product|p|pd|itm|ref=.*)$/i.test(p) && !/^B0[A-Z0-9]{8}$/i.test(p));
    return parts.join(' ').replace(/[-_]+/g, ' ').replace(/\\s+/g, ' ').trim().slice(0, 140);
  } catch (e) {
    return '';
  }
}

function normalizeEntry(entry, idx, total) {
  let raw = '';
  let inputType = 'text';
  let requestedCategory = defaultCategory;

  if (typeof entry === 'string') {
    raw = entry.trim();
  } else if (entry && typeof entry === 'object') {
    if (entry.url) raw = String(entry.url).trim();
    else if (entry.barcode !== undefined && entry.barcode !== null) raw = String(entry.barcode).trim();
    else raw = String(entry.product || '').trim();
    if (entry.category) requestedCategory = String(entry.category).toLowerCase();
  }

  let cleanInput = raw.replace(/\\s+/g, ' ').trim();
  let urlSlugHint = '';
  if (/^https?:\\/\\/\\S+/i.test(cleanInput)) {
    inputType = 'url';
    cleanInput = stripTrackingParams(cleanInput);
    urlSlugHint = extractUrlHint(cleanInput);
  } else if (/^\\d{6,14}$/.test(cleanInput)) {
    inputType = 'barcode';
  } else {
    inputType = 'text';
    cleanInput = cleanInput.replace(/[^\\w\\s.+&/'-]/g, ' ').replace(/\\s+/g, ' ').trim();
  }

  return {
    json: {
      product_index: idx,
      total_products: total,
      is_comparison: total > 1,
      input_type: inputType,
      raw_input: raw,
      clean_input: cleanInput,
      url_slug_hint: urlSlugHint,
      requested_category: requestedCategory,
      language,
      request_id: requestId,
    },
  };
}

const rawList = Array.isArray(body.products) && body.products.length > 0
  ? body.products.slice(0, 3)
  : [body.url ? { url: body.url } : (body.barcode !== undefined ? { barcode: body.barcode } : { product: body.product })];

return rawList.map((entry, idx) => normalizeEntry(entry, idx, rawList.length));`;

const expandInputs = addNode({
  name: 'Expand Product Inputs',
  type: 'n8n-nodes-base.code',
  typeVersion: 2,
  position: [X_STEP * 3, Y_CENTER],
  parameters: {
    mode: 'runOnceForAllItems',
    language: 'javaScript',
    jsCode: expandInputsCode,
  },
  notes: 'Normalizes single or up to 3 comparison inputs, detects input_type (url/barcode/text), strips tracking query params.',
});

const switchInput = addNode({
  name: 'Route by Input Type',
  type: 'n8n-nodes-base.switch',
  typeVersion: 3,
  position: [X_STEP * 4, Y_CENTER],
  parameters: {
    mode: 'rules',
    rules: {
      values: [
        {
          renameOutput: true,
          outputKey: 'URL',
          conditions: {
            options: { caseSensitive: false, leftValue: '', typeValidation: 'strict' },
            conditions: [
              {
                id: uuid(),
                leftValue: '={{ $json.input_type }}',
                rightValue: 'url',
                operator: { type: 'string', operation: 'equals' },
              },
            ],
            combinator: 'and',
          },
        },
        {
          renameOutput: true,
          outputKey: 'Barcode',
          conditions: {
            options: { caseSensitive: false, leftValue: '', typeValidation: 'strict' },
            conditions: [
              {
                id: uuid(),
                leftValue: '={{ $json.input_type }}',
                rightValue: 'barcode',
                operator: { type: 'string', operation: 'equals' },
              },
            ],
            combinator: 'and',
          },
        },
        {
          renameOutput: true,
          outputKey: 'Text',
          conditions: {
            options: { caseSensitive: false, leftValue: '', typeValidation: 'strict' },
            conditions: [
              {
                id: uuid(),
                leftValue: '={{ $json.input_type }}',
                rightValue: 'text',
                operator: { type: 'string', operation: 'equals' },
              },
            ],
            combinator: 'and',
          },
        },
      ],
    },
    options: {
      fallbackOutput: 'extra',
      renameFallbackOutput: 'Other',
      ignoreCase: true,
      looseTypeValidation: false,
      allMatchingOutputs: false,
    },
  },
});

const scrapeSubmittedUrl = addNode({
  name: 'Scrape Submitted URL',
  type: 'n8n-nodes-base.httpRequest',
  typeVersion: 4.2,
  position: [X_STEP * 5, Y_CENTER - 160],
  credentials: FIRECRAWL_CRED,
  parameters: {
    method: 'POST',
    url: 'https://api.firecrawl.dev/v2/scrape',
    authentication: 'genericCredentialType',
    genericAuthType: 'httpBearerAuth',
    sendBody: true,
    contentType: 'json',
    specifyBody: 'json',
    jsonBody: '={{ { url: $json.clean_input, formats: ["markdown"], onlyMainContent: true } }}',
    options: {
      timeout: 15000,
    },
  },
  onError: 'continueRegularOutput',
  retryOnFail: true,
  maxTries: 2,
  waitBetweenTries: 2000,
  notes: 'Scrapes user-supplied product URL via Firecrawl. Falls back to URL slug hint if scrape fails.',
});

const lookupBarcode = addNode({
  name: 'Lookup Barcode API',
  type: 'n8n-nodes-base.httpRequest',
  typeVersion: 4.2,
  position: [X_STEP * 5, Y_CENTER],
  parameters: {
    method: 'GET',
    url: '={{ "https://world.openfoodfacts.org/api/v2/product/" + encodeURIComponent($json.clean_input) + ".json" }}',
    authentication: 'none',
    options: {
      timeout: 10000,
    },
  },
  onError: 'continueRegularOutput',
  retryOnFail: true,
  maxTries: 2,
  waitBetweenTries: 1500,
  notes: 'Free Open Food Facts barcode lookup (no credentials needed).',
});

const mergeResolved = addNode({
  name: 'Merge Resolved Inputs',
  type: 'n8n-nodes-base.merge',
  typeVersion: 3,
  position: [X_STEP * 6, Y_CENTER],
  parameters: {
    mode: 'append',
    numberInputs: 4,
  },
});

const prepareSeedCode = `const allInputs = $('Expand Product Inputs').all().map(i => i.json);
const urlInputs = allInputs.filter(i => i.input_type === 'url');
const barcodeInputs = allInputs.filter(i => i.input_type === 'barcode');

let urlResponses = [];
try {
  urlResponses = $('Scrape Submitted URL').all().map(i => i.json);
} catch (e) {
  urlResponses = [];
}

let barcodeResponses = [];
try {
  barcodeResponses = $('Lookup Barcode API').all().map(i => i.json);
} catch (e) {
  barcodeResponses = [];
}

const seedByIndex = new Map();

for (const inp of allInputs) {
  seedByIndex.set(inp.product_index, {
    ...inp,
    seed_text: inp.clean_input,
    seed_url: inp.input_type === 'url' ? inp.clean_input : '',
    seed_barcode: inp.input_type === 'barcode' ? inp.clean_input : '',
    seed_markdown: '',
    seed_source_status: inp.input_type === 'text' ? 'direct_text' : 'pending',
    barcode_product: null,
  });
}

urlInputs.forEach((inp, idx) => {
  const resp = urlResponses[idx] || {};
  const target = seedByIndex.get(inp.product_index);
  if (!target) return;
  if (resp.error || !resp.data) {
    target.seed_source_status = 'url_scrape_failed';
    target.seed_text = inp.url_slug_hint || inp.clean_input;
  } else {
    const title = resp.data?.metadata?.title || '';
    const md = String(resp.data?.markdown || '').slice(0, 6000);
    target.seed_source_status = 'url_scraped';
    target.seed_markdown = md;
    target.seed_text = [title, inp.url_slug_hint, md.slice(0, 800)].filter(Boolean).join('\\n');
  }
});

barcodeInputs.forEach((inp, idx) => {
  const resp = barcodeResponses[idx] || {};
  const target = seedByIndex.get(inp.product_index);
  if (!target) return;
  if (resp.error || resp.status !== 1 || !resp.product) {
    target.seed_source_status = resp.error ? 'barcode_lookup_failed' : 'barcode_not_found';
    target.seed_text = 'barcode ' + inp.clean_input;
  } else {
    const p = resp.product;
    target.seed_source_status = 'barcode_found';
    target.barcode_product = {
      product_name: p.product_name || '',
      brands: p.brands || '',
      categories: p.categories || '',
      quantity: p.quantity || '',
      ingredients_text: p.ingredients_text || '',
      allergens_tags: Array.isArray(p.allergens_tags) ? p.allergens_tags : [],
      labels: p.labels || '',
      nutriments: p.nutriments || {},
      last_modified_t: p.last_modified_t || null,
      url: p.url || ('https://world.openfoodfacts.org/product/' + inp.clean_input),
    };
    target.seed_text = [p.brands, p.product_name, p.quantity, p.categories].filter(Boolean).join(' ').trim() || ('barcode ' + inp.clean_input);
  }
});

return Array.from(seedByIndex.values())
  .sort((a, b) => a.product_index - b.product_index)
  .map(json => ({ json }));`;

const prepareSeed = addNode({
  name: 'Prepare Seed Context',
  type: 'n8n-nodes-base.code',
  typeVersion: 2,
  position: [X_STEP * 7, Y_CENTER],
  parameters: {
    mode: 'runOnceForAllItems',
    language: 'javaScript',
    jsCode: prepareSeedCode,
  },
  notes: 'Pairs URL/barcode API responses deterministically back to product_index, even in mixed comparison requests.',
});

const identitySchema = {
  type: 'object',
  properties: {
    brand: { type: 'string' },
    model: { type: 'string' },
    variant: { type: 'string' },
    canonical_name: { type: 'string' },
    category: { type: 'string', enum: ['electronics', 'cosmetics', 'packaged_food'] },
    search_query: { type: 'string' },
    manufacturer_query: { type: 'string' },
    review_query: { type: 'string' },
    resolution_confidence: { type: 'number', minimum: 0, maximum: 1 },
  },
  required: [
    'brand',
    'model',
    'variant',
    'canonical_name',
    'category',
    'search_query',
    'manufacturer_query',
    'review_query',
    'resolution_confidence',
  ],
};

const identityParser = makeParser('Identity Output Parser', [X_STEP * 8, Y_CENTER + 180], identitySchema);

const resolveIdentity = makeChain(
  'Resolve Product Identity',
  [X_STEP * 8, Y_CENTER],
  'You normalize messy product names, URLs, or barcode records into a canonical product identity for India consumer verification. Never invent model details not implied by the input. If requested_category is not "auto", keep that exact category. Choose the closest category from: electronics, cosmetics, packaged_food. Respond with raw JSON only matching the schema — no markdown fences, no prose. Use empty string "" for unknown fields.',
  `={{ "Input type: " + $json.input_type + "\\nRequested category: " + $json.requested_category + "\\nSeed text:\\n" + $json.seed_text + ($json.seed_url ? "\\nURL: " + $json.seed_url : "") + ($json.seed_barcode ? "\\nBarcode: " + $json.seed_barcode : "") + "\\n\\nBuild concise search queries:\\n- search_query: brand + model + variant for Amazon/Flipkart marketplace specs and price\\n- manufacturer_query: official brand site specifications warranty BIS/FSSAI/CDSCO certifications\\n- review_query: brand + model review GSMArena RTINGS reddit youtube" }}`,
  'Cleans messy input (e.g. "boat airdopes 141 black") into brand, model, variant, category, and 3 targeted search queries.'
);

const normalizeResolvedCode = `const seeds = $('Prepare Seed Context').all().map(i => i.json);
const resolved = $('Resolve Product Identity').all().map(i => i.json);

return seeds.map((seed, idx) => {
  const out = resolved[idx]?.output ?? resolved[idx] ?? {};
  const validCategories = ['electronics', 'cosmetics', 'packaged_food'];
  const requested = seed.requested_category;
  const resolvedCat = validCategories.includes(out.category) ? out.category : 'electronics';
  const category = (requested && requested !== 'auto' && validCategories.includes(requested)) ? requested : resolvedCat;
  const canonical = String(out.canonical_name || seed.seed_text || seed.clean_input).trim();

  return {
    json: {
      ...seed,
      brand: String(out.brand || '').trim(),
      model: String(out.model || '').trim(),
      variant: String(out.variant || '').trim(),
      canonical_name: canonical,
      category,
      search_query: String(out.search_query || (canonical + ' price specifications')).trim(),
      manufacturer_query: String(out.manufacturer_query || (canonical + ' official specifications warranty certifications')).trim(),
      review_query: String(out.review_query || (canonical + ' review reddit')).trim(),
      resolution_confidence: typeof out.resolution_confidence === 'number' ? out.resolution_confidence : 0.5,
    },
  };
});`;

const normalizeResolved = addNode({
  name: 'Normalize Resolved Product',
  type: 'n8n-nodes-base.code',
  typeVersion: 2,
  position: [X_STEP * 9, Y_CENTER],
  parameters: {
    mode: 'runOnceForAllItems',
    language: 'javaScript',
    jsCode: normalizeResolvedCode,
  },
  notes: 'Re-attaches original product_index and seed data to LLM output before parallel collection.',
});

// ============================================================================
// STAGE 2: MULTI-SOURCE DATA COLLECTION (5 Parallel Branches)
// ============================================================================
const fetchMarketplace = addNode({
  name: 'Fetch Marketplace Search (SerpAPI)',
  type: 'n8n-nodes-base.httpRequest',
  typeVersion: 4.2,
  position: [X_STEP * 10, Y_CENTER - 320],
  credentials: SERPAPI_CRED,
  parameters: {
    method: 'GET',
    url: 'https://serpapi.com/search.json',
    authentication: 'genericCredentialType',
    genericAuthType: 'httpQueryAuth',
    sendQuery: true,
    specifyQuery: 'keypair',
    queryParameters: {
      parameters: [
        { name: 'engine', value: 'google' },
        { name: 'q', value: '={{ $json.search_query + " amazon flipkart price specs" }}' },
        { name: 'num', value: '8' },
        { name: 'gl', value: 'in' },
        { name: 'hl', value: 'en' },
      ],
    },
    options: { timeout: 12000 },
  },
  onError: 'continueRegularOutput',
  retryOnFail: true,
  maxTries: 2,
  waitBetweenTries: 2000,
});

const fetchOFF = addNode({
  name: 'Fetch Open Food Facts',
  type: 'n8n-nodes-base.httpRequest',
  typeVersion: 4.2,
  position: [X_STEP * 10, Y_CENTER - 160],
  parameters: {
    method: 'GET',
    url: 'https://world.openfoodfacts.org/cgi/search.pl',
    authentication: 'none',
    sendQuery: true,
    specifyQuery: 'keypair',
    queryParameters: {
      parameters: [
        { name: 'search_terms', value: '={{ $json.canonical_name }}' },
        { name: 'search_simple', value: '1' },
        { name: 'action', value: 'process' },
        { name: 'json', value: '1' },
        { name: 'page_size', value: '3' },
      ],
    },
    options: { timeout: 12000 },
  },
  onError: 'continueRegularOutput',
  retryOnFail: true,
  maxTries: 2,
  waitBetweenTries: 2000,
});

const fetchOBF = addNode({
  name: 'Fetch Open Beauty Facts',
  type: 'n8n-nodes-base.httpRequest',
  typeVersion: 4.2,
  position: [X_STEP * 10, Y_CENTER],
  parameters: {
    method: 'GET',
    url: 'https://world.openbeautyfacts.org/cgi/search.pl',
    authentication: 'none',
    sendQuery: true,
    specifyQuery: 'keypair',
    queryParameters: {
      parameters: [
        { name: 'search_terms', value: '={{ $json.canonical_name }}' },
        { name: 'search_simple', value: '1' },
        { name: 'action', value: 'process' },
        { name: 'json', value: '1' },
        { name: 'page_size', value: '3' },
      ],
    },
    options: { timeout: 12000 },
  },
  onError: 'continueRegularOutput',
  retryOnFail: true,
  maxTries: 2,
  waitBetweenTries: 2000,
});

const fetchManufacturer = addNode({
  name: 'Fetch Manufacturer & Reg Search (SerpAPI)',
  type: 'n8n-nodes-base.httpRequest',
  typeVersion: 4.2,
  position: [X_STEP * 10, Y_CENTER + 160],
  credentials: SERPAPI_CRED,
  parameters: {
    method: 'GET',
    url: 'https://serpapi.com/search.json',
    authentication: 'genericCredentialType',
    genericAuthType: 'httpQueryAuth',
    sendQuery: true,
    specifyQuery: 'keypair',
    queryParameters: {
      parameters: [
        { name: 'engine', value: 'google' },
        { name: 'q', value: '={{ $json.manufacturer_query }}' },
        { name: 'num', value: '6' },
        { name: 'gl', value: 'in' },
        { name: 'hl', value: 'en' },
      ],
    },
    options: { timeout: 12000 },
  },
  onError: 'continueRegularOutput',
  retryOnFail: true,
  maxTries: 2,
  waitBetweenTries: 2000,
});

const fetchReviews = addNode({
  name: 'Fetch Community Reviews (SerpAPI)',
  type: 'n8n-nodes-base.httpRequest',
  typeVersion: 4.2,
  position: [X_STEP * 10, Y_CENTER + 320],
  credentials: SERPAPI_CRED,
  parameters: {
    method: 'GET',
    url: 'https://serpapi.com/search.json',
    authentication: 'genericCredentialType',
    genericAuthType: 'httpQueryAuth',
    sendQuery: true,
    specifyQuery: 'keypair',
    queryParameters: {
      parameters: [
        { name: 'engine', value: 'google' },
        { name: 'q', value: '={{ $json.review_query }}' },
        { name: 'num', value: '6' },
        { name: 'gl', value: 'in' },
        { name: 'hl', value: 'en' },
      ],
    },
    options: { timeout: 12000 },
  },
  onError: 'continueRegularOutput',
  retryOnFail: true,
  maxTries: 2,
  waitBetweenTries: 2000,
});

const mergeSources = addNode({
  name: 'Merge Collected Sources',
  type: 'n8n-nodes-base.merge',
  typeVersion: 3,
  position: [X_STEP * 11, Y_CENTER],
  parameters: {
    mode: 'append',
    numberInputs: 5,
  },
});

const buildSourceBundleCode = `const products = $('Normalize Resolved Product').all().map(i => i.json);
const scrapedAt = new Date().toISOString();

function safeAll(nodeName) {
  try {
    return $(nodeName).all().map(i => i.json);
  } catch (e) {
    return [];
  }
}

const marketRes = safeAll('Fetch Marketplace Search (SerpAPI)');
const offRes = safeAll('Fetch Open Food Facts');
const obfRes = safeAll('Fetch Open Beauty Facts');
const mfgRes = safeAll('Fetch Manufacturer & Reg Search (SerpAPI)');
const revRes = safeAll('Fetch Community Reviews (SerpAPI)');

function tokenize(text) {
  return String(text || '').toLowerCase().split(/[^a-z0-9]+/).filter(t => t.length >= 2);
}

function isOpenDbMatch(candidate, product) {
  const cTokens = new Set(tokenize((candidate.brands || '') + ' ' + (candidate.product_name || '')));
  const pTokens = tokenize(product.brand + ' ' + product.model + ' ' + product.canonical_name);
  if (pTokens.length === 0) return false;
  let hits = 0;
  for (const t of new Set(pTokens)) {
    if (cTokens.has(t)) hits += 1;
  }
  return hits >= Math.min(2, pTokens.length);
}

function pickHost(rawUrl) {
  try { return new URL(rawUrl).hostname.replace(/^www\\./i, '').toLowerCase(); }
  catch (e) { return ''; }
}

function classifySerpSource(rawUrl, fallbackType) {
  const h = pickHost(rawUrl);
  if (/amazon\\.|flipkart\\.|nykaa\\.|myntra\\.|meesho\\.|bigbasket\\.|blinkit\\.|croma\\.|reliancedigital\\./.test(h)) return 'marketplace';
  if (/gsmarena\\.|rtings\\.|wirecutter\\.|gadgets360\\.|91mobiles\\./.test(h)) return 'review_site';
  if (/reddit\\.|youtube\\.|youtu\\.be/.test(h)) return 'community_review';
  if (/bis\\.gov\\.in|fssai\\.gov\\.in|cdsco\\.gov\\.in|cosmeticinfo|ewg\\.org/.test(h)) return 'regulatory';
  return fallbackType;
}

function mapOrganic(resp, sourceKey, fallbackType) {
  if (!resp || resp.error) return { status: 'failed', error: (typeof resp?.error === 'string' ? resp.error : resp?.error?.message) || 'Request failed', entries: [] };
  const organic = Array.isArray(resp.organic_results) ? resp.organic_results : [];
  if (organic.length === 0) return { status: 'no_match', error: null, entries: [] };
  const entries = organic.slice(0, 6).map(r => ({
    source_key: sourceKey,
    source_type: classifySerpSource(r.link, fallbackType),
    title: r.title || '',
    url: r.link || '',
    snippet: r.snippet || '',
    date: r.date || '',
    price_hint: r.rich_snippet?.top?.detected_extensions?.price || '',
    scraped_at: scrapedAt,
  }));
  return { status: 'ok', error: null, entries };
}

function mapOpenDb(resp, sourceKey, sourceType, product, relevantCategory) {
  if (product.category !== relevantCategory && product.seed_source_status !== 'barcode_found') {
    return { status: 'not_applicable', error: null, entries: [] };
  }
  if (!resp || resp.error) {
    const rawErr = (typeof resp?.error === 'string' ? resp.error : resp?.error?.message) || 'Request failed';
    return { status: 'failed', error: rawErr.replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ').trim().slice(0, 240), entries: [] };
  }
  const list = Array.isArray(resp.products) ? resp.products : [];
  const matched = list.filter(item => isOpenDbMatch(item, product));
  if (matched.length === 0) return { status: 'no_match', error: null, entries: [] };
  const entries = matched.slice(0, 2).map(p => ({
    source_key: sourceKey,
    source_type: sourceType,
    title: [p.brands, p.product_name].filter(Boolean).join(' - '),
    url: p.url || '',
    snippet: [
      p.quantity ? 'Quantity: ' + p.quantity : '',
      p.ingredients_text ? 'Ingredients: ' + p.ingredients_text.slice(0, 1200) : '',
      Array.isArray(p.allergens_tags) && p.allergens_tags.length ? 'Allergens: ' + p.allergens_tags.join(', ') : '',
      p.labels ? 'Labels/Certs: ' + p.labels : '',
      p.nutriments && Object.keys(p.nutriments).length ? 'Nutriments: ' + JSON.stringify(p.nutriments).slice(0, 600) : '',
      p.nutrition_grades ? 'Nutri-Score: ' + p.nutrition_grades : '',
    ].filter(Boolean).join(' | '),
    date: p.last_modified_t ? new Date(p.last_modified_t * 1000).toISOString() : '',
    scraped_at: scrapedAt,
  }));
  return { status: 'ok', error: null, entries };
}

return products.map((product, idx) => {
  const sources = [];
  const sourceHealth = {};

  if (product.seed_markdown) {
    sources.push({
      source_key: 'submitted_url',
      source_type: classifySerpSource(product.seed_url, 'manufacturer'),
      title: 'Submitted Product URL',
      url: product.seed_url,
      snippet: product.seed_markdown.slice(0, 5000),
      date: '',
      scraped_at: scrapedAt,
    });
    sourceHealth.submitted_url = { status: 'ok', count: 1 };
  }

  if (product.barcode_product) {
    const bp = product.barcode_product;
    sources.push({
      source_key: 'barcode_open_food_facts',
      source_type: 'open_food_facts',
      title: [bp.brands, bp.product_name].filter(Boolean).join(' - '),
      url: bp.url,
      snippet: [
        bp.quantity ? 'Quantity: ' + bp.quantity : '',
        bp.ingredients_text ? 'Ingredients: ' + bp.ingredients_text.slice(0, 1200) : '',
        bp.allergens_tags?.length ? 'Allergens: ' + bp.allergens_tags.join(', ') : '',
        bp.labels ? 'Labels: ' + bp.labels : '',
        bp.nutriments && Object.keys(bp.nutriments).length ? 'Nutriments: ' + JSON.stringify(bp.nutriments).slice(0, 600) : '',
      ].filter(Boolean).join(' | '),
      date: bp.last_modified_t ? new Date(bp.last_modified_t * 1000).toISOString() : '',
      scraped_at: scrapedAt,
    });
    sourceHealth.barcode_open_food_facts = { status: 'ok', count: 1 };
  }

  const mkt = mapOrganic(marketRes[idx], 'serpapi_marketplace', 'marketplace');
  sourceHealth.serpapi_marketplace = { status: mkt.status, count: mkt.entries.length, error: mkt.error };
  sources.push(...mkt.entries);

  const off = mapOpenDb(offRes[idx], 'open_food_facts', 'open_food_facts', product, 'packaged_food');
  sourceHealth.open_food_facts = { status: off.status, count: off.entries.length, error: off.error };
  sources.push(...off.entries);

  const obf = mapOpenDb(obfRes[idx], 'open_beauty_facts', 'open_beauty_facts', product, 'cosmetics');
  sourceHealth.open_beauty_facts = { status: obf.status, count: obf.entries.length, error: obf.error };
  sources.push(...obf.entries);

  const mfg = mapOrganic(mfgRes[idx], 'serpapi_manufacturer_reg', 'manufacturer');
  sourceHealth.serpapi_manufacturer_reg = { status: mfg.status, count: mfg.entries.length, error: mfg.error };
  sources.push(...mfg.entries);

  const rev = mapOrganic(revRes[idx], 'serpapi_reviews', 'review_site');
  sourceHealth.serpapi_reviews = { status: rev.status, count: rev.entries.length, error: rev.error };
  sources.push(...rev.entries);

  const brandToken = tokenize(product.brand)[0] || '';
  let canonicalUrl = '';
  if (!product.seed_markdown) {
    const mfgHit = mfg.entries.find(e => e.url && brandToken && pickHost(e.url).includes(brandToken));
    const anyMfg = mfg.entries.find(e => e.url && !/youtube\\.|reddit\\./.test(pickHost(e.url)));
    const anyMkt = mkt.entries.find(e => e.url && /amazon\\.|flipkart\\.|nykaa\\./.test(pickHost(e.url)));
    canonicalUrl = (mfgHit || anyMfg || anyMkt)?.url || '';
  }

  return {
    json: {
      ...product,
      date_scraped: scrapedAt,
      sources,
      source_health: sourceHealth,
      successful_source_count: Object.values(sourceHealth).filter(s => s.status === 'ok').length,
      canonical_page_url: canonicalUrl,
    },
  };
});`;

const buildSourceBundle = addNode({
  name: 'Build Source Bundle',
  type: 'n8n-nodes-base.code',
  typeVersion: 2,
  position: [X_STEP * 12, Y_CENTER],
  parameters: {
    mode: 'runOnceForAllItems',
    language: 'javaScript',
    jsCode: buildSourceBundleCode,
  },
  notes: 'Tags every collected source snippet with source_type, URL, and timestamp; filters irrelevant Open Food/Beauty Facts matches.',
});

const hasCanonicalUrl = addNode({
  name: 'Has Canonical URL?',
  type: 'n8n-nodes-base.if',
  typeVersion: 2,
  position: [X_STEP * 13, Y_CENTER],
  parameters: {
    conditions: {
      options: { caseSensitive: false, leftValue: '', typeValidation: 'strict' },
      conditions: [
        {
          id: uuid(),
          leftValue: '={{ $json.canonical_page_url }}',
          rightValue: '',
          operator: { type: 'string', operation: 'notEmpty' },
        },
      ],
      combinator: 'and',
    },
    options: { ignoreCase: true, looseTypeValidation: false },
  },
});

const scrapeCanonical = addNode({
  name: 'Scrape Canonical Page (Firecrawl)',
  type: 'n8n-nodes-base.httpRequest',
  typeVersion: 4.2,
  position: [X_STEP * 14, Y_CENTER - 100],
  credentials: FIRECRAWL_CRED,
  parameters: {
    method: 'POST',
    url: 'https://api.firecrawl.dev/v2/scrape',
    authentication: 'genericCredentialType',
    genericAuthType: 'httpBearerAuth',
    sendBody: true,
    contentType: 'json',
    specifyBody: 'json',
    jsonBody: '={{ { url: $json.canonical_page_url, formats: ["markdown"], onlyMainContent: true } }}',
    options: { timeout: 15000 },
  },
  onError: 'continueRegularOutput',
  retryOnFail: true,
  maxTries: 2,
  waitBetweenTries: 2000,
  notes: 'Fetches full manufacturer or marketplace product page markdown when Stage 1 did not already scrape it.',
});

const mergePageScrape = addNode({
  name: 'Merge Page Scrape',
  type: 'n8n-nodes-base.merge',
  typeVersion: 3,
  position: [X_STEP * 15, Y_CENTER],
  parameters: {
    mode: 'append',
    numberInputs: 2,
  },
});

// ============================================================================
// STAGE 3: EXTRACTION & NORMALIZATION
// ============================================================================
const prepExtractionCode = `const bundles = $('Build Source Bundle').all().map(i => i.json);

let scrapeItems = [];
try {
  scrapeItems = $('Scrape Canonical Page (Firecrawl)').all().map(i => i.json);
} catch (e) {
  scrapeItems = [];
}

const urlBundles = bundles.filter(b => Boolean(b.canonical_page_url));
const markdownByProductIndex = new Map();
urlBundles.forEach((b, idx) => {
  const resp = scrapeItems[idx] || {};
  if (!resp.error && resp.data?.markdown) {
    markdownByProductIndex.set(b.product_index, {
      url: b.canonical_page_url,
      markdown: String(resp.data.markdown).slice(0, 10000),
      title: resp.data?.metadata?.title || 'Canonical Product Page',
    });
  } else {
    markdownByProductIndex.set(b.product_index, {
      url: b.canonical_page_url,
      error: resp?.error?.message || 'Scrape returned empty content',
      markdown: '',
    });
  }
});

return bundles.map(bundle => {
  const sources = Array.isArray(bundle.sources) ? [...bundle.sources] : [];
  const sourceHealth = { ...(bundle.source_health || {}) };
  const scraped = markdownByProductIndex.get(bundle.product_index);
  if (scraped) {
    if (scraped.markdown) {
      sources.unshift({
        source_key: 'firecrawl_canonical_page',
        source_type: 'manufacturer_or_canonical',
        title: scraped.title,
        url: scraped.url,
        snippet: scraped.markdown,
        date: '',
        scraped_at: bundle.date_scraped,
      });
      sourceHealth.firecrawl_canonical_page = { status: 'ok', count: 1 };
    } else {
      sourceHealth.firecrawl_canonical_page = { status: 'failed', count: 0, error: scraped.error };
    }
  }

  const evidenceText = sources.map((s, idx) => (
    '[SOURCE ' + (idx + 1) + ' | type=' + s.source_type + ' | url=' + (s.url || 'n/a') + ' | date=' + (s.date || 'unknown') + ']\\n' +
    (s.title ? 'Title: ' + s.title + '\\n' : '') +
    (s.price_hint ? 'Price hint: ' + s.price_hint + '\\n' : '') +
    String(s.snippet || '').slice(0, 3500)
  )).join('\\n\\n---\\n\\n').slice(0, 22000);

  return {
    json: {
      ...bundle,
      sources,
      source_health: sourceHealth,
      successful_source_count: Object.values(sourceHealth).filter(s => s.status === 'ok').length,
      evidence_text: evidenceText || 'NO_EXTERNAL_SOURCES_RETRIEVED',
    },
  };
});`;

const prepExtraction = addNode({
  name: 'Prepare Extraction Input',
  type: 'n8n-nodes-base.code',
  typeVersion: 2,
  position: [X_STEP * 16, Y_CENTER],
  parameters: {
    mode: 'runOnceForAllItems',
    language: 'javaScript',
    jsCode: prepExtractionCode,
  },
  notes: 'Combines source snippets and Firecrawl canonical markdown (budgeted to 22k chars) for grounded LLM extraction.',
});

const extractionSchema = {
  type: 'object',
  properties: {
    brand: { type: 'string' },
    model: { type: 'string' },
    variant: { type: 'string' },
    category: { type: 'string', enum: ['electronics', 'cosmetics', 'packaged_food'] },
    seller: { type: 'string' },
    price_observations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          amount: { type: 'number' },
          currency: { type: 'string' },
          raw: { type: 'string' },
          source_url: { type: 'string' },
          source_type: { type: 'string' },
        },
        required: ['raw', 'source_url', 'source_type'],
      },
    },
    manufacturer_info: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        address_or_country: { type: 'string' },
        source_url: { type: 'string' },
      },
      required: ['name', 'address_or_country', 'source_url'],
    },
    warranty: {
      type: 'object',
      properties: {
        value: { type: 'string' },
        months: { type: 'number' },
        source_url: { type: 'string' },
      },
      required: ['value', 'source_url'],
    },
    expiry_or_shelf_life: {
      type: 'object',
      properties: {
        value: { type: 'string' },
        source_url: { type: 'string' },
      },
      required: ['value', 'source_url'],
    },
    listing_last_updated: { type: 'string' },
    specs: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          value: { type: 'string' },
          unit: { type: 'string' },
          raw_text: { type: 'string' },
          source_url: { type: 'string' },
          source_type: { type: 'string' },
        },
        required: ['name', 'value', 'source_url', 'source_type'],
      },
    },
    ingredients: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          source_url: { type: 'string' },
        },
        required: ['name', 'source_url'],
      },
    },
    allergens: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          source_url: { type: 'string' },
        },
        required: ['name', 'source_url'],
      },
    },
    nutrition_facts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          value: { type: 'string' },
          unit: { type: 'string' },
          per_serving: { type: 'string' },
          source_url: { type: 'string' },
        },
        required: ['name', 'value', 'source_url'],
      },
    },
    certifications: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          code_or_number: { type: 'string' },
          source_url: { type: 'string' },
          source_type: { type: 'string' },
        },
        required: ['name', 'source_url', 'source_type'],
      },
    },
    claims: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          claim_text: { type: 'string' },
          claim_type: { type: 'string', enum: ['safety', 'regulatory', 'performance', 'ingredient', 'sustainability', 'other'] },
          source_url: { type: 'string' },
          source_type: { type: 'string' },
        },
        required: ['claim_text', 'claim_type', 'source_url', 'source_type'],
      },
    },
    jargon_terms: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: [
    'brand',
    'model',
    'variant',
    'category',
    'seller',
    'price_observations',
    'manufacturer_info',
    'warranty',
    'expiry_or_shelf_life',
    'listing_last_updated',
    'specs',
    'ingredients',
    'allergens',
    'nutrition_facts',
    'certifications',
    'claims',
    'jargon_terms',
  ],
};

const extractionParser = makeParser('Extraction Output Parser', [X_STEP * 17, Y_CENTER + 180], extractionSchema);

const extractFacts = makeChain(
  'Extract Structured Facts',
  [X_STEP * 17, Y_CENTER],
  'You extract factual product data strictly from the provided multi-source evidence. Rules: (1) NEVER guess or fill in missing specs from memory — use empty string "" or empty array []. (2) Tag EVERY extracted item with its exact source_url and source_type from the [SOURCE ...] headers. (3) Keep conflicting values from different sources as SEPARATE entries in specs and price_observations so downstream conflict detection can catch them. (4) Extract marketing/technical claims verbatim (e.g., "dermatologically tested", "100% natural", "IP67", "42H playback", "clinically proven"). (5) Collect consumer jargon terms (e.g., "ANC", "ENC", "IPX4", "SPF 50", "PA++++", "parabens", "niacinamide", "BIS", "FSSAI") into jargon_terms. Output raw JSON only with no markdown fences.',
  `={{ "Canonical Product: " + $json.canonical_name + "\\nCategory: " + $json.category + "\\nDate scraped: " + $json.date_scraped + "\\n\\nMulti-Source Evidence:\\n" + $json.evidence_text }}`,
  'Structured extraction into fixed fact-sheet schema with mandatory per-field source URL tagging.'
);

const normalizeAndGapsCode = `const inputs = $('Prepare Extraction Input').all().map(i => i.json);
const extractedList = $('Extract Structured Facts').all().map(i => i.json);

const CHECKLISTS = {
  electronics: [
    { key: 'brand', label: 'Brand', severity: 'medium', safety: false },
    { key: 'model', label: 'Model', severity: 'medium', safety: false },
    { key: 'price', label: 'Price', severity: 'low', safety: false },
    { key: 'battery', label: 'Battery / Playback spec', severity: 'high', safety: false },
    { key: 'warranty', label: 'Warranty', severity: 'high', safety: false },
    { key: 'certifications', label: 'Safety certifications (BIS/ISI/CE)', severity: 'critical', safety: true },
    { key: 'manufacturer_info', label: 'Manufacturer details', severity: 'high', safety: true },
    { key: 'safety_rating', label: 'Ingress/Electrical safety rating (IP/voltage)', severity: 'medium', safety: true },
  ],
  cosmetics: [
    { key: 'brand', label: 'Brand', severity: 'medium', safety: false },
    { key: 'price', label: 'Price', severity: 'low', safety: false },
    { key: 'ingredients', label: 'Full ingredient list (INCI)', severity: 'critical', safety: true },
    { key: 'expiry_or_shelf_life', label: 'Expiry / Shelf life / PAO', severity: 'critical', safety: true },
    { key: 'manufacturer_info', label: 'Manufacturer details', severity: 'high', safety: true },
    { key: 'certifications', label: 'Regulatory / safety certifications (CDSCO/GMP/ISO)', severity: 'high', safety: true },
    { key: 'allergens', label: 'Allergen or patch-test warnings', severity: 'high', safety: true },
    { key: 'net_quantity', label: 'Net quantity (ml/g)', severity: 'medium', safety: false },
  ],
  packaged_food: [
    { key: 'brand', label: 'Brand', severity: 'medium', safety: false },
    { key: 'price', label: 'Price', severity: 'low', safety: false },
    { key: 'ingredients', label: 'Ingredient list', severity: 'critical', safety: true },
    { key: 'allergens', label: 'Allergen declarations', severity: 'critical', safety: true },
    { key: 'nutrition_facts', label: 'Nutrition facts table', severity: 'high', safety: true },
    { key: 'certifications', label: 'FSSAI license / certification', severity: 'critical', safety: true },
    { key: 'expiry_or_shelf_life', label: 'Best-before / Expiry date', severity: 'critical', safety: true },
    { key: 'manufacturer_info', label: 'Manufacturer details', severity: 'high', safety: true },
    { key: 'net_quantity', label: 'Net weight / volume (g/ml)', severity: 'medium', safety: false },
  ],
};

const WATCHLIST = {
  cosmetics: [
    { term: 'hydroquinone', severity: 'critical', reason: 'Restricted/prescription skin-lightening agent; safety risk without supervision.' },
    { term: 'mercury', severity: 'critical', reason: 'Banned toxic heavy metal in cosmetics.' },
    { term: 'methylparaben', severity: 'medium', reason: 'Paraben preservative flagged for consumer sensitivity awareness.' },
    { term: 'propylparaben', severity: 'medium', reason: 'Paraben preservative flagged for consumer sensitivity awareness.' },
    { term: 'formaldehyd', severity: 'critical', reason: 'Formaldehyde or releaser; strict cosmetic safety concern.' },
    { term: 'oxybenzone', severity: 'medium', reason: 'UV filter flagged for irritation/regulatory limits in several markets.' },
  ],
  packaged_food: [
    { term: 'partially hydrogenated', severity: 'critical', reason: 'Source of artificial trans fats.' },
    { term: 'trans fat', severity: 'high', reason: 'Check exact trans-fat quantity against FSSAI limits.' },
    { term: 'potassium bromate', severity: 'critical', reason: 'Banned food additive in India (FSSAI).' },
    { term: 'high fructose corn syrup', severity: 'medium', reason: 'Refined added sugar sweetener.' },
  ],
  electronics: [],
};

const SEVERITY_RANK = { critical: 0, high: 1, medium: 2, low: 3 };

function parseNumeric(valStr) {
  const m = String(valStr || '').replace(/,/g, '').match(/-?\\d+(?:\\.\\d+)?/);
  return m ? parseFloat(m[0]) : null;
}

function normalizeSpecUnit(spec) {
  const combined = ((spec.value || '') + ' ' + (spec.unit || '') + ' ' + (spec.raw_text || '')).trim();
  const lowName = String(spec.name || '').toLowerCase();
  const lowComb = combined.toLowerCase();
  const num = parseNumeric(spec.value) ?? parseNumeric(combined);
  if (num === null) return { ...spec, normalized_value: null, normalized_unit: spec.unit || '', canonical_key: '' };

  let normVal = num;
  let normUnit = spec.unit || '';
  let key = '';

  if (/mah\\b/.test(lowComb)) { normVal = num; normUnit = 'mAh'; key = 'battery_mah'; }
  else if (/\\bah\\b/.test(lowComb) && /battery|capacity/.test(lowName + ' ' + lowComb)) { normVal = Math.round(num * 1000); normUnit = 'mAh'; key = 'battery_mah'; }
  else if (/\\b(ml|milliliter|millilitre)\\b/.test(lowComb)) { normVal = num; normUnit = 'ml'; key = 'volume_ml'; }
  else if (/\\b(l|liter|litre)\\b/.test(lowComb) && !/led|lcd|life/.test(lowName)) { normVal = Math.round(num * 1000); normUnit = 'ml'; key = 'volume_ml'; }
  else if (/\\b(kg|kilogram)\\b/.test(lowComb)) { normVal = Math.round(num * 1000); normUnit = 'g'; key = 'weight_g'; }
  else if (/\\b(mg|milligram)\\b/.test(lowComb)) { normVal = Number((num / 1000).toFixed(4)); normUnit = 'g'; key = 'weight_g'; }
  else if (/\\b(g|gm|gram|grams)\\b/.test(lowComb) && /weight|net|mass|qty|quantity/.test(lowName + ' ' + lowComb)) { normVal = num; normUnit = 'g'; key = 'weight_g'; }
  else if (/\\b(tb|terabyte)\\b/.test(lowComb)) { normVal = Math.round(num * 1024); normUnit = 'GB'; key = 'storage_gb'; }
  else if (/\\b(gb|gigabyte)\\b/.test(lowComb)) { normVal = num; normUnit = 'GB'; key = 'storage_gb'; }
  else if (/\\b(mb|megabyte)\\b/.test(lowComb)) { normVal = Number((num / 1024).toFixed(4)); normUnit = 'GB'; key = 'storage_gb'; }
  else if (/(playback|battery|runtime|playtime|standby|talktime)/.test(lowName + ' ' + lowComb) && /\\b(hr|hrs|hour|hours|h)\\b/.test(lowComb)) { normVal = num; normUnit = 'hours'; key = 'battery_hours'; }
  else if (/(playback|battery|runtime|playtime)/.test(lowName + ' ' + lowComb) && /\\b(min|mins|minute|minutes)\\b/.test(lowComb)) { normVal = Number((num / 60).toFixed(2)); normUnit = 'hours'; key = 'battery_hours'; }
  else if (/charg/.test(lowName) && /\\b(hr|hrs|hour|hours)\\b/.test(lowComb)) { normVal = Math.round(num * 60); normUnit = 'minutes'; key = 'charging_minutes'; }
  else if (/charg/.test(lowName) && /\\b(min|mins|minute|minutes)\\b/.test(lowComb)) { normVal = num; normUnit = 'minutes'; key = 'charging_minutes'; }
  else if (/driver/.test(lowName) && /mm/.test(lowComb)) { normVal = num; normUnit = 'mm'; key = 'driver_mm'; }
  else if (/\\bspf\\b/.test(lowName + ' ' + lowComb)) { normVal = num; normUnit = 'SPF'; key = 'spf'; }

  return { ...spec, normalized_value: normVal, normalized_unit: normUnit, canonical_key: key };
}

return inputs.map((inp, idx) => {
  const ext = extractedList[idx]?.output ?? extractedList[idx] ?? {};
  const category = ['electronics', 'cosmetics', 'packaged_food'].includes(inp.category)
    ? inp.category
    : (['electronics', 'cosmetics', 'packaged_food'].includes(ext.category) ? ext.category : 'electronics');

  const specsRaw = Array.isArray(ext.specs) ? ext.specs : [];
  const normalizedSpecs = specsRaw.map(normalizeSpecUnit);
  const priceObs = (Array.isArray(ext.price_observations) ? ext.price_observations : []).map(p => {
    const parsed = typeof p.amount === 'number' && !Number.isNaN(p.amount) ? p.amount : parseNumeric(p.raw);
    const currency = (p.currency || (/\\$/.test(p.raw || '') ? 'USD' : 'INR')).toUpperCase();
    return { ...p, normalized_amount: parsed, normalized_currency: currency };
  });

  const ingredients = Array.isArray(ext.ingredients) ? ext.ingredients : [];
  const allergens = Array.isArray(ext.allergens) ? ext.allergens : [];
  const nutrition = Array.isArray(ext.nutrition_facts) ? ext.nutrition_facts : [];
  const certifications = Array.isArray(ext.certifications) ? ext.certifications : [];
  const claims = Array.isArray(ext.claims) ? ext.claims : [];
  const mfg = ext.manufacturer_info || { name: '', address_or_country: '', source_url: '' };
  const warranty = ext.warranty || { value: '', source_url: '' };
  const expiry = ext.expiry_or_shelf_life || { value: '', source_url: '' };

  const allSpecText = normalizedSpecs.map(s => (s.name + ' ' + s.value + ' ' + (s.raw_text || '')).toLowerCase()).join(' ');
  const allClaimText = claims.map(c => String(c.claim_text || '').toLowerCase()).join(' ');

  const fieldPresent = {
    brand: Boolean(ext.brand || inp.brand),
    model: Boolean(ext.model || inp.model),
    price: priceObs.length > 0,
    battery: normalizedSpecs.some(s => s.canonical_key === 'battery_hours' || s.canonical_key === 'battery_mah' || /battery|playback|mah/.test((s.name || '').toLowerCase())) || /battery|playback|mah/.test(allClaimText),
    warranty: Boolean(warranty.value),
    certifications: certifications.length > 0,
    manufacturer_info: Boolean(mfg.name),
    safety_rating: /ip[x0-9][0-9]|bis|isi|rohs|ce|fcc|watt|volt/.test(allSpecText + ' ' + certifications.map(c => c.name).join(' ').toLowerCase()),
    ingredients: ingredients.length > 0,
    expiry_or_shelf_life: Boolean(expiry.value),
    allergens: allergens.length > 0,
    nutrition_facts: nutrition.length > 0,
    net_quantity: normalizedSpecs.some(s => s.canonical_key === 'volume_ml' || s.canonical_key === 'weight_g' || /net\\s*(wt|weight|qty|quantity|volume)/.test((s.name || '').toLowerCase())),
  };

  const checklist = CHECKLISTS[category] || CHECKLISTS.electronics;
  const deterministicFlags = [];
  let presentCount = 0;

  for (const item of checklist) {
    if (fieldPresent[item.key]) {
      presentCount += 1;
    } else {
      deterministicFlags.push({
        flag_type: item.safety ? 'safety_missing_info' : 'missing_info',
        severity: item.severity,
        is_safety_flag: item.safety,
        field: item.key,
        message: 'Missing required ' + category + ' field: ' + item.label + ' (could not verify in collected sources).',
        could_not_verify: true,
        source_evidence: [],
      });
    }
  }

  // Regulatory watchlist scan (health & safety first!)
  const watchlist = WATCHLIST[category] || [];
  const ingredientBlob = ingredients.map(i => String(i.name || '').toLowerCase()).join(' | ');
  for (const rule of watchlist) {
    const matchedIng = ingredients.find(i => String(i.name || '').toLowerCase().includes(rule.term));
    if (matchedIng || ingredientBlob.includes(rule.term)) {
      deterministicFlags.push({
        flag_type: 'safety_watchlist',
        severity: rule.severity,
        is_safety_flag: true,
        field: 'ingredients',
        message: 'Safety watchlist match ("' + rule.term + '"): ' + rule.reason,
        could_not_verify: false,
        source_evidence: matchedIng?.source_url ? [{ source_url: matchedIng.source_url, value: matchedIng.name }] : [],
      });
    }
  }

  // Numeric conflict detection across distinct sources
  let numericConflictCount = 0;
  const groupedSpecs = new Map();
  for (const s of normalizedSpecs) {
    if (!s.canonical_key || s.normalized_value === null) continue;
    if (!groupedSpecs.has(s.canonical_key)) groupedSpecs.set(s.canonical_key, []);
    groupedSpecs.get(s.canonical_key).push(s);
  }
  for (const [key, list] of groupedSpecs.entries()) {
    const bySource = new Map();
    for (const s of list) {
      const sk = s.source_url || s.source_type || 'unknown';
      if (!bySource.has(sk)) bySource.set(sk, s);
    }
    const distinct = Array.from(bySource.values());
    if (distinct.length < 2) continue;
    const vals = distinct.map(d => d.normalized_value);
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const relDiff = maxV > 0 ? (maxV - minV) / maxV : 0;
    if (relDiff > 0.05) {
      numericConflictCount += 1;
      deterministicFlags.push({
        flag_type: 'numeric_conflict',
        severity: relDiff > 0.2 ? 'high' : 'medium',
        is_safety_flag: false,
        field: key,
        message: 'Numeric conflict on ' + key + ': sources report values from ' + minV + ' to ' + maxV + ' ' + (distinct[0].normalized_unit || '') + ' (' + Math.round(relDiff * 100) + '% variance).',
        could_not_verify: false,
        source_evidence: distinct.map(d => ({ source_url: d.source_url, source_type: d.source_type, value: d.normalized_value + ' ' + (d.normalized_unit || '') })),
      });
    }
  }

  // Price variance detection (>15% spread in same currency)
  const inrPrices = priceObs.filter(p => p.normalized_currency === 'INR' && p.normalized_amount && p.normalized_amount > 0);
  if (inrPrices.length >= 2) {
    const vals = inrPrices.map(p => p.normalized_amount);
    const minP = Math.min(...vals);
    const maxP = Math.max(...vals);
    if (maxP > 0 && (maxP - minP) / maxP > 0.15) {
      deterministicFlags.push({
        flag_type: 'price_variance',
        severity: 'low',
        is_safety_flag: false,
        field: 'price',
        message: 'Price varies significantly across listings: INR ' + minP + ' to INR ' + maxP + ' (' + Math.round(((maxP - minP) / maxP) * 100) + '% spread). Check variant/seller.',
        could_not_verify: false,
        source_evidence: inrPrices.map(p => ({ source_url: p.source_url, source_type: p.source_type, value: 'INR ' + p.normalized_amount })),
      });
    }
  }

  // Outdated info detection
  let freshnessDays = null;
  let freshnessScore = 50;
  let freshnessStatus = 'could_not_verify_date';
  const candidateDates = [ext.listing_last_updated, ...(inp.sources || []).map(s => s.date)].filter(Boolean);
  const parsedDates = candidateDates.map(d => Date.parse(d)).filter(t => !Number.isNaN(t));
  if (parsedDates.length > 0) {
    const newestTs = Math.max(...parsedDates);
    const scrapedTs = Date.parse(inp.date_scraped) || Date.now();
    freshnessDays = Math.max(0, Math.round((scrapedTs - newestTs) / 86400000));
    if (freshnessDays <= 90) { freshnessScore = 100; freshnessStatus = 'fresh'; }
    else if (freshnessDays <= 180) { freshnessScore = 80; freshnessStatus = 'recent'; }
    else if (freshnessDays <= 365) {
      freshnessScore = 50;
      freshnessStatus = 'aging';
      deterministicFlags.push({
        flag_type: 'outdated_info',
        severity: 'medium',
        is_safety_flag: false,
        field: 'listing_last_updated',
        message: 'Most recent listing/source date is ~' + freshnessDays + ' days old; specs or formulation may have changed.',
        could_not_verify: false,
        source_evidence: [{ source_url: '', value: new Date(newestTs).toISOString() }],
      });
    } else {
      freshnessScore = 20;
      freshnessStatus = 'outdated';
      deterministicFlags.push({
        flag_type: 'outdated_info',
        severity: 'high',
        is_safety_flag: false,
        field: 'listing_last_updated',
        message: 'Most recent listing/source date is ~' + freshnessDays + ' days old (>1 year). Verify current packaging before buying.',
        could_not_verify: false,
        source_evidence: [{ source_url: '', value: new Date(newestTs).toISOString() }],
      });
    }
  } else {
    deterministicFlags.push({
      flag_type: 'outdated_info',
      severity: 'low',
      is_safety_flag: false,
      field: 'listing_last_updated',
      message: 'Could not verify listing "last updated" date from retrieved sources.',
      could_not_verify: true,
      source_evidence: [],
    });
  }

  deterministicFlags.sort((a, b) => {
    if (a.is_safety_flag !== b.is_safety_flag) return a.is_safety_flag ? -1 : 1;
    return (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9);
  });

  const completenessScore = Math.round((presentCount / checklist.length) * 100);

  return {
    json: {
      product_index: inp.product_index,
      total_products: inp.total_products,
      is_comparison: inp.is_comparison,
      language: inp.language,
      request_id: inp.request_id,
      date_scraped: inp.date_scraped,
      canonical_name: inp.canonical_name,
      category,
      source_health: inp.source_health,
      successful_source_count: inp.successful_source_count,
      fact_sheet: {
        brand: ext.brand || inp.brand,
        model: ext.model || inp.model,
        variant: ext.variant || inp.variant,
        category,
        seller: ext.seller || '',
        price_observations: priceObs,
        manufacturer_info: mfg,
        warranty,
        expiry_or_shelf_life: expiry,
        listing_last_updated: ext.listing_last_updated || '',
        date_scraped: inp.date_scraped,
        specs: normalizedSpecs,
        ingredients,
        allergens,
        nutrition_facts: nutrition,
        certifications,
        claims,
        jargon_terms: Array.isArray(ext.jargon_terms) ? Array.from(new Set(ext.jargon_terms)).slice(0, 15) : [],
      },
      checklist_stats: {
        present: presentCount,
        total: checklist.length,
        completeness_score: completenessScore,
      },
      freshness_stats: {
        days_since_update: freshnessDays,
        freshness_score: freshnessScore,
        status: freshnessStatus,
      },
      numeric_conflict_count: numericConflictCount,
      deterministic_flags: deterministicFlags,
      evidence_text: inp.evidence_text.slice(0, 14000),
    },
  };
});`;

const normalizeAndGaps = addNode({
  name: 'Normalize Units & Check Gaps',
  type: 'n8n-nodes-base.code',
  typeVersion: 2,
  position: [X_STEP * 18, Y_CENTER],
  parameters: {
    mode: 'runOnceForAllItems',
    language: 'javaScript',
    jsCode: normalizeAndGapsCode,
  },
  notes: 'Normalizes mAh, ml, g, GB, hours, minutes, INR; runs category checklists, safety watchlist scan, numeric conflict checks, and freshness checks.',
});

// ============================================================================
// STAGE 4b & STAGE 5: SEMANTIC CONFLICTS & CLAIM VERIFICATION
// ============================================================================
const conflictsSchema = {
  type: 'object',
  properties: {
    semantic_conflicts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          field: { type: 'string' },
          severity: { type: 'string', enum: ['critical', 'high', 'medium', 'low'] },
          is_safety_flag: { type: 'boolean' },
          description: { type: 'string' },
          source_a: { type: 'string' },
          value_a: { type: 'string' },
          source_b: { type: 'string' },
          value_b: { type: 'string' },
          confidence: { type: 'number', minimum: 0, maximum: 1 },
        },
        required: ['field', 'severity', 'is_safety_flag', 'description', 'source_a', 'value_a', 'source_b', 'value_b', 'confidence'],
      },
    },
    uncertainty_notes: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: ['semantic_conflicts', 'uncertainty_notes'],
};

const conflictsParser = makeParser('Conflicts Output Parser', [X_STEP * 19, Y_CENTER + 180], conflictsSchema);

const detectSemanticConflicts = makeChain(
  'Detect Semantic Conflicts',
  [X_STEP * 19, Y_CENTER],
  'You detect qualitative/semantic contradictions across product sources (NOT simple numeric diffs already handled upstream). Examples: "waterproof" vs "splash resistant", "ANC" vs "ENC only", "paraben-free" vs paraben in ingredient list, "vegan" vs beeswax/collagen, "safe for sensitive skin" vs known sensitizers. Never invent contradictions — only flag real mismatches backed by two distinct statements in the evidence. If uncertain, add a short entry to uncertainty_notes saying "could not verify ...". Output raw JSON only, no markdown fences.',
  `={{ "Product: " + $json.canonical_name + " (" + $json.category + ")\\nStructured Fact Sheet:\\n" + JSON.stringify($json.fact_sheet) + "\\n\\nEvidence Excerpts:\\n" + $json.evidence_text.slice(0, 10000) }}`,
  'LLM semantic contradiction checker complementing deterministic numeric conflict checks.'
);

const expandClaimsCode = `const products = $('Normalize Units & Check Gaps').all().map(i => i.json);
const CLAIM_PRIORITY = { safety: 0, regulatory: 1, ingredient: 2, performance: 3, sustainability: 4, other: 5 };

const out = [];
for (const p of products) {
  const claims = Array.isArray(p.fact_sheet?.claims) ? [...p.fact_sheet.claims] : [];
  claims.sort((a, b) => (CLAIM_PRIORITY[a.claim_type] ?? 9) - (CLAIM_PRIORITY[b.claim_type] ?? 9));
  const selected = claims.slice(0, 10).map((c, idx) => ({
    claim_index: idx,
    claim_text: c.claim_text,
    claim_type: c.claim_type || 'other',
    claim_source_url: c.source_url || '',
    claim_source_type: c.source_type || '',
  }));

  if (selected.length === 0) {
    out.push({
      json: {
        skip_verification: true,
        product_index: p.product_index,
        canonical_name: p.canonical_name,
        category: p.category,
        claims: [],
        evidence_context: '',
      },
    });
    continue;
  }

  const evidenceContext = JSON.stringify({
    specs: (p.fact_sheet.specs || []).slice(0, 25),
    ingredients: (p.fact_sheet.ingredients || []).slice(0, 60),
    allergens: p.fact_sheet.allergens || [],
    certifications: p.fact_sheet.certifications || [],
    nutrition_facts: (p.fact_sheet.nutrition_facts || []).slice(0, 20),
    warranty: p.fact_sheet.warranty,
    expiry_or_shelf_life: p.fact_sheet.expiry_or_shelf_life,
  }).slice(0, 6000) + '\\n\\nRaw Evidence:\\n' + String(p.evidence_text || '').slice(0, 6000);

  out.push({
    json: {
      skip_verification: false,
      product_index: p.product_index,
      canonical_name: p.canonical_name,
      category: p.category,
      claims: selected,
      evidence_context: evidenceContext,
    },
  });
}
return out;`;

const expandClaims = addNode({
  name: 'Expand Claims for Verification',
  type: 'n8n-nodes-base.code',
  typeVersion: 2,
  position: [X_STEP * 20, Y_CENTER],
  parameters: {
    mode: 'runOnceForAllItems',
    language: 'javaScript',
    jsCode: expandClaimsCode,
  },
  notes: 'Batches top 10 prioritized claims per product into 1 item so Verify Product Claims runs in a single fast LLM call per product.',
});

const hasClaims = addNode({
  name: 'Has Claims to Verify?',
  type: 'n8n-nodes-base.if',
  typeVersion: 2,
  position: [X_STEP * 21, Y_CENTER],
  parameters: {
    conditions: {
      options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
      conditions: [
        {
          id: uuid(),
          leftValue: '={{ $json.skip_verification }}',
          rightValue: false,
          operator: { type: 'boolean', operation: 'equals' },
        },
      ],
      combinator: 'and',
    },
    options: { ignoreCase: true, looseTypeValidation: false },
  },
});

const claimSchema = {
  type: 'object',
  properties: {
    verified_claims: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          claim_index: { type: 'integer' },
          claim_text: { type: 'string' },
          verdict: { type: 'string', enum: ['Supported', 'Unsupported', 'Contradicted', 'Vague'] },
          severity: { type: 'string', enum: ['critical', 'high', 'medium', 'low'] },
          could_not_verify: { type: 'boolean' },
          reasoning: { type: 'string' },
          evidence_quotes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                source_url: { type: 'string' },
                source_type: { type: 'string' },
                quote: { type: 'string' },
              },
              required: ['source_url', 'source_type', 'quote'],
            },
          },
          missing_evidence: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['claim_index', 'claim_text', 'verdict', 'severity', 'could_not_verify', 'reasoning', 'evidence_quotes', 'missing_evidence'],
      },
    },
  },
  required: ['verified_claims'],
};

const claimParser = makeParser('Claim Verification Output Parser', [X_STEP * 22, Y_CENTER + 140], claimSchema);

const verifyClaims = makeChain(
  'Verify Product Claims',
  [X_STEP * 22, Y_CENTER - 80],
  'You are an evidence-based consumer protection auditor. Verify ALL listed product marketing claims strictly against the provided evidence in one batched JSON response. Return one entry in verified_claims for every claim_index provided. Classify each verdict as EXACTLY one of: "Supported" (independent/spec/ingredient evidence directly confirms it), "Unsupported" (no sufficient evidence found — set could_not_verify=true and say "Could not verify" in reasoning instead of guessing), "Contradicted" (evidence directly refutes the claim), or "Vague" (unfalsifiable buzzword like "clinically inspired", "natural", "studio sound" without measurable proof or standard). Quote exact source_url evidence concisely. Output raw JSON only, no markdown fences.',
  `={{ "Product: " + $json.canonical_name + " (" + $json.category + ")\\nClaims to verify (return one object per claim_index):\\n" + JSON.stringify($json.claims) + "\\n\\nEvidence Context:\\n" + $json.evidence_context }}`,
  'Batched single LLM call verifying all top 10 claims per product (~5-10x faster than per-claim sequential calls).'
);

const mergeVerifiedClaims = addNode({
  name: 'Merge Verified Claims',
  type: 'n8n-nodes-base.merge',
  typeVersion: 3,
  position: [X_STEP * 23, Y_CENTER],
  parameters: {
    mode: 'append',
    numberInputs: 2,
  },
});

const aggregateScoreCode = `const products = $('Normalize Units & Check Gaps').all().map(i => i.json);
const semanticList = $('Detect Semantic Conflicts').all().map(i => i.json);
const expandedProducts = $('Expand Claims for Verification').all().map(i => i.json);
const productsWithClaims = expandedProducts.filter(p => !p.skip_verification);

let verifiedOutputs = [];
try {
  verifiedOutputs = $('Verify Product Claims').all().map(i => i.json);
} catch (e) {
  verifiedOutputs = [];
}

const claimsByProduct = new Map();
productsWithClaims.forEach((prodBatch, batchIdx) => {
  const rawOut = verifiedOutputs[batchIdx]?.output ?? verifiedOutputs[batchIdx] ?? {};
  const returnedList = Array.isArray(rawOut.verified_claims) ? rawOut.verified_claims : [];
  const returnedByIdx = new Map();
  for (const r of returnedList) {
    if (typeof r?.claim_index === 'number') returnedByIdx.set(r.claim_index, r);
  }

  const entries = (prodBatch.claims || []).map((claimMeta, cIdx) => {
    const v = returnedByIdx.get(claimMeta.claim_index) || returnedList[cIdx] || {};
    const verdict = ['Supported', 'Unsupported', 'Contradicted', 'Vague'].includes(v.verdict) ? v.verdict : 'Unsupported';
    return {
      claim_text: claimMeta.claim_text,
      claim_type: claimMeta.claim_type,
      claim_source_url: claimMeta.claim_source_url,
      verdict,
      severity: ['critical', 'high', 'medium', 'low'].includes(v.severity) ? v.severity : (verdict === 'Contradicted' ? 'high' : 'medium'),
      could_not_verify: Boolean(v.could_not_verify || verdict === 'Unsupported' || !v.reasoning),
      reasoning: String(v.reasoning || 'Could not verify this claim from the collected sources.'),
      evidence_quotes: Array.isArray(v.evidence_quotes) ? v.evidence_quotes : [],
      missing_evidence: Array.isArray(v.missing_evidence) ? v.missing_evidence : [],
    };
  });
  claimsByProduct.set(prodBatch.product_index, entries);
});

const SEVERITY_RANK = { critical: 0, high: 1, medium: 2, low: 3 };

return products.map((p, idx) => {
  const semOut = semanticList[idx]?.output ?? semanticList[idx] ?? {};
  const semanticConflicts = Array.isArray(semOut.semantic_conflicts) ? semOut.semantic_conflicts : [];
  const uncertaintyNotes = Array.isArray(semOut.uncertainty_notes) ? semOut.uncertainty_notes : [];
  const verifiedClaims = claimsByProduct.get(p.product_index) || [];

  const allFlags = [...(p.deterministic_flags || [])];

  for (const sc of semanticConflicts) {
    allFlags.push({
      flag_type: sc.is_safety_flag ? 'safety_semantic_conflict' : 'semantic_conflict',
      severity: ['critical', 'high', 'medium', 'low'].includes(sc.severity) ? sc.severity : 'medium',
      is_safety_flag: Boolean(sc.is_safety_flag),
      field: sc.field || 'general',
      message: sc.description,
      could_not_verify: false,
      source_evidence: [
        { source_url: sc.source_a || '', value: sc.value_a || '' },
        { source_url: sc.source_b || '', value: sc.value_b || '' },
      ],
    });
  }

  for (const vc of verifiedClaims) {
    if (vc.verdict !== 'Supported') {
      const isSafety = vc.claim_type === 'safety' || vc.claim_type === 'regulatory';
      allFlags.push({
        flag_type: 'claim_' + vc.verdict.toLowerCase(),
        severity: vc.verdict === 'Contradicted' ? (isSafety ? 'critical' : 'high') : (vc.verdict === 'Unsupported' ? 'medium' : 'low'),
        is_safety_flag: isSafety && vc.verdict === 'Contradicted',
        field: 'claim',
        message: '[' + vc.verdict + '] "' + vc.claim_text + '" — ' + vc.reasoning,
        could_not_verify: vc.could_not_verify,
        source_evidence: vc.evidence_quotes.map(q => ({ source_url: q.source_url, source_type: q.source_type, value: q.quote })),
      });
    }
  }

  allFlags.sort((a, b) => {
    if (a.is_safety_flag !== b.is_safety_flag) return a.is_safety_flag ? -1 : 1;
    return (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9);
  });

  // Transparent, defensible Trust / Completeness Score formula
  const completenessScore = p.checklist_stats.completeness_score;
  const supported = verifiedClaims.filter(c => c.verdict === 'Supported').length;
  const vague = verifiedClaims.filter(c => c.verdict === 'Vague').length;
  const unsupported = verifiedClaims.filter(c => c.verdict === 'Unsupported').length;
  const contradicted = verifiedClaims.filter(c => c.verdict === 'Contradicted').length;
  const claimSupportScore = verifiedClaims.length > 0
    ? Math.round(((supported * 1.0 + vague * 0.4 + unsupported * 0.2 + contradicted * 0.0) / verifiedClaims.length) * 100)
    : 50;

  const agreementNote = p.successful_source_count < 2 ? 'insufficient_sources_to_cross_check' : 'cross_checked';
  const agreementScore = p.successful_source_count < 2
    ? 50
    : Math.max(0, 100 - (p.numeric_conflict_count * 20) - (semanticConflicts.length * 15));

  const freshnessScore = p.freshness_stats.freshness_score;
  const missingCertCount = allFlags.filter(f => f.flag_type === 'safety_missing_info' && f.field === 'certifications').length;
  const criticalSafetyCount = allFlags.filter(f => f.is_safety_flag && f.severity === 'critical' && !(f.flag_type === 'safety_missing_info' && f.field === 'certifications')).length;
  const safetyPenalty = Math.min(30, criticalSafetyCount * 15 + missingCertCount * 10);

  const rawWeighted = (0.35 * completenessScore) + (0.30 * claimSupportScore) + (0.20 * agreementScore) + (0.15 * freshnessScore) - safetyPenalty;
  const overallScore = Math.max(0, Math.min(100, Math.round(rawWeighted)));

  const bySeverity = {
    critical: allFlags.filter(f => f.severity === 'critical').length,
    high: allFlags.filter(f => f.severity === 'high').length,
    medium: allFlags.filter(f => f.severity === 'medium').length,
    low: allFlags.filter(f => f.severity === 'low').length,
  };

  return {
    json: {
      product_index: p.product_index,
      total_products: p.total_products,
      is_comparison: p.is_comparison,
      language: p.language,
      request_id: p.request_id,
      date_scraped: p.date_scraped,
      canonical_name: p.canonical_name,
      category: p.category,
      source_health: p.source_health,
      successful_source_count: p.successful_source_count,
      fact_sheet: p.fact_sheet,
      verified_claims: verifiedClaims,
      claim_counts: {
        total: verifiedClaims.length,
        supported,
        vague,
        unsupported,
        contradicted,
      },
      red_flags: {
        total_flags: allFlags.length,
        by_severity: bySeverity,
        safety_flag_count: allFlags.filter(f => f.is_safety_flag).length,
        could_not_verify_count: allFlags.filter(f => f.could_not_verify).length,
        uncertainty_notes: uncertaintyNotes,
        flags: allFlags,
      },
      trust_score: {
        overall_score: overallScore,
        formula: 'clamp(0, 100, round(0.35*completeness + 0.30*claim_support + 0.20*source_agreement + 0.15*freshness - safety_penalty))',
        breakdown: {
          completeness_score: { value: completenessScore, weight: 0.35, present: p.checklist_stats.present, total: p.checklist_stats.total },
          claim_support_score: { value: claimSupportScore, weight: 0.30, status: verifiedClaims.length > 0 ? 'verified' : 'no_claims_extracted' },
          source_agreement_score: { value: agreementScore, weight: 0.20, status: agreementNote, numeric_conflicts: p.numeric_conflict_count, semantic_conflicts: semanticConflicts.length },
          freshness_score: { value: freshnessScore, weight: 0.15, status: p.freshness_stats.status, days_since_update: p.freshness_stats.days_since_update },
          safety_penalty: { value: safetyPenalty, critical_safety_flags: criticalSafetyCount, missing_certifications: missingCertCount, max_cap: 30 },
        },
      },
    },
  };
});`;

const aggregateScore = addNode({
  name: 'Aggregate Flags & Score',
  type: 'n8n-nodes-base.code',
  typeVersion: 2,
  position: [X_STEP * 24, Y_CENTER],
  parameters: {
    mode: 'runOnceForAllItems',
    language: 'javaScript',
    jsCode: aggregateScoreCode,
  },
  notes: 'Combines deterministic gaps/conflicts/watchlist, semantic conflicts, and claim verdicts; prioritizes safety flags first; computes transparent Trust Score.',
});

// ============================================================================
// STAGE 6: PLAIN-LANGUAGE LAYER (+ OPTIONAL HINDI / GUJARATI TRANSLATION)
// ============================================================================
const plainLangSchema = {
  type: 'object',
  properties: {
    language: { type: 'string' },
    what_this_means_for_you: { type: 'string' },
    jargon_explanations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          term: { type: 'string' },
          simple_explanation: { type: 'string' },
          why_it_matters: { type: 'string' },
        },
        required: ['term', 'simple_explanation', 'why_it_matters'],
      },
    },
    top_takeaways: {
      type: 'array',
      items: { type: 'string' },
    },
    safety_highlights: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: ['language', 'what_this_means_for_you', 'jargon_explanations', 'top_takeaways', 'safety_highlights'],
};

const plainLangParser = makeParser('Plain-Language Output Parser', [X_STEP * 25, Y_CENTER + 180], plainLangSchema);

const generatePlainLang = makeChain(
  'Generate Plain-Language Summary',
  [X_STEP * 25, Y_CENTER],
  'You translate technical product jargon, safety flags, and evidence findings into clear, everyday language for Indian consumers. Rules: (1) Explain every jargon term in 1-2 simple lines (e.g., ANC, ENC, IPX4, SPF vs PA++++, parabens, BIS, FSSAI). (2) Put health & safety highlights first. (3) Never hide uncertainty — explicitly say "could not verify" where data is missing. (4) If language is "hi", write all explanations, summary, takeaways, and safety_highlights in natural simple Hindi (Devanagari script), keeping acronyms/brand names clear. If "gu", write them in natural simple Gujarati (Gujarati script). If "en", write in simple English. Output raw JSON only, no markdown fences.',
  `={{ "Target language: " + $json.language + "\\nProduct: " + $json.canonical_name + " (" + $json.category + ")\\nTrust Score: " + $json.trust_score.overall_score + "/100\\nJargon terms to explain: " + JSON.stringify($json.fact_sheet.jargon_terms) + "\\nTop Red Flags (safety first): " + JSON.stringify($json.red_flags.flags.slice(0, 8)) + "\\nClaim Verification Summary: " + JSON.stringify($json.claim_counts) }}`,
  'Generates consumer-friendly jargon definitions + "What this means for you" summary, with optional Hindi/Gujarati output.'
);

// ============================================================================
// STAGE 7: FAIR COMPARISON ENGINE
// ============================================================================
const buildMatrixCode = `const scoredProducts = $('Aggregate Flags & Score').all().map(i => i.json);
const plainOutputs = $('Generate Plain-Language Summary').all().map(i => i.json);

const enriched = scoredProducts.map((p, idx) => {
  const pl = plainOutputs[idx]?.output ?? plainOutputs[idx] ?? {
    language: p.language,
    what_this_means_for_you: 'Summary unavailable.',
    jargon_explanations: [],
    top_takeaways: [],
    safety_highlights: [],
  };
  return {
    product_index: p.product_index,
    canonical_name: p.canonical_name,
    category: p.category,
    source_health: p.source_health,
    successful_source_count: p.successful_source_count,
    fact_sheet: p.fact_sheet,
    verified_claims: p.verified_claims,
    claim_counts: p.claim_counts,
    red_flags: p.red_flags,
    trust_score: p.trust_score,
    plain_language: pl,
  };
});

const requestId = scoredProducts[0]?.request_id || '';
const language = scoredProducts[0]?.language || 'en';
const dateScraped = scoredProducts[0]?.date_scraped || new Date().toISOString();

if (enriched.length < 2) {
  return [{
    json: {
      request_id: requestId,
      mode: 'single_product',
      language,
      date_scraped: dateScraped,
      products: enriched,
      comparison_matrix: null,
      evidence_leader: null,
    },
  }];
}

// Build evidence-only comparison matrix (not price or star ratings)
const rows = [
  { metric: 'Trust / Completeness Score (0-100)', values: enriched.map(p => p.trust_score.overall_score) },
  { metric: 'Category Checklist Completeness (%)', values: enriched.map(p => p.trust_score.breakdown.completeness_score.value) },
  { metric: 'Claim Support Score (%)', values: enriched.map(p => p.trust_score.breakdown.claim_support_score.value) },
  { metric: 'Source Agreement Score (%)', values: enriched.map(p => p.trust_score.breakdown.source_agreement_score.value) },
  { metric: 'Data Freshness Score (%)', values: enriched.map(p => p.trust_score.breakdown.freshness_score.value) },
  { metric: 'Safety Penalty', values: enriched.map(p => p.trust_score.breakdown.safety_penalty.value) },
  { metric: 'Critical Flags', values: enriched.map(p => p.red_flags.by_severity.critical) },
  { metric: 'High Flags', values: enriched.map(p => p.red_flags.by_severity.high) },
  { metric: 'Health/Safety Flags', values: enriched.map(p => p.red_flags.safety_flag_count) },
  { metric: 'Claims Supported / Total', values: enriched.map(p => p.claim_counts.supported + '/' + p.claim_counts.total) },
  { metric: 'Claims Contradicted', values: enriched.map(p => p.claim_counts.contradicted) },
  { metric: 'Claims Could Not Verify', values: enriched.map(p => p.claim_counts.unsupported) },
  { metric: 'Successful Sources Checked', values: enriched.map(p => p.successful_source_count) },
  { metric: 'Certifications Found', values: enriched.map(p => (p.fact_sheet.certifications || []).map(c => c.name).join(', ') || 'None verified') },
  { metric: 'Warranty', values: enriched.map(p => p.fact_sheet.warranty?.value || 'Could not verify') },
  { metric: 'Expiry / Shelf Life', values: enriched.map(p => p.fact_sheet.expiry_or_shelf_life?.value || 'Could not verify') },
];

const ranked = [...enriched].sort((a, b) => b.trust_score.overall_score - a.trust_score.overall_score);
const topScore = ranked[0].trust_score.overall_score;
const secondScore = ranked[1].trust_score.overall_score;
const evidenceLeader = (topScore - secondScore) <= 3
  ? { status: 'tie_within_margin', margin: topScore - secondScore, products: ranked.filter(p => (topScore - p.trust_score.overall_score) <= 3).map(p => p.canonical_name) }
  : { status: 'clear_leader', margin: topScore - secondScore, products: [ranked[0].canonical_name] };

return [{
  json: {
    request_id: requestId,
    mode: 'comparison',
    language,
    date_scraped: dateScraped,
    products: enriched,
    comparison_matrix: {
      columns: enriched.map(p => p.canonical_name),
      scoring_formula: enriched[0].trust_score.formula,
      rows,
    },
    evidence_leader: evidenceLeader,
  },
}];`;

const buildMatrix = addNode({
  name: 'Build Comparison Matrix',
  type: 'n8n-nodes-base.code',
  typeVersion: 2,
  position: [X_STEP * 26, Y_CENTER],
  parameters: {
    mode: 'runOnceForAllItems',
    language: 'javaScript',
    jsCode: buildMatrixCode,
  },
  notes: 'Produces single-product wrapper or evidence-only side-by-side comparison matrix across 2-3 products.',
});

const needsNarrative = addNode({
  name: 'Needs Comparison Narrative?',
  type: 'n8n-nodes-base.if',
  typeVersion: 2,
  position: [X_STEP * 27, Y_CENTER],
  parameters: {
    conditions: {
      options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
      conditions: [
        {
          id: uuid(),
          leftValue: '={{ $json.mode }}',
          rightValue: 'comparison',
          operator: { type: 'string', operation: 'equals' },
        },
      ],
      combinator: 'and',
    },
    options: { ignoreCase: true, looseTypeValidation: false },
  },
});

const narrativeSchema = {
  type: 'object',
  properties: {
    headline: { type: 'string' },
    evidence_based_verdict: { type: 'string' },
    key_differences: {
      type: 'array',
      items: { type: 'string' },
    },
    safety_comparison: { type: 'string' },
    limitations: { type: 'string' },
  },
  required: ['headline', 'evidence_based_verdict', 'key_differences', 'safety_comparison', 'limitations'],
};

const narrativeParser = makeParser('Narrative Output Parser', [X_STEP * 28, Y_CENTER + 140], narrativeSchema);

const generateNarrative = makeChain(
  'Generate Comparison Narrative',
  [X_STEP * 28, Y_CENTER - 80],
  'You write a fair, neutral side-by-side product comparison grounded STRICTLY in the provided comparison_matrix and evidence_leader. NEVER bring in outside knowledge, price opinions, or star ratings. Highlight safety/certification differences first, and transparently note missing/unverified data. Write in language: en=English, hi=simple Hindi, gu=simple Gujarati. Output raw JSON only, no markdown fences.',
  `={{ "Target language: " + $json.language + "\\nEvidence leader: " + JSON.stringify($json.evidence_leader) + "\\nComparison matrix:\\n" + JSON.stringify($json.comparison_matrix) }}`,
  'Writes grounded comparison narrative only when comparing 2-3 products.'
);

// ============================================================================
// STAGE 8: OUTPUT & DELIVERY
// ============================================================================
const assembleFinalCode = `const bundle = $('Build Comparison Matrix').first().json;
let comparisonNarrative = null;
if (bundle.mode === 'comparison') {
  try {
    const items = $('Generate Comparison Narrative').all();
    if (items.length > 0) comparisonNarrative = items[0].json.output ?? items[0].json;
  } catch (e) {
    comparisonNarrative = null;
  }
}

const primary = bundle.products[0];

return [{
  json: {
    status: 'ok',
    request_id: bundle.request_id,
    mode: bundle.mode,
    language: bundle.language,
    generated_at: new Date().toISOString(),
    fact_sheet: bundle.mode === 'single_product' ? primary.fact_sheet : null,
    red_flag_report: bundle.mode === 'single_product' ? primary.red_flags : null,
    plain_language: bundle.mode === 'single_product' ? primary.plain_language : null,
    trust_score: bundle.mode === 'single_product' ? primary.trust_score : null,
    verified_claims: bundle.mode === 'single_product' ? primary.verified_claims : null,
    source_health: bundle.mode === 'single_product' ? primary.source_health : null,
    products: bundle.products,
    comparison: bundle.mode === 'comparison' ? {
      matrix: bundle.comparison_matrix,
      evidence_leader: bundle.evidence_leader,
      narrative: comparisonNarrative,
    } : null,
    methodology: {
      uncertainty_policy: 'Unverified fields and unsupported claims are explicitly labeled "could not verify" rather than inferred.',
      safety_priority: 'Health, safety, banned-ingredient watchlist matches, and missing regulatory certifications are sorted first and penalized up to 30 points.',
      scoring_formula: 'clamp(0, 100, round(0.35*completeness + 0.30*claim_support + 0.20*source_agreement + 0.15*freshness - safety_penalty))',
    },
  },
}];`;

const assembleFinal = addNode({
  name: 'Assemble Final Report',
  type: 'n8n-nodes-base.code',
  typeVersion: 2,
  position: [X_STEP * 29, Y_CENTER],
  parameters: {
    mode: 'runOnceForAllItems',
    language: 'javaScript',
    jsCode: assembleFinalCode,
  },
  notes: 'Shapes final API response covering fact sheet, red-flag report, plain-language layer, Trust Score, and optional side-by-side comparison.',
});

const respond200 = addNode({
  name: 'Respond 200 Report',
  type: 'n8n-nodes-base.respondToWebhook',
  typeVersion: 1.1,
  position: [X_STEP * 30, Y_CENTER],
  parameters: {
    respondWith: 'json',
    responseBody: '={{ $json }}',
    options: {
      responseCode: 200,
      responseHeaders: {
        entries: [
          { name: 'Content-Type', value: 'application/json' },
          { name: 'Access-Control-Allow-Origin', value: '*' },
        ],
      },
    },
  },
});

// Shared error responder for all fallible LLM nodes (maps cause -> 5xx, sanitizes internals)
const respond5xx = addNode({
  name: 'Respond 5xx Pipeline Error',
  type: 'n8n-nodes-base.respondToWebhook',
  typeVersion: 1.1,
  position: [X_STEP * 21, Y_CENTER + 480],
  parameters: {
    respondWith: 'json',
    responseBody: `={{ (() => {
  const err = $json.error ?? {};
  const msg = String(err.message || $json.message || '');
  const stage = err.node?.name || 'pipeline_step';
  if (/timeout|timed out|etimedout/i.test(msg)) {
    return { error: 'upstream_timeout', message: 'An upstream AI or scraping service timed out.', failed_stage: stage, request_id: $execution.id };
  }
  if (/429|rate limit|too many requests/i.test(msg)) {
    return { error: 'service_unavailable', message: 'Upstream AI service rate limit reached. Please retry shortly.', failed_stage: stage, request_id: $execution.id };
  }
  if (/gemini|google|palm|openai|anthropic|llm|parse|schema|401|403/i.test(msg)) {
    return { error: 'upstream_error', message: 'AI model step failed. Verify API credentials and try again.', failed_stage: stage, request_id: $execution.id };
  }
  return { error: 'internal_error', message: 'Product verification pipeline encountered an unexpected error.', failed_stage: stage, request_id: $execution.id };
})() }}`,
    options: {
      responseCode: `={{ (() => {
  const msg = String($json.error?.message || $json.message || '');
  if (/timeout|timed out|etimedout/i.test(msg)) return 504;
  if (/429|rate limit|too many requests/i.test(msg)) return 503;
  if (/gemini|google|palm|openai|anthropic|llm|parse|schema|401|403/i.test(msg)) return 502;
  return 500;
})() }}`,
      responseHeaders: {
        entries: [
          { name: 'Content-Type', value: 'application/json' },
          { name: 'Access-Control-Allow-Origin', value: '*' },
        ],
      },
    },
  },
  notes: 'Unified sanitized 5xx responder wired from output(1) of all fallible LLM chains.',
});

// Shared Google Gemini Chat Model sub-nodes
const modelDet = addNode({
  name: 'Gemini Model (Deterministic)',
  type: '@n8n/n8n-nodes-langchain.lmChatGoogleGemini',
  typeVersion: 1.2,
  position: [X_STEP * 15, Y_CENTER + 480],
  credentials: GEMINI_CRED,
  parameters: {
    modelName: 'models/gemini-3.1-flash-lite',
    options: {
      temperature: 0,
      maxOutputTokens: 16384,
    },
  },
  notes: 'Temperature 0 for identity resolution, structured extraction, conflict checks, claim audits, and JSON auto-fix.',
});

const modelNarr = addNode({
  name: 'Gemini Model (Narrative)',
  type: '@n8n/n8n-nodes-langchain.lmChatGoogleGemini',
  typeVersion: 1.2,
  position: [X_STEP * 26, Y_CENTER + 480],
  credentials: GEMINI_CRED,
  parameters: {
    modelName: 'models/gemini-3.1-flash-lite',
    options: {
      temperature: 0.2,
      maxOutputTokens: 8192,
    },
  },
  notes: 'Temperature 0.2 for plain-language summaries, Hindi/Gujarati translation, and grounded comparison narratives.',
});

// ============================================================================
// CONNECTIONS
// ============================================================================
// Stage 1
connect(webhook, validatePayload);
connect(validatePayload, ifValid);
connect(ifValid, expandInputs, 'main', 0, 0);
connect(ifValid, respond400, 'main', 1, 0);

connect(expandInputs, switchInput);
connect(switchInput, scrapeSubmittedUrl, 'main', 0, 0);
connect(switchInput, lookupBarcode, 'main', 1, 0);
connect(switchInput, mergeResolved, 'main', 2, 2);
connect(switchInput, mergeResolved, 'main', 3, 3);
connect(scrapeSubmittedUrl, mergeResolved, 'main', 0, 0);
connect(lookupBarcode, mergeResolved, 'main', 0, 1);

connect(mergeResolved, prepareSeed);
connect(prepareSeed, resolveIdentity);
connect(resolveIdentity, normalizeResolved, 'main', 0, 0);
connect(resolveIdentity, respond5xx, 'main', 1, 0);

// Stage 2 (5 parallel branches -> Merge)
connect(normalizeResolved, fetchMarketplace);
connect(normalizeResolved, fetchOFF);
connect(normalizeResolved, fetchOBF);
connect(normalizeResolved, fetchManufacturer);
connect(normalizeResolved, fetchReviews);

connect(fetchMarketplace, mergeSources, 'main', 0, 0);
connect(fetchOFF, mergeSources, 'main', 0, 1);
connect(fetchOBF, mergeSources, 'main', 0, 2);
connect(fetchManufacturer, mergeSources, 'main', 0, 3);
connect(fetchReviews, mergeSources, 'main', 0, 4);

connect(mergeSources, buildSourceBundle);
connect(buildSourceBundle, hasCanonicalUrl);
connect(hasCanonicalUrl, scrapeCanonical, 'main', 0, 0);
connect(hasCanonicalUrl, mergePageScrape, 'main', 1, 1);
connect(scrapeCanonical, mergePageScrape, 'main', 0, 0);

// Stage 3
connect(mergePageScrape, prepExtraction);
connect(prepExtraction, extractFacts);
connect(extractFacts, normalizeAndGaps, 'main', 0, 0);
connect(extractFacts, respond5xx, 'main', 1, 0);

// Stage 4b & 5
connect(normalizeAndGaps, detectSemanticConflicts);
connect(detectSemanticConflicts, expandClaims, 'main', 0, 0);
connect(detectSemanticConflicts, respond5xx, 'main', 1, 0);

connect(expandClaims, hasClaims);
connect(hasClaims, verifyClaims, 'main', 0, 0);
connect(hasClaims, mergeVerifiedClaims, 'main', 1, 1);
connect(verifyClaims, mergeVerifiedClaims, 'main', 0, 0);
connect(verifyClaims, respond5xx, 'main', 1, 0);
connect(mergeVerifiedClaims, aggregateScore);

// Stage 6
connect(aggregateScore, generatePlainLang);
connect(generatePlainLang, buildMatrix, 'main', 0, 0);
connect(generatePlainLang, respond5xx, 'main', 1, 0);

// Stage 7 & 8
connect(buildMatrix, needsNarrative);
connect(needsNarrative, generateNarrative, 'main', 0, 0);
connect(needsNarrative, assembleFinal, 'main', 1, 0);
connect(generateNarrative, assembleFinal, 'main', 0, 0);
connect(generateNarrative, respond5xx, 'main', 1, 0);
connect(assembleFinal, respond200);

// AI Sub-node Connections (FROM sub-node TO parent)
[
  resolveIdentity,
  identityParser,
  extractFacts,
  extractionParser,
  detectSemanticConflicts,
  conflictsParser,
  verifyClaims,
  claimParser,
].forEach(target => connect(modelDet, target, 'ai_languageModel', 0, 0));

[
  generatePlainLang,
  plainLangParser,
  generateNarrative,
  narrativeParser,
].forEach(target => connect(modelNarr, target, 'ai_languageModel', 0, 0));

connect(identityParser, resolveIdentity, 'ai_outputParser', 0, 0);
connect(extractionParser, extractFacts, 'ai_outputParser', 0, 0);
connect(conflictsParser, detectSemanticConflicts, 'ai_outputParser', 0, 0);
connect(claimParser, verifyClaims, 'ai_outputParser', 0, 0);
connect(plainLangParser, generatePlainLang, 'ai_outputParser', 0, 0);
connect(narrativeParser, generateNarrative, 'ai_outputParser', 0, 0);

const workflow = {
  name: 'AI Product Truth Checker - Full Pipeline',
  nodes,
  connections,
  pinData: {},
  settings: {
    executionOrder: 'v1',
  },
  active: false,
};

const outPath = path.join(__dirname, 'product_truth_checker.json');
fs.writeFileSync(outPath, JSON.stringify(workflow, null, 2), 'utf8');
const minOutPath = path.join(__dirname, 'product_truth_checker.min.json');
fs.writeFileSync(minOutPath, JSON.stringify(workflow), 'utf8');
console.log(`Wrote ${outPath} and ${minOutPath} with ${nodes.length} nodes.`);
