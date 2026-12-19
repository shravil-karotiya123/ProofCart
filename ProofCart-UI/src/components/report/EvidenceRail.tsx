import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Primitives';
import { computeCoveragePercent, formatSourceKeyLabel } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { ProductReportRecord } from '@/types/report';

interface EvidenceRailProps {
  product: ProductReportRecord;
  onCompare: () => void;
  onCheckAnother: () => void;
  onJumpTo: (sectionId: string) => void;
}

export function EvidenceRail({
  product,
  onCompare,
  onCheckAnother,
  onJumpTo,
}: EvidenceRailProps) {
  const { trust_score, red_flags, claim_counts, source_health } = product;
  const bd = trust_score.breakdown;
  const coveragePct = computeCoveragePercent(
    bd.completeness_score.present,
    bd.completeness_score.total
  );
  const missingCount = Math.max(0, bd.completeness_score.total - bd.completeness_score.present);
  const conflictCount =
    bd.source_agreement_score.numeric_conflicts + bd.source_agreement_score.semantic_conflicts;

  const healthEntries = Object.entries(source_health);

  const scoreTone =
    trust_score.overall_score >= 80
      ? 'text-supported'
      : trust_score.overall_score >= 55
        ? 'text-warning'
        : 'text-contradicted';

  const barTone =
    trust_score.overall_score >= 80
      ? 'bg-supported'
      : trust_score.overall_score >= 55
        ? 'bg-warning'
        : 'bg-contradicted';

  return (
    <aside
      aria-label="Evidence summary"
      className="flex flex-col gap-4 lg:sticky lg:top-[152px]"
    >
      {/* Trust / Completeness score box */}
      <div className="rounded-2xl border border-slate-200/90 glass-panel p-5 shadow-soft">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[13px] font-medium text-muted">Trust / completeness score</p>
            <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
              <span className={cn('font-display text-[44px] font-bold leading-none', scoreTone)}>
                {trust_score.overall_score}
              </span>
              <span className="text-[16px] text-muted">/ 100</span>
            </div>
          </div>
          {trust_score.checklist_version && (
            <span className="border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-muted">
              {trust_score.checklist_version}
            </span>
          )}
        </div>

        {/* Minimal static ratio bar */}
        <div className="mt-4 h-[6px] w-full bg-neutral-badge-bg" aria-hidden="true">
          <div
            className={cn('h-full transition-all duration-300', barTone)}
            style={{ width: `${Math.max(0, Math.min(100, trust_score.overall_score))}%` }}
          />
        </div>

        <p className="mt-3 text-[12px] leading-relaxed text-muted">
          Measures evidence coverage, agreement, and freshness. It does not certify product safety or guarantee truthfulness.
        </p>

        {/* Key counts matching DESIGN.md Scoring section */}
        <dl className="mt-4 grid grid-cols-3 border-t border-l border-border">
          <div className="border-r border-b border-border p-2.5">
            <dt className="text-[11px] text-muted">Checklist</dt>
            <dd className="mt-0.5 font-display text-[17px] font-bold text-ink tabular-nums">
              {coveragePct === null ? 'N/A' : `${bd.completeness_score.present}/${bd.completeness_score.total}`}
            </dd>
          </div>
          <div className="border-r border-b border-border p-2.5">
            <dt className="text-[11px] text-muted">Conflicts</dt>
            <dd className="mt-0.5 font-display text-[17px] font-bold text-ink tabular-nums">
              {conflictCount}
            </dd>
          </div>
          <div className="border-r border-b border-border p-2.5">
            <dt className="text-[11px] text-muted">Missing</dt>
            <dd className="mt-0.5 font-display text-[17px] font-bold text-ink tabular-nums">
              {missingCount}
            </dd>
          </div>
        </dl>

        {/* Formula breakdown */}
        <div className="mt-4 flex flex-col gap-2 text-[13px] border-t border-border pt-3.5">
          <BreakdownRow label="Completeness (35%)" value={`${bd.completeness_score.value}%`} />
          <BreakdownRow label="Claim support (30%)" value={`${bd.claim_support_score.value}%`} />
          <BreakdownRow
            label="Source agreement (20%)"
            value={
              bd.source_agreement_score.status === 'insufficient_sources_to_cross_check'
                ? '50% (1 src)'
                : `${bd.source_agreement_score.value}%`
            }
          />
          <BreakdownRow
            label="Freshness (15%)"
            value={
              bd.freshness_score.days_since_update !== null
                ? `${bd.freshness_score.value}% (${bd.freshness_score.days_since_update}d)`
                : `${bd.freshness_score.value}%`
            }
          />
          <BreakdownRow
            label="Safety penalty"
            value={bd.safety_penalty.value > 0 ? `−${bd.safety_penalty.value}` : '0'}
            tone={bd.safety_penalty.value > 0 ? 'danger' : 'normal'}
          />
        </div>

        <p className="mt-3 pt-3 border-t border-border text-[11px] leading-relaxed text-muted tabular-nums">
          Formula: {trust_score.formula}
        </p>
      </div>

      {/* Claims & Flags quick counts */}
      <div className="rounded-2xl border border-slate-200/90 glass-panel p-5 shadow-soft">
        <h2 className="font-display text-[15px] font-bold text-ink">Quick jump</h2>
        <div className="mt-3 flex flex-col divide-y divide-border text-[13px]">
          <JumpRow
            label="Safety flags"
            value={red_flags.safety_flag_count}
            tone={red_flags.safety_flag_count > 0 ? 'danger' : 'ok'}
            onClick={() => onJumpTo('section-safety')}
          />
          <JumpRow
            label="Red flags & conflicts"
            value={red_flags.total_flags}
            tone={red_flags.total_flags > 0 ? 'warn' : 'ok'}
            onClick={() => onJumpTo('section-flags')}
          />
          <JumpRow
            label="Claims supported"
            value={`${claim_counts.supported}/${claim_counts.total}`}
            tone="normal"
            onClick={() => onJumpTo('section-claims')}
          />
          <JumpRow
            label="Fact sheet"
            value={coveragePct === null ? 'N/A' : `${coveragePct}%`}
            tone="normal"
            onClick={() => onJumpTo('section-facts')}
          />
          <JumpRow
            label="Sources checked"
            value={product.successful_source_count}
            tone="normal"
            onClick={() => onJumpTo('section-sources')}
          />
        </div>
      </div>

      {/* Source coverage health */}
      <div className="rounded-2xl border border-slate-200/90 glass-panel p-5 shadow-soft">
        <h2 className="font-display text-[15px] font-bold text-ink">Source coverage</h2>
        <ul className="mt-3 flex flex-col gap-2 text-[13px]">
          {healthEntries.map(([key, entry]) => {
            const ok = entry.status === 'ok';
            const failed = entry.status === 'failed' || entry.status === 'unavailable';
            const na = entry.status === 'not_applicable';
            return (
              <li key={key} className="flex items-start justify-between gap-2">
                <span className={cn('leading-snug', na ? 'text-muted' : 'text-ink')}>
                  {formatSourceKeyLabel(key)}
                </span>
                <span className="inline-flex items-center gap-1 shrink-0 text-[12px] font-medium">
                  {ok ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-supported" aria-hidden="true" />
                      <span className="text-supported tabular-nums">{entry.count}</span>
                    </>
                  ) : failed ? (
                    <>
                      <XCircle className="h-3.5 w-3.5 text-contradicted" aria-hidden="true" />
                      <span className="text-contradicted">Unavailable</span>
                    </>
                  ) : na ? (
                    <span className="text-muted">N/A</span>
                  ) : (
                    <>
                      <Info className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                      <span className="text-muted">No match</span>
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2.5">
        <Button onClick={onCompare} className="w-full">
          Compare product
        </Button>
        <Button variant="secondary" onClick={onCheckAnother} className="w-full">
          Check another product
        </Button>
      </div>

      {red_flags.could_not_verify_count > 0 && (
        <div className="flex items-start gap-2 border border-warning-border bg-warning-bg p-3 text-[12px] leading-snug text-warning">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {red_flags.could_not_verify_count} item{red_flags.could_not_verify_count === 1 ? '' : 's'} marked “Could not verify” because online proof was missing or unavailable.
          </span>
        </div>
      )}
    </aside>
  );
}

function BreakdownRow({
  label,
  value,
  tone = 'normal',
}: {
  label: string;
  value: string;
  tone?: 'normal' | 'danger';
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted">{label}</span>
      <span
        className={cn(
          'font-medium tabular-nums',
          tone === 'danger' ? 'text-contradicted' : 'text-ink'
        )}
      >
        {value}
      </span>
    </div>
  );
}

function JumpRow({
  label,
  value,
  tone,
  onClick,
}: {
  label: string;
  value: string | number;
  tone: 'danger' | 'warn' | 'ok' | 'normal';
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between py-2.5 text-left hover:text-focus transition-colors"
    >
      <span className="text-ink">{label}</span>
      <span
        className={cn(
          'font-bold tabular-nums',
          tone === 'danger'
            ? 'text-contradicted'
            : tone === 'warn'
              ? 'text-warning'
              : tone === 'ok'
                ? 'text-supported'
                : 'text-ink'
        )}
      >
        {value}
      </span>
    </button>
  );
}
