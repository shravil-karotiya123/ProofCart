import {
  SAMPLE_DISAMBIGUATION,
  buildComparisonPayload,
  createSingleSampleResponse,
  localizeProduct,
} from '@/data/sampleReports';
import { SHOWCASE_PRODUCTS, buildShowcaseReport } from '@/data/showcaseCatalog';
import { isValidWebhookUrl } from '@/lib/format';
import type {
  CheckProductResponse,
  CheckRequestDraft,
  DisambiguationOption,
  ProductReportRecord,
  ProofCartFeature,
  ProofCartSettings,
  RequestedCategory,
  SupportedLanguage,
} from '@/types/report';

export interface CheckApiResult {
  kind: 'report' | 'disambiguate' | 'not_found';
  response?: CheckProductResponse;
  options?: DisambiguationOption[];
  message?: string;
}

const ALL_DISAMBIGUATION: DisambiguationOption[] = [
  ...SAMPLE_DISAMBIGUATION,
  ...SHOWCASE_PRODUCTS.map((p, idx) => ({
    id: `sc-${idx}`,
    sample_id: p.id,
    brand: p.brand,
    model: p.shortTitle,
    variant: p.variant,
    canonical_name: p.fullTitle,
    category: p.reportCategory,
    summary_note: p.auditLine,
  })),
];

export function findSampleMatches(draft: CheckRequestDraft): DisambiguationOption[] {
  const q = draft.value.trim().toLowerCase();
  if (!q) return [];

  if (draft.mode === 'barcode') {
    return ALL_DISAMBIGUATION.filter((opt) => opt.barcode === q);
  }

  if (draft.mode === 'url') {
    if (/airdopes|b094h74n8r/i.test(q)) {
      return ALL_DISAMBIGUATION.filter((o) => o.sample_id === 'boat-airdopes-141');
    }
    if (/vs104/i.test(q)) {
      return ALL_DISAMBIGUATION.filter((o) => o.sample_id === 'noise-buds-vs104-max');
    }
    if (/derma|sali|acne/i.test(q)) {
      return ALL_DISAMBIGUATION.filter((o) => o.sample_id === 'dermaco-salicinamide-wash');
    }
    if (/spf|sunscreen/i.test(q)) {
      return ALL_DISAMBIGUATION.filter((o) => o.category === 'cosmetics');
    }
    if (/lg|qned/i.test(q)) {
      return ALL_DISAMBIGUATION.filter((o) => o.sample_id === 'lg-qned-ai-tv');
    }
    if (/granola|nutricrunch|8901030865279/i.test(q)) {
      return ALL_DISAMBIGUATION.filter((o) => o.sample_id === 'nutricrunch-granola');
    }
    return [];
  }

  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];

  return ALL_DISAMBIGUATION.filter((opt) => {
    if (draft.category !== 'auto' && opt.category !== draft.category) return false;
    const hay = `${opt.brand} ${opt.model} ${opt.variant} ${opt.canonical_name} ${opt.category}`.toLowerCase();
    return tokens.every((tok) => hay.includes(tok));
  });
}

function toWebhookLanguage(lang: SupportedLanguage): 'en' | 'hi' | 'gu' {
  return lang === 'hi' || lang === 'gu' ? lang : 'en';
}

function buildWebhookPayload(draft: CheckRequestDraft) {
  const base: Record<string, string> = {
    category: draft.category,
    language: toWebhookLanguage(draft.language),
  };
  const trimmed = draft.value.trim();
  if (draft.mode === 'image' && draft.imageBase64) {
    base.image_base64 = draft.imageBase64;
    base.image_mime = draft.imageMime || 'image/jpeg';
    if (trimmed && trimmed !== draft.imageFileName) {
      base.product_hint = trimmed;
    }
  } else if (draft.mode === 'url') {
    base.url = trimmed;
  } else if (draft.mode === 'barcode') {
    base.barcode = trimmed;
  } else {
    base.product = trimmed;
  }
  return base;
}

