import type { ProductCategory, ProductReportRecord, SourceRecord } from '@/types/report';

export function formatCategoryLabel(category: ProductCategory): string {
  switch (category) {
    case 'electronics':
      return 'Electronics';
    case 'cosmetics':
      return 'Cosmetics';
    case 'packaged_food':
      return 'Packaged food';
  }
}

export function formatDateShort(iso: string | undefined | null): string {
  if (!iso) return 'Date unavailable';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ts));
}

export function extractHostname(rawUrl: string | undefined | null): string {
  if (!rawUrl) return 'Source unavailable';
  try {
    return new URL(rawUrl).hostname.replace(/^www\./i, '');
  } catch {
    return rawUrl;
  }
}

export function formatSourceKeyLabel(key: string): string {
  const map: Record<string, string> = {
    serpapi_marketplace: 'Marketplace listings',
    serpapi_shopping: 'Cross-site price comparison',
    open_food_facts: 'Open Food Facts',
    open_beauty_facts: 'Open Beauty Facts',
    serpapi_manufacturer_reg: 'Manufacturer & regulatory',
    serpapi_reviews: 'Independent & community reviews',
    firecrawl_canonical_page: 'Canonical product page',
    submitted_url: 'Submitted product page',
    barcode_open_food_facts: 'Open Food Facts barcode',
    barcode_open_beauty_facts: 'Open Beauty Facts barcode',
    vision_scan: 'Scanned product image (Gemini Vision)',
  };
  return map[key] || key.replace(/_/g, ' ');
}

/**
 * Computes checklist completeness using DESIGN.md formula:
 * 100 * verified applicable fields / total applicable fields.
 * Zero denominator returns null ("Not available").
 */
export function computeCoveragePercent(present: number, total: number): number | null {
  if (!total || total <= 0) return null;
  return Math.round((present / total) * 100);
}

/**
 * Builds a stable source ID map (S1, S2, ...) so every claim, flag, and spec row
 * resolves to a traceable citation link even for raw live n8n webhook payloads.
 */
export function getSourcesCatalog(product: ProductReportRecord): SourceRecord[] {
  if (product.sources_catalog && product.sources_catalog.length > 0) {
    return product.sources_catalog;
  }

  const seenUrls = new Map<string, SourceRecord>();
  const pushUrl = (url: string | undefined, sourceType: string, titleHint?: string, date?: string) => {
    if (!url || !/^https?:\/\//i.test(url)) return;
    if (seenUrls.has(url)) return;
    const id = `S${seenUrls.size + 1}`;
    const host = extractHostname(url);
    seenUrls.set(url, {
      id,
      source_key: sourceType,
      source_type: sourceType,
      publisher: host,
      title: titleHint || host,
      url,
      retrieved_at: product.fact_sheet.date_scraped || new Date().toISOString(),
      published_date: date,
      status: 'ok',
    });
  };

  if (product.fact_sheet.manufacturer_info.source_url) {
    pushUrl(
      product.fact_sheet.manufacturer_info.source_url,
      'manufacturer',
      product.fact_sheet.manufacturer_info.name || 'Manufacturer specification'
    );
  }
  product.fact_sheet.specs.forEach((s) => pushUrl(s.source_url, s.source_type));
  product.fact_sheet.price_observations.forEach((p) => pushUrl(p.source_url, p.source_type));
  product.fact_sheet.certifications.forEach((c) => pushUrl(c.source_url, c.source_type, c.name));
  product.fact_sheet.ingredients.forEach((i) => pushUrl(i.source_url, 'ingredient_source'));
  product.fact_sheet.nutrition_facts.forEach((n) => pushUrl(n.source_url, 'nutrition_source'));
  product.verified_claims.forEach((vc) => {
    pushUrl(vc.claim_source_url, 'listing');
    vc.evidence_quotes.forEach((eq) => pushUrl(eq.source_url, eq.source_type));
  });
  product.red_flags.flags.forEach((flag) => {
    flag.source_evidence.forEach((se) => pushUrl(se.source_url, se.source_type || 'evidence'));
  });

  return Array.from(seenUrls.values());
}

export function findSourceId(catalog: SourceRecord[], url: string | undefined): string | null {
  if (!url) return null;
  const hit = catalog.find((s) => s.url === url);
  return hit ? hit.id : null;
}

export function humanizeFieldName(field: string): string {
  const map: Record<string, string> = {
    brand: 'Brand',
    model: 'Model',
    price: 'Price',
    battery: 'Battery / playback',
    battery_hours: 'Battery playback time',
    battery_mah: 'Battery capacity',
    charging_minutes: 'Charging time',
    driver_mm: 'Driver size',
    volume_ml: 'Net volume',
    weight_g: 'Net weight',
    storage_gb: 'Storage capacity',
    spf: 'SPF rating',
    warranty: 'Warranty',
    certifications: 'Safety certifications',
    manufacturer_info: 'Manufacturer details',
    safety_rating: 'Ingress / electrical rating',
    ingredients: 'Ingredient list (INCI)',
    expiry_or_shelf_life: 'Expiry / shelf life',
    allergens: 'Allergens',
    nutrition_facts: 'Nutrition facts',
    net_quantity: 'Net quantity',
    listing_last_updated: 'Listing freshness date',
    claim: 'Marketing claim',
    water_resistance: 'Water resistance',
    noise_cancellation: 'Noise cancellation',
    preservatives: 'Preservatives',
    sweeteners: 'Sweeteners',
  };
  return map[field] || field.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function humanizeFlagTitle(flagType: string, field: string): string {
  const fieldLabel = humanizeFieldName(field);
  switch (flagType) {
    case 'safety_watchlist':
      return `Watchlist match in ${fieldLabel.toLowerCase()}`;
    case 'safety_missing_info':
      return `Missing ${fieldLabel.toLowerCase()}`;
    case 'missing_info':
      return `Not found: ${fieldLabel.toLowerCase()}`;
    case 'numeric_conflict':
      return `Conflicting numbers for ${fieldLabel.toLowerCase()}`;
    case 'semantic_conflict':
      return `Conflicting wording on ${fieldLabel.toLowerCase()}`;
    case 'safety_semantic_conflict':
      return `Safety wording mismatch on ${fieldLabel.toLowerCase()}`;
    case 'price_variance':
      return 'Wide price spread across listings';
    case 'outdated_info':
      return 'Freshness check warning';
    case 'claim_contradicted':
      return 'Marketing claim contradicted';
    case 'claim_unsupported':
      return 'Marketing claim could not be verified';
    case 'claim_vague':
      return 'Vague or untestable claim';
    default:
      return `${fieldLabel} review`;
  }
}

export function formatCurrency(amount: number | undefined | null, currency = 'INR'): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return 'Not found';
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export function isValidHttpUrl(input: string): boolean {
  try {
    const parsed = new URL(input.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidWebhookUrl(input: string): boolean {
  const trimmed = input.trim();
  if (/^\/(?!\/)/.test(trimmed)) return true;
  return isValidHttpUrl(trimmed);
}

export function isValidBarcode(input: string): boolean {
  return /^\d{6,14}$/.test(input.trim());
}
