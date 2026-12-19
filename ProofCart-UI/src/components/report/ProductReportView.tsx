import { useState } from 'react';
import { AlertTriangle, ArrowLeft, ExternalLink, Printer } from 'lucide-react';
import { Button, SampleDataNotice } from '@/components/ui/Primitives';
import { SHOWCASE_PRODUCTS } from '@/data/showcaseCatalog';
import { EvidenceRail } from '@/components/report/EvidenceRail';
import { SafetyFlagsPanel } from '@/components/report/SafetyFlagsPanel';
import { RedFlagsList } from '@/components/report/RedFlagsList';
import { PriceComparisonPanel } from '@/components/report/PriceComparisonPanel';
import { ClaimReviewList } from '@/components/report/ClaimReviewList';
import { FactSheetTable } from '@/components/report/FactSheetTable';
import { JargonPanel } from '@/components/report/JargonPanel';
import { SourcesList } from '@/components/report/SourcesList';
import { formatCategoryLabel, formatDateShort, getSourcesCatalog } from '@/lib/format';
import { UI_COPY } from '@/lib/i18n';
import type { ProductReportRecord, SupportedLanguage } from '@/types/report';

interface ProductReportViewProps {
  product: ProductReportRecord;
  language: SupportedLanguage;
  backLabel?: string;
  onBack: () => void;
  onCompareProduct: () => void;
  onCheckAnother: () => void;
  onOpenSettings: () => void;
}

