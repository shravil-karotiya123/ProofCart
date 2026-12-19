import { useState } from 'react';
import { ArrowLeft, ArrowLeftRight, Columns, List, Plus, ShieldAlert } from 'lucide-react';
import { Button, SampleDataNotice, VerdictBadge } from '@/components/ui/Primitives';
import { formatCategoryLabel } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { CheckProductResponse, ProductReportRecord } from '@/types/report';

interface ComparisonViewProps {
  response: CheckProductResponse | null;
  backLabel?: string;
  onBack: () => void;
  onOpenPicker: () => void;
  onOpenProduct: (product: ProductReportRecord) => void;
  onOpenSettings: () => void;
}

export function ComparisonView({
  response,
  backLabel = 'Back',
  onBack,
  onOpenPicker,
  onOpenProduct,
  onOpenSettings,
}: ComparisonViewProps) {
  const [mobileLayout, setMobileLayout] = useState<'table' | 'stacked'>('table');

  if (!response || !response.comparison || response.products.length < 2) {
    return (
      <section className="mx-auto w-full max-w-[960px] px-4 py-8 sm:py-16 sm:px-6">
        <div className="mb-4 no-print">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white/95 px-3.5 text-[13.5px] font-semibold text-ink shadow-sm backdrop-blur-sm hover:border-[#525CEB] hover:text-[#4A47D5] transition-colors"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{backLabel}</span>
          </button>
        </div>
        <div className="rounded-3xl border border-slate-200/90 glass-panel p-6 sm:p-12 text-center flex flex-col items-center shadow-soft">
          <div className="flex h-12 w-12 items-center justify-center border border-border bg-surface text-ink mb-4">
            <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-display text-[28px] sm:text-[36px] font-bold tracking-[-0.02em] text-ink">
            Compare 2 or 3 products fairly
          </h1>
          <p className="mt-3 max-w-[52ch] text-[16px] text-muted leading-relaxed">
            Line up verified disclosures, safety flags, claim statuses, and sources side by side — without declaring an overall winner from price or star ratings alone.
          </p>
          <Button onClick={onOpenPicker} className="mt-6">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Pick products to compare</span>
          </Button>
        </div>
      </section>
    );
  }

  const { products, comparison } = response;
  const { matrix, evidence_leader, narrative } = comparison;

  return (
    <section className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:py-8 sm:px-6 lg:px-10">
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
      <div className="flex flex-col gap-4 pb-6 border-b border-border sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[28px] sm:text-[36px] font-bold leading-[1.15] tracking-[-0.02em] text-ink">
            Evidence comparison ({products.length} products)
          </h1>
          <p className="mt-2 max-w-[66ch] text-[15px] text-muted">
            Aligned on category checklists, claim audits, and source agreement. Price and star ratings are deliberately excluded from scoring.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="secondary" size="compact" onClick={onOpenPicker}>
            Change products
          </Button>
        </div>
      </div>

      {response.is_sample && (
        <SampleDataNotice
          onConfigureLive={onOpenSettings}
          executionSource={response.execution_source}
          requestId={response.request_id}
          featureExecuted={response.feature_executed}
          className="mt-5"
        />
      )}

      {/* Grounded comparison narrative */}
      {narrative && (
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12 rounded-2xl border border-slate-200/90 glass-panel p-5 sm:p-6 shadow-soft">
          <div className="lg:col-span-8">
            <div className="inline-flex items-center gap-2 border border-border bg-surface-subtle px-2.5 py-1 text-[12px] font-medium text-ink">
              <span>
                {evidence_leader.status === 'tie_within_margin'
                  ? `Tie within ${evidence_leader.margin} pt margin`
                  : `Evidence coverage difference: ${evidence_leader.margin} pts`}
              </span>
            </div>
            <h2 className="mt-3 font-display text-[22px] font-bold text-ink leading-snug">
              {narrative.headline}
            </h2>
            <p className="mt-2 max-w-[68ch] text-[15px] leading-[1.6] text-ink">
              {narrative.evidence_based_verdict}
            </p>
            <ul className="mt-4 flex flex-col gap-1.5 text-[14px] text-muted">
              {narrative.key_differences.map((diff, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-primary" aria-hidden="true" />
                  <span>{diff}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-border pt-4 lg:pt-0 lg:pl-6 flex flex-col justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-[13px] font-bold text-ink">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Safety comparison</span>
              </p>
              <p className="mt-2 text-[14px] leading-relaxed text-ink">
                {narrative.safety_comparison}
              </p>
            </div>
            <p className="text-[12px] leading-relaxed text-muted border-t border-border pt-3">
              {narrative.limitations}
            </p>
          </div>
        </div>
      )}

      {/* Mobile layout toggle (scroll table vs stacked groups per DESIGN.md section 5) */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted sm:hidden">
          Swipe horizontally to view all columns, or switch to stacked view.
        </p>
        <div className="hidden sm:block text-[13px] text-muted">
          Click any product title to open its full source-linked report.
        </div>
        <div className="inline-flex border border-border bg-panel sm:hidden">
          <button
            type="button"
            aria-pressed={mobileLayout === 'table'}
            onClick={() => setMobileLayout('table')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 min-h-[36px] text-[13px] font-medium',
              mobileLayout === 'table' ? 'bg-primary text-primary-foreground' : 'text-ink'
            )}
          >
            <Columns className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Table</span>
          </button>
          <button
            type="button"
            aria-pressed={mobileLayout === 'stacked'}
            onClick={() => setMobileLayout('stacked')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 min-h-[36px] text-[13px] font-medium',
              mobileLayout === 'stacked' ? 'bg-primary text-primary-foreground' : 'text-ink'
            )}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Stacked</span>
          </button>
        </div>
      </div>

      {/* Desktop + mobile table mode */}
      <div
        className={cn(
          'mt-3 rounded-2xl border border-slate-200/90 glass-panel scroll-table-container shadow-soft',
          mobileLayout === 'stacked' && 'hidden sm:block'
        )}
      >
        <table className="w-full min-w-[680px] border-collapse text-left text-[14px]">
          <thead>
            <tr className="border-b-2 border-primary bg-surface-subtle align-top">
              <th scope="col" className="w-[26%] p-4 font-bold text-ink border-r border-border">
                Evidence field
              </th>
              {products.map((product) => (
                <th
                  key={product.canonical_name}
                  scope="col"
                  className="p-4 border-r border-border last:border-r-0"
                >
                  <span className="block text-[12px] font-normal text-muted">
                    {formatCategoryLabel(product.category)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenProduct(product)}
                    className="mt-1 text-left font-display text-[17px] font-bold text-ink underline underline-offset-4 hover:text-focus"
                  >
                    {product.canonical_name}
                  </button>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <VerdictBadge
                      verdict="Supported"
                      labelOverride={`${product.claim_counts.supported} supported`}
                    />
                    {product.claim_counts.contradicted > 0 && (
                      <VerdictBadge
                        verdict="Contradicted"
                        labelOverride={`${product.claim_counts.contradicted} contradicted`}
                      />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {matrix.rows.map((row) => (
              <tr key={row.metric} className="align-top">
                <th scope="row" className="p-4 font-medium text-ink border-r border-border bg-surface-subtle/50">
                  {row.metric}
                </th>
                {row.values.map((val, idx) => {
                  const text = String(val);
                  const isMissing = text === 'Not found' || text === 'Could not verify';
                  const isScore = row.metric.startsWith('Trust /');
                  return (
                    <td
                      key={idx}
                      className="p-4 border-r border-border last:border-r-0 tabular-nums"
                    >
                      {isScore ? (
                        <span className="font-display text-[24px] font-bold text-ink">
                          {text}
                          <span className="text-[13px] font-normal text-muted"> / 100</span>
                        </span>
                      ) : isMissing ? (
                        <span className="inline-block border border-warning-border bg-warning-bg px-2 py-0.5 text-[12px] font-medium text-warning">
                          {text}
                        </span>
                      ) : (
                        <span className="text-ink">{text}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile stacked field groups */}
      {mobileLayout === 'stacked' && (
        <div className="mt-3 flex flex-col gap-3 sm:hidden">
          {matrix.rows.map((row) => (
            <div key={row.metric} className="border border-border bg-panel p-4">
              <h3 className="text-[13px] font-bold text-muted pb-2 border-b border-border">
                {row.metric}
              </h3>
              <dl className="mt-2 flex flex-col gap-2">
                {row.values.map((val, idx) => (
                  <div key={idx} className="flex items-start justify-between gap-3 text-[14px]">
                    <dt className="text-ink font-medium">{products[idx].fact_sheet.brand}</dt>
                    <dd className="text-right tabular-nums text-ink">{String(val)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      )}

      <p className="mt-4 text-[12px] text-muted tabular-nums">
        Scoring formula: {matrix.scoring_formula}
      </p>
    </section>
  );
}
