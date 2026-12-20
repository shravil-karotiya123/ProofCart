export type InputMode = 'product' | 'url' | 'barcode' | 'image';
export type ProofCartFeature =
  | 'conflict_alerts'
  | 'evidence_compare'
  | 'claim_verifier'
  | 'source_fact_sheet';
export type ProductCategory = 'electronics' | 'cosmetics' | 'packaged_food';
export type RequestedCategory = 'auto' | ProductCategory;
export type SupportedLanguage =
  | 'en'
  | 'hi'
  | 'gu'
  | 'mr'
  | 'ta'
  | 'te'
  | 'bn'
  | 'kn'
  | 'ml'
  | 'pa'
  | 'es'
  | 'fr';

export type ClaimVerdict = 'Supported' | 'Unsupported' | 'Contradicted' | 'Vague';
export type ClaimType =
  | 'safety'
  | 'regulatory'
  | 'ingredient'
  | 'performance'
  | 'sustainability'
  | 'other';

export type FlagSeverity = 'critical' | 'high' | 'medium' | 'low';

export type SourceAvailability =
  | 'ok'
  | 'failed'
  | 'no_match'
  | 'not_applicable'
  | 'unavailable';

export interface PriceObservation {
  amount?: number;
  currency?: string;
  raw: string;
  source_url: string;
  source_type: string;
  normalized_amount?: number | null;
  normalized_currency?: string;
}

export interface PriceComparisonOffer {
  store: string;
  title: string;
  price_raw: string;
  extracted_price: number | null;
  currency: string;
  link: string;
  delivery: string;
  rating: number | null;
  reviews: number | null;
  thumbnail: string;
}

export interface ReviewSnippet {
  platform: string;
  title: string;
  url: string;
  snippet: string;
  date?: string;
  source_type?: string;
}

export interface ReviewPlatformSummary {
  platform: string;
  sentiment: 'positive' | 'mixed' | 'negative';
  summary: string;
  source_url?: string;
}

export interface ReviewSummaryPayload {
  overall_summary: string;
  pros: string[];
  cons: string[];
  recurring_complaints: string[];
  by_platform: ReviewPlatformSummary[];
  sample_size: number;
}

export interface SpecEntry {
  name: string;
  value: string;
  unit?: string;
  raw_text?: string;
  source_url: string;
  source_type: string;
  normalized_value?: number | null;
  normalized_unit?: string;
  canonical_key?: string;
}

export interface IngredientEntry {
  name: string;
  source_url: string;
}

export interface NutritionEntry {
  name: string;
  value: string;
  unit?: string;
  per_serving?: string;
  source_url: string;
}

export interface CertificationEntry {
  name: string;
  code_or_number?: string;
  source_url: string;
  source_type: string;
}

export interface RawClaimEntry {
  claim_text: string;
  claim_type: ClaimType;
  source_url: string;
  source_type: string;
}

export interface EvidenceQuote {
  source_url: string;
  source_type?: string;
  quote?: string;
  value?: string;
  date?: string;
  label?: string;
}

export interface VerifiedClaim {
  claim_text: string;
  claim_type: ClaimType;
  claim_source_url: string;
  verdict: ClaimVerdict;
  severity: FlagSeverity;
  could_not_verify: boolean;
  reasoning: string;
  evidence_quotes: Array<{
    source_url: string;
    source_type: string;
    quote: string;
  }>;
  missing_evidence: string[];
}

export interface RedFlagItem {
  flag_type: string;
  severity: FlagSeverity;
  is_safety_flag: boolean;
  field: string;
  title?: string;
  message: string;
  could_not_verify: boolean;
  source_evidence: EvidenceQuote[];
}

export interface RedFlagReport {
  total_flags: number;
  by_severity: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  safety_flag_count: number;
  could_not_verify_count: number;
  uncertainty_notes: string[];
  flags: RedFlagItem[];
}

export interface FactSheet {
  brand: string;
  model: string;
  variant: string;
  category: ProductCategory;
  seller: string;
  price_observations: PriceObservation[];
  manufacturer_info: {
    name: string;
    address_or_country: string;
    source_url: string;
  };
  warranty: {
    value: string;
    months?: number;
    source_url: string;
  };
  expiry_or_shelf_life: {
    value: string;
    source_url: string;
  };
  listing_last_updated: string;
  date_scraped: string;
  specs: SpecEntry[];
  ingredients: IngredientEntry[];
  allergens: IngredientEntry[];
  nutrition_facts: NutritionEntry[];
  certifications: CertificationEntry[];
  claims: RawClaimEntry[];
  jargon_terms: string[];
}

export interface SourceHealthEntry {
  status: SourceAvailability;
  count: number;
  error?: string | null;
}

export interface SourceRecord {
  id: string; // stable ID like S1, S2...
  source_key: string;
  source_type: string;
  publisher: string;
  title: string;
  url: string;
  retrieved_at: string;
  published_date?: string;
  status: SourceAvailability;
  excerpt?: string;
}

export interface JargonExplanation {
  term: string;
  simple_explanation: string;
  why_it_matters: string;
}

