import { resolveAssetUrl } from '@/lib/assets';
import type { ReviewSnippet } from '@/types/report';

interface FakeReviewsModel {
  format: string;
  intercept: number;
  params: {
    ngram_min: number;
    ngram_max: number;
    sublinear_tf: boolean;
    lowercase: boolean;
    strip_accents: string | null;
    norm: string | null;
    token_pattern: string;
  };
  vocab: Record<string, [number, number]>;
}

export interface ReviewSignalToken {
  token: string;
  weight: number;
}

export interface ScoredReviewItem {
  snippet: ReviewSnippet;
  label: 'ai_like' | 'likely_human';
  aiLikeProbability: number;
  signals: ReviewSignalToken[];
  heuristics: string[];
}

export type ReviewRiskLevel = 'insufficient' | 'low' | 'moderate' | 'high';

export interface ReviewTrustAnalysis {
  sampleSize: number;
  flaggedCount: number;
  flaggedRatio: number;
  avgProbability: number;
  riskLevel: ReviewRiskLevel;
  items: ScoredReviewItem[];
  duplicatePairs: number;
}

const GENERIC_HYPE_RE =
  /\b(best product ever|life changing|changed my life|must buy|amazing product|highly recommend|totally worth|awesome product|10\/10|value for money)\b/i;
const CONCRETE_DETAIL_RE =
  /(\d+\s*(?:hr|hrs|hour|hours|day|days|week|weeks|month|months|year|years|mah|mm|gb|ml|g|kg|rs|inr|%)|₹|\$|usb|mic|battery|charge|strap|sound|bass|acne|skin|warranty|delivery|scratch|leak)/i;

let modelPromise: Promise<FakeReviewsModel> | null = null;

function loadModel(): Promise<FakeReviewsModel> {
  if (!modelPromise) {
    const url = resolveAssetUrl('models/fakereviews-model.json');
    modelPromise = fetch(url)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Could not load fake-review model (HTTP ${res.status}).`);
        }
        return res.json() as Promise<FakeReviewsModel>;
      })
      .catch((err) => {
        modelPromise = null;
        throw err;
      });
  }
  return modelPromise;
}

function tokenizeText(raw: string, lowercase: boolean): string[] {
  const base = lowercase ? raw.toLowerCase() : raw;
  const stripped = base.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  return stripped.match(/\b\w\w+\b/g) || [];
}

/**
 * Pure-JS port of wiswes/fakereviews (MIT) linear TF-IDF + Logistic Regression scoring.
 * Mirrors fakereviews/export_php.py verbatim.
 */
export function scoreTextWithModel(
  text: string,
  model: FakeReviewsModel,
  threshold = 0.5,
  topSignals = 4
): { label: 'ai_like' | 'likely_human'; probability: number; signals: ReviewSignalToken[] } {
  const clean = String(text || '').trim();
  if (!clean) {
    return { label: 'likely_human', probability: 0, signals: [] };
  }

  const tokens = tokenizeText(clean, model.params.lowercase);
  const counts = new Map<string, number>();
  for (let i = 0; i < tokens.length; i += 1) {
    const uni = tokens[i];
    counts.set(uni, (counts.get(uni) || 0) + 1);
    if (model.params.ngram_max >= 2 && i + 1 < tokens.length) {
      const bi = `${uni} ${tokens[i + 1]}`;
      counts.set(bi, (counts.get(bi) || 0) + 1);
    }
  }

  const weights: Array<[string, number, number]> = [];
  let normSq = 0;
  for (const [gram, count] of counts) {
    const entry = model.vocab[gram];
    if (!entry) continue;
    const tf = model.params.sublinear_tf ? 1 + Math.log(count) : count;
    const w = tf * entry[0];
    weights.push([gram, w, entry[1]]);
    normSq += w * w;
  }

  const l2 = Math.sqrt(normSq) || 1;
  let z = model.intercept;
  const contribs: ReviewSignalToken[] = [];
  for (const [gram, w, coef] of weights) {
    const v = w / l2;
    const contrib = v * coef;
    z += contrib;
    if (contrib > 0) {
      contribs.push({ token: gram, weight: Math.round(contrib * 1000) / 1000 });
    }
  }

  contribs.sort((a, b) => b.weight - a.weight);
  const probability = 1 / (1 + Math.exp(-z));
  return {
    label: probability >= threshold ? 'ai_like' : 'likely_human',
    probability: Math.round(probability * 10000) / 10000,
    signals: contribs.slice(0, topSignals),
  };
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const tok of a) {
    if (b.has(tok)) inter += 1;
  }
  const union = a.size + b.size - inter;
  return union > 0 ? inter / union : 0;
}

export async function analyzeReviewSnippets(
  snippets: ReviewSnippet[],
  threshold = 0.55
): Promise<ReviewTrustAnalysis> {
  const usable = (snippets || []).filter((s) => s && s.snippet && s.snippet.trim().length >= 20);
  if (usable.length === 0) {
    return {
      sampleSize: 0,
      flaggedCount: 0,
      flaggedRatio: 0,
      avgProbability: 0,
      riskLevel: 'insufficient',
      items: [],
      duplicatePairs: 0,
    };
  }

  const model = await loadModel();
  const tokenSets = usable.map(
    (s) => new Set(tokenizeText(s.snippet, true).filter((t) => t.length >= 3))
  );
  const duplicateFlags = new Array<boolean>(usable.length).fill(false);
  let duplicatePairs = 0;

  for (let i = 0; i < usable.length; i += 1) {
    for (let j = i + 1; j < usable.length; j += 1) {
      if (jaccardSimilarity(tokenSets[i], tokenSets[j]) >= 0.62) {
        duplicateFlags[i] = true;
        duplicateFlags[j] = true;
        duplicatePairs += 1;
      }
    }
  }

  const items: ScoredReviewItem[] = usable.map((snippet, idx) => {
    const ml = scoreTextWithModel(snippet.snippet, model, threshold, 4);
    const heuristics: string[] = [];
    if (duplicateFlags[idx]) heuristics.push('Near-duplicate wording across sources');
    if (GENERIC_HYPE_RE.test(snippet.snippet) && !CONCRETE_DETAIL_RE.test(snippet.snippet)) {
      heuristics.push('Generic hype without concrete specs or usage details');
    }
    if (snippet.snippet.trim().length < 60) {
      heuristics.push('Very short snippet — lower ML confidence');
    }
    return {
      snippet,
      label: ml.label,
      aiLikeProbability: ml.probability,
      signals: ml.signals,
      heuristics,
    };
  });

  items.sort((a, b) => b.aiLikeProbability - a.aiLikeProbability);

  const flaggedCount = items.filter((it) => it.label === 'ai_like').length;
  const flaggedRatio = flaggedCount / items.length;
  const avgProbability =
    items.reduce((sum, it) => sum + it.aiLikeProbability, 0) / items.length;

  let riskLevel: ReviewRiskLevel = 'low';
  if (items.length < 3) {
    riskLevel = 'insufficient';
  } else if (flaggedRatio >= 0.5 || avgProbability >= 0.62) {
    riskLevel = 'high';
  } else if (flaggedRatio >= 0.25 || duplicatePairs > 0 || avgProbability >= 0.42) {
    riskLevel = 'moderate';
  }

  return {
    sampleSize: items.length,
    flaggedCount,
    flaggedRatio,
    avgProbability,
    riskLevel,
    items,
    duplicatePairs,
  };
}