function resolveProductLink(product: ProductReportRecord): string | null {
  if (product.product_url && /^https?:\/\//i.test(product.product_url)) {
    return product.product_url;
  }
  if (product.sample_id) {
    const matched = SHOWCASE_PRODUCTS.find((item) => item.id === product.sample_id);
    if (matched?.productUrl) return matched.productUrl;
  }
  if (product.execution_source === 'live_pipeline') {
    const liveOfferUrl = product.price_comparison?.find((o) => /^https?:\/\//i.test(o.link))?.link;
    const livePriceUrl = product.fact_sheet.price_observations.find((p) =>
      /^https?:\/\//i.test(p.source_url) && !/\.example\//i.test(p.source_url)
    )?.source_url;
    if (livePriceUrl) return livePriceUrl;
    if (liveOfferUrl) return liveOfferUrl;
  }
  return null;
}

export function ProductReportView({
  product,
  language,
  backLabel = 'Back',
  onBack,
  onCompareProduct,
  onCheckAnother,
  onOpenSettings,
}: ProductReportViewProps) {
  const [highlightedSourceId, setHighlightedSourceId] = useState<string | null>(null);
  const copy = UI_COPY[language];
  const catalog = getSourcesCatalog(product);
  const productLink = resolveProductLink(product);

  const safetyFlags = product.red_flags.flags.filter((f) => f.is_safety_flag);
  const otherFlags = product.red_flags.flags.filter((f) => !f.is_safety_flag);

  const failedSources = Object.entries(product.source_health).filter(
    ([, h]) => h.status === 'failed' || h.status === 'unavailable'
  );

  const jumpTo = (elementId: string) => {
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const jumpToSource = (sourceId: string) => {
    setHighlightedSourceId(sourceId);
    const el = document.getElementById(`source-${sourceId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus({ preventScroll: true });
    }
    window.setTimeout(() => {
      setHighlightedSourceId((prev) => (prev === sourceId ? null : prev));
    }, 3200);
  };

  const { fact_sheet, plain_language } = product;

  return (
    <article className="mx-auto w-full max-w-page px-4 py-6 sm:py-8 sm:px-6 lg:px-10">
      {/* One-step Back navigation */}
      <div className="mb-3 no-print">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white/95 px-3.5 text-[13.5px] font-semibold text-ink shadow-sm backdrop-blur-sm hover:border-[#525CEB] hover:text-[#4A47D5] transition-colors"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{backLabel}</span>
        </button>
      </div>

      {/* Product report header */}
      <header className="rounded-3xl border border-slate-200/90 glass-panel p-4 sm:p-6 shadow-soft">
        <div className="flex flex-wrap items-center gap-2 text-[13px] font-medium text-muted">
          <span className="border border-border bg-panel px-2 py-0.5 text-ink">
            {formatCategoryLabel(product.category)}
          </span>
          {fact_sheet.brand && <span>{fact_sheet.brand}</span>}
          {fact_sheet.variant && (
            <>
              <span className="text-border">|</span>
              <span>{fact_sheet.variant}</span>
            </>
          )}
          <span className="text-border">|</span>
          <span className="tabular-nums">
            Last checked {formatDateShort(fact_sheet.date_scraped)}
          </span>
        </div>

        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <h1 className="font-display text-[26px] sm:text-[34px] lg:text-[38px] font-bold leading-[1.12] tracking-[-0.025em] text-ink max-w-[28ch]">
            {product.canonical_name}
          </h1>

          <div className="flex flex-wrap items-center gap-2.5 no-print shrink-0">
            <Button variant="secondary" size="compact" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Print report</span>
            </Button>
            {productLink ? (
              <a
                href={productLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 font-sans font-semibold whitespace-nowrap transition-all duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus bg-white text-ink border border-border hover:border-primary/50 hover:bg-primary-soft/40 min-h-[38px] px-3.5 text-[13.5px] leading-[1.3] rounded-lg"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>Open Product</span>
              </a>
            ) : (
              <Button variant="secondary" size="compact" disabled title="No direct product link configured yet">
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>Open Product</span>
              </Button>
            )}
            <Button variant="secondary" size="compact" onClick={onCheckAnother}>
              {copy.checkAnotherAction}
            </Button>
            <Button size="compact" onClick={onCompareProduct}>
              {copy.compareAction}
            </Button>
          </div>
        </div>
      </header>

      {/* Honest data provenance / partial coverage alerts */}
      <div className="mt-5 flex flex-col gap-3">
        {product.is_sample && (
          <SampleDataNotice
            onConfigureLive={onOpenSettings}
            executionSource={product.execution_source}
            requestId={product.n8n_request_id}
            featureExecuted={product.feature_executed}
          />
        )}

        {failedSources.length > 0 && (
          <div
            role="status"
            className="flex items-start gap-2.5 border border-warning-border bg-warning-bg px-4 py-3 text-[14px] text-warning"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="leading-snug">
              Some sources were unavailable ({failedSources.length} failed during collection). Results below reflect partial coverage from the remaining available sources.
            </p>
          </div>
        )}
      </div>

      {/* Desktop wide main column + narrow sticky right summary rail; mobile stacks summary on top */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="order-2 lg:order-1 lg:col-span-8 flex flex-col gap-6 min-w-0">
          {/* Plain-language summary ("What this means for you") */}
          <section
            aria-labelledby="summary-heading"
            className="rounded-2xl border border-slate-200/90 glass-panel p-5 sm:p-6 shadow-soft"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-border">
              <h2
                id="summary-heading"
                className="font-display text-[20px] sm:text-[24px] font-bold tracking-[-0.015em] text-ink"
              >
                {copy.whatThisMeans}
              </h2>
              {language !== plain_language.language && (
                <span className="text-[12px] text-muted">
                  Summary available in English for this sample item
                </span>
              )}
            </div>

            <p className="mt-4 max-w-[70ch] text-[16px] leading-[1.6] text-ink">
              {plain_language.what_this_means_for_you}
            </p>

            {plain_language.top_takeaways.length > 0 && (
              <ul className="mt-5 flex flex-col gap-2 border-t border-border pt-4">
                {plain_language.top_takeaways.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 max-w-[70ch] text-[15px] leading-[1.5] text-ink">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-primary" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 1. Safety flags FIRST (PDF & DESIGN.md priority rule) */}
          <SafetyFlagsPanel
            title={copy.safetyFirstTitle}
            safetyHighlights={plain_language.safety_highlights}
            safetyFlags={safetyFlags}
            catalog={catalog}
            onJumpToSource={jumpToSource}
          />

          {/* 2. Red flags & side-by-side conflicts */}
          <RedFlagsList
            title={copy.redFlagsTitle}
            flags={otherFlags}
            uncertaintyNotes={product.red_flags.uncertainty_notes}
            catalog={catalog}
            onJumpToSource={jumpToSource}
          />

          {/* 2b. Cross-site price comparison & scanned image summary */}
          <PriceComparisonPanel
            offers={product.price_comparison || []}
            visionSummary={product.vision_summary}
          />

          {/* 3. Claim review with filter bar & expandable source quotes */}
          <ClaimReviewList
            title={copy.claimReviewTitle}
            claims={product.verified_claims}
            catalog={catalog}
            onJumpToSource={jumpToSource}
          />

          {/* 4. Fact sheet with normalized values & explicit Not found */}
          <FactSheetTable
            title={copy.factSheetTitle}
            factSheet={fact_sheet}
            catalog={catalog}
            onJumpToSource={jumpToSource}
            notFoundLabel={copy.notFound}
          />

          {/* 5. Plain-language jargon glossary */}
          <JargonPanel title={copy.jargonTitle} items={plain_language.jargon_explanations} />

          {/* 6. Sources list with stable IDs */}
          <SourcesList
            title={copy.sourcesTitle}
            catalog={catalog}
            highlightedSourceId={highlightedSourceId}
          />
        </div>

        {/* Sticky narrow evidence summary rail */}
        <div className="order-1 lg:order-2 lg:col-span-4">
          <EvidenceRail
            product={product}
            onCompare={onCompareProduct}
            onCheckAnother={onCheckAnother}
            onJumpTo={jumpTo}
          />
        </div>
      </div>
    </article>
  );
}
