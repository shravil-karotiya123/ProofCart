import { SHOWCASE_PRODUCTS } from '@/data/showcaseCatalog';
import { SAMPLE_DISAMBIGUATION, SAMPLE_PRODUCTS } from '@/data/sampleReports';
import { formatCategoryLabel } from '@/lib/format';
import type { ProductCategory, ProofCartFeature } from '@/types/report';

export interface SelectableProduct {
  id: string;
  title: string;
  fullTitle: string;
  brand: string;
  subtitle: string;
  category: ProductCategory;
  trustScore: number;
  price?: string;
  auditLine: string;
  image?: string;
  searchText: string;
}

export interface FeatureMeta {
  key: ProofCartFeature;
  label: string;
  shortLabel: string;
  selectionMode: 'single' | 'compare';
  description: string;
  ctaLabel: string;
  sectionId?: string;
  defaultIds: string[];
}

export const FEATURE_META: Record<ProofCartFeature, FeatureMeta> = {
  conflict_alerts: {
    key: 'conflict_alerts',
    label: 'Conflict Alerts',
    shortLabel: 'Conflicts',
    selectionMode: 'single',
    description:
      'Pick any product to check numeric conflicts, price variance, and safety gaps through the production n8n workflow.',
    ctaLabel: 'Run Conflict Alerts',
    sectionId: 'section-safety',
    defaultIds: ['boat-airdopes-141'],
  },
  evidence_compare: {
    key: 'evidence_compare',
    label: 'Evidence Compare',
    shortLabel: 'Compare',
    selectionMode: 'compare',
    description:
      'Pick 2 or 3 products to align verified evidence, conflicts, and safety disclosures side by side through n8n.',
    ctaLabel: 'Compare selected',
    defaultIds: ['boat-airdopes-141', 'noise-buds-vs104-max'],
  },
  claim_verifier: {
    key: 'claim_verifier',
    label: 'Claim Verifier',
    shortLabel: 'Claims',
    selectionMode: 'single',
    description:
      'Pick any product to audit marketing promises as Supported, Unsupported, Contradicted, or Vague via n8n.',
    ctaLabel: 'Run Claim Verifier',
    sectionId: 'section-claims',
    defaultIds: ['dermaglow-spf50'],
  },
  source_fact_sheet: {
    key: 'source_fact_sheet',
    label: 'Source Fact Sheet',
    shortLabel: 'Fact Sheet',
    selectionMode: 'single',
    description:
      'Pick any product to normalize specs, certifications, and S# source citations through the n8n workflow.',
    ctaLabel: 'Open Fact Sheet',
    sectionId: 'section-facts',
    defaultIds: ['lg-qned-ai-tv'],
  },
};

export const FEATURE_ORDER: ProofCartFeature[] = [
  'conflict_alerts',
  'evidence_compare',
  'claim_verifier',
  'source_fact_sheet',
];

export function getSelectableCatalogProducts(): SelectableProduct[] {
  const map = new Map<string, SelectableProduct>();

  for (const p of SHOWCASE_PRODUCTS) {
    map.set(p.id, {
      id: p.id,
      title: p.shortTitle,
      fullTitle: p.fullTitle,
      brand: p.brand,
      subtitle: `${p.brand} · ${p.price} · Score ${p.trustScore}/100`,
      category: p.reportCategory,
      trustScore: p.trustScore,
      price: p.price,
      auditLine: p.auditLine,
      image: p.image,
      searchText: `${p.id} ${p.brand} ${p.shortTitle} ${p.fullTitle} ${p.variant} ${p.reportCategory} ${p.auditLine}`.toLowerCase(),
    });
  }

  for (const opt of SAMPLE_DISAMBIGUATION) {
    if (map.has(opt.sample_id)) continue;
    const record = SAMPLE_PRODUCTS[opt.sample_id];
    const score = record?.trust_score.overall_score ?? 0;
    const firstPrice = record?.fact_sheet.price_observations[0]?.raw;
    map.set(opt.sample_id, {
      id: opt.sample_id,
      title: `${opt.brand.replace(/\s*\(Sample\)\s*/i, '')} ${opt.model}`,
      fullTitle: opt.canonical_name,
      brand: opt.brand,
      subtitle: `${formatCategoryLabel(opt.category)}${firstPrice ? ` · ${firstPrice}` : ''} · Score ${score}/100`,
      category: opt.category,
      trustScore: score,
      price: firstPrice,
      auditLine: opt.summary_note,
      searchText: `${opt.sample_id} ${opt.brand} ${opt.model} ${opt.variant} ${opt.canonical_name} ${opt.category} ${opt.barcode || ''} ${opt.summary_note}`.toLowerCase(),
    });
  }

  return Array.from(map.values());
}