export interface PlainLanguageSummary {
  language: SupportedLanguage;
  what_this_means_for_you: string;
  jargon_explanations: JargonExplanation[];
  top_takeaways: string[];
  safety_highlights: string[];
}

export interface TrustScoreBreakdown {
  overall_score: number;
  formula: string;
  checklist_version?: string;
  breakdown: {
    completeness_score: {
      value: number;
      weight: number;
      present: number;
      total: number;
    };
    claim_support_score: {
      value: number;
      weight: number;
      status: 'verified' | 'no_claims_extracted';
    };
    source_agreement_score: {
      value: number;
      weight: number;
      status: 'cross_checked' | 'insufficient_sources_to_cross_check';
      numeric_conflicts: number;
      semantic_conflicts: number;
    };
    freshness_score: {
      value: number;
      weight: number;
      status: string;
      days_since_update: number | null;
    };
    safety_penalty: {
      value: number;
      critical_safety_flags: number;
      missing_certifications: number;
      max_cap: number;
    };
  };
}

export interface ProductReportRecord {
  product_index: number;
  canonical_name: string;
  category: ProductCategory;
  barcode?: string;
  source_health: Record<string, SourceHealthEntry>;
  successful_source_count: number;
  fact_sheet: FactSheet;
  verified_claims: VerifiedClaim[];
  claim_counts: {
    total: number;
    supported: number;
    vague: number;
    unsupported: number;
    contradicted: number;
  };
  red_flags: RedFlagReport;
  trust_score: TrustScoreBreakdown;
  plain_language: PlainLanguageSummary;
  /** Optional enriched source table with stable S# IDs for direct citation links */
  sources_catalog?: SourceRecord[];
  /** Present when loaded from built-in sample dataset */
  is_sample?: boolean;
  sample_id?: string;
  /** Optional direct external product listing URL */
  product_url?: string;
  /** Present when processed through the production n8n webhook */
  execution_source?: 'live_pipeline' | 'n8n_static_data';
  feature_executed?: ProofCartFeature | null;
  n8n_request_id?: string;
  input_type?: 'text' | 'url' | 'barcode' | 'image' | null;
  vision_summary?: string;
  price_comparison?: PriceComparisonOffer[];
  review_snippets?: ReviewSnippet[];
  review_summary?: ReviewSummaryPayload | null;
  localized?: Partial<Record<SupportedLanguage, PlainLanguageSummary>>;
}

export interface ComparisonMatrixRow {
  metric: string;
  values: Array<string | number>;
}

export interface ComparisonPayload {
  matrix: {
    columns: string[];
    scoring_formula: string;
    rows: ComparisonMatrixRow[];
  };
  evidence_leader: {
    status: 'tie_within_margin' | 'clear_leader';
    margin: number;
    products: string[];
  };
  narrative: {
    headline: string;
    evidence_based_verdict: string;
    key_differences: string[];
    safety_comparison: string;
    limitations: string;
  } | null;
}

export interface CheckProductResponse {
  status: 'ok';
  request_id: string;
  mode: 'single_product' | 'comparison';
  language: SupportedLanguage;
  generated_at: string;
  fact_sheet: FactSheet | null;
  red_flag_report: RedFlagReport | null;
  plain_language: PlainLanguageSummary | null;
  trust_score: TrustScoreBreakdown | null;
  verified_claims: VerifiedClaim[] | null;
  source_health: Record<string, SourceHealthEntry> | null;
  products: ProductReportRecord[];
  comparison: ComparisonPayload | null;
  methodology: {
    uncertainty_policy: string;
    safety_priority: string;
    scoring_formula: string;
  };
  is_sample?: boolean;
  execution_source?: 'live_pipeline' | 'n8n_static_data';
  feature_executed?: ProofCartFeature | null;
  feature_summary?: Record<string, unknown> | null;
  input_type?: 'text' | 'url' | 'barcode' | 'image' | null;
  vision_summary?: string | null;
  price_comparison?: PriceComparisonOffer[] | null;
  review_snippets?: ReviewSnippet[] | null;
  review_summary?: ReviewSummaryPayload | null;
}

export interface DisambiguationOption {
  id: string;
  sample_id: string;
  brand: string;
  model: string;
  variant: string;
  canonical_name: string;
  category: ProductCategory;
  barcode?: string;
  summary_note: string;
}

export interface CheckRequestDraft {
  mode: InputMode;
  value: string;
  category: RequestedCategory;
  language: SupportedLanguage;
  imageBase64?: string;
  imageMime?: 'image/jpeg' | 'image/png' | 'image/webp';
  imagePreviewUrl?: string;
  imageFileName?: string;
}

export interface HistoryEntry {
  id: string;
  canonical_name: string;
  brand: string;
  variant: string;
  category: ProductCategory;
  checked_at: string;
  overall_score: number;
  completeness_present: number;
  completeness_total: number;
  safety_flag_count: number;
  is_sample: boolean;
  response: CheckProductResponse;
}

export interface ProofCartSettings {
  webhookUrl: string;
  preferSampleMode: boolean;
  defaultLanguage: SupportedLanguage;
  settingsVersion?: number;
}