export function createAnySampleResponse(
  sampleId: string,
  language: SupportedLanguage = 'en'
): CheckProductResponse | null {
  const base = createSingleSampleResponse(sampleId, language);
  if (base) return base;

  const showcase = buildShowcaseReport(sampleId);
  if (!showcase) return null;
  const localized = localizeProduct(showcase, language);
  return {
    status: 'ok',
    request_id: `sample-${sampleId}-${Date.now()}`,
    mode: 'single_product',
    language,
    generated_at: new Date().toISOString(),
    fact_sheet: localized.fact_sheet,
    red_flag_report: localized.red_flags,
    plain_language: localized.plain_language,
    trust_score: localized.trust_score,
    verified_claims: localized.verified_claims,
    source_health: localized.source_health,
    products: [localized],
    comparison: null,
    methodology: {
      uncertainty_policy:
        'Unverified fields and unsupported claims are explicitly labeled "Could not verify" rather than inferred.',
      safety_priority:
        'Health, safety, banned-ingredient watchlist matches, and missing regulatory certifications are sorted first and penalized up to 30 points.',
      scoring_formula: localized.trust_score.formula,
    },
    is_sample: true,
  };
}

export async function runProductCheck(
  draft: CheckRequestDraft,
  settings: ProofCartSettings,
  signal?: AbortSignal
): Promise<CheckApiResult> {
  const useLive = !settings.preferSampleMode && isValidWebhookUrl(settings.webhookUrl);

  if (useLive) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);
    const onAbort = () => controller.abort();
    signal?.addEventListener('abort', onAbort, { once: true });

    try {
      const res = await fetch(settings.webhookUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildWebhookPayload(draft)),
        signal: controller.signal,
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          data?.message ||
          `Report could not be generated (HTTP ${res.status}). Check your n8n webhook credentials and try again.`;
        throw new Error(msg);
      }

      if (!data || !Array.isArray(data.products) || data.products.length === 0) {
        throw new Error('The webhook returned an unexpected response format.');
      }

      return {
        kind: 'report',
        response: {
          ...data,
          execution_source: data.execution_source || 'live_pipeline',
          is_sample: Boolean(data.is_sample),
        } as CheckProductResponse,
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError' && !signal?.aborted) {
        throw new Error('The live n8n pipeline timed out after 90 seconds. Please retry.');
      }
      throw err;
    } finally {
      window.clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onAbort);
    }
  }

  if (draft.mode === 'image') {
    return {
      kind: 'not_found',
      message:
        'Image scanning uses the live n8n pipeline (Gemini Vision + SerpAPI Shopping). Disable Sample mode in Settings and connect your webhook URL to scan product photos.',
    };
  }

  const matches = findSampleMatches(draft);
  if (matches.length === 0) {
    return {
      kind: 'not_found',
      message:
        'No matching product found in the built-in sample library. Try clicking one of the products below, searching "boAt", "Noise", "LG QNED", or "Derma Co", or connect your live n8n webhook.',
    };
  }
  if (matches.length > 1) {
    return {
      kind: 'disambiguate',
      options: matches,
    };
  }

  const response = createAnySampleResponse(matches[0].sample_id, draft.language);
  if (!response) {
    return { kind: 'not_found', message: 'No matching product found.' };
  }
  return { kind: 'report', response };
}

export async function runFeatureCheck(
  feature: Exclude<ProofCartFeature, 'evidence_compare'>,
  sampleId: string,
  language: SupportedLanguage,
  settings: ProofCartSettings,
  signal?: AbortSignal
): Promise<CheckProductResponse | null> {
  const staticResp = createAnySampleResponse(sampleId, language);
  if (!staticResp || !staticResp.products[0]) return null;

  const useLive = !settings.preferSampleMode && isValidWebhookUrl(settings.webhookUrl);
  if (!useLive) {
    return staticResp;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 30000);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const res = await fetch(settings.webhookUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        feature,
        language: toWebhookLanguage(language),
        static_product: staticResp.products[0],
      }),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg =
        data?.message ||
        `n8n webhook returned HTTP ${res.status} while running ${feature.replace(/_/g, ' ')}.`;
      throw new Error(msg);
    }

    if (!data || !Array.isArray(data.products) || data.products.length === 0) {
      throw new Error('The n8n webhook returned an unexpected response format.');
    }

    const requestId = String(data.request_id || '');
    const enrichedProducts = data.products.map((p: ProductReportRecord) => ({
      ...p,
      is_sample: true,
      execution_source: data.execution_source || 'n8n_static_data',
      feature_executed: data.feature_executed || feature,
      n8n_request_id: requestId || p.n8n_request_id,
    }));

    return {
      ...data,
      products: enrichedProducts,
      is_sample: true,
      execution_source: data.execution_source || 'n8n_static_data',
      feature_executed: data.feature_executed || feature,
    } as CheckProductResponse;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError' && !signal?.aborted) {
      throw new Error(`Request timed out waiting for the n8n webhook (${feature.replace(/_/g, ' ')}). Please retry.`);
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onAbort);
  }
}

export async function runComparisonCheck(
  items: Array<{ sample_id?: string; product?: string; category?: RequestedCategory }>,
  language: SupportedLanguage,
  settings: ProofCartSettings,
  signal?: AbortSignal
): Promise<CheckProductResponse> {
  const useLive = !settings.preferSampleMode && isValidWebhookUrl(settings.webhookUrl);
  const allSample = items.every((i) => Boolean(i.sample_id));

  if (useLive && allSample) {
    const staticProducts: ProductReportRecord[] = items
      .slice(0, 3)
      .map((item, idx) => {
        if (!item.sample_id) return null;
        const single = buildShowcaseReport(item.sample_id);
        if (!single) return null;
        return { ...localizeProduct(single, language), product_index: idx };
      })
      .filter((p): p is ProductReportRecord => p !== null);

    if (staticProducts.length >= 2) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 30000);
      const onAbort = () => controller.abort();
      signal?.addEventListener('abort', onAbort, { once: true });
      try {
        const res = await fetch(settings.webhookUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            feature: 'evidence_compare',
            language: toWebhookLanguage(language),
            static_products: staticProducts,
          }),
          signal: controller.signal,
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !Array.isArray(data.products)) {
          throw new Error(data?.message || `Comparison could not be generated (HTTP ${res.status}).`);
        }
        const requestId = String(data.request_id || '');
        return {
          ...data,
          products: data.products.map((p: ProductReportRecord) => ({
            ...p,
            is_sample: true,
            execution_source: data.execution_source || 'n8n_static_data',
            feature_executed: data.feature_executed || 'evidence_compare',
            n8n_request_id: requestId || p.n8n_request_id,
          })),
          is_sample: true,
          execution_source: data.execution_source || 'n8n_static_data',
          feature_executed: data.feature_executed || 'evidence_compare',
        } as CheckProductResponse;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError' && !signal?.aborted) {
          throw new Error('Request timed out waiting for the n8n webhook (evidence compare). Please retry.');
        }
        throw err;
      } finally {
        window.clearTimeout(timeoutId);
        signal?.removeEventListener('abort', onAbort);
      }
    }
  }

  if (useLive && !allSample) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 120000);
    const onAbort = () => controller.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    try {
      const res = await fetch(settings.webhookUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          products: items.slice(0, 3).map((i) => ({
            product: i.product || '',
            ...(i.category && i.category !== 'auto' ? { category: i.category } : {}),
          })),
          language: toWebhookLanguage(language),
        }),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !Array.isArray(data.products)) {
        throw new Error(data?.message || `Comparison could not be generated (HTTP ${res.status}).`);
      }
      return {
        ...data,
        execution_source: data.execution_source || 'live_pipeline',
        is_sample: false,
      } as CheckProductResponse;
    } finally {
      window.clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onAbort);
    }
  }

  const products: ProductReportRecord[] = items
    .slice(0, 3)
    .map((item, idx) => {
      if (!item.sample_id) return null;
      const single = buildShowcaseReport(item.sample_id);
      if (!single) return null;
      return { ...localizeProduct(single, language), product_index: idx };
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
    methodology: {
      uncertainty_policy:
        'Unverified fields and unsupported claims are explicitly labeled "Could not verify" rather than inferred.',
      safety_priority:
        'Health, safety, banned-ingredient watchlist matches, and missing regulatory certifications are sorted first and penalized up to 30 points.',
      scoring_formula:
        'clamp(0, 100, round(0.35*completeness + 0.30*claim_support + 0.20*source_agreement + 0.15*freshness - safety_penalty))',
    },
    is_sample: true,
  };
}
