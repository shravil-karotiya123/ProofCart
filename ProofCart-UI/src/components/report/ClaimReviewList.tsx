import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Disclosure, VerdictBadge } from '@/components/ui/Primitives';
import { extractHostname, findSourceId } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { ClaimVerdict, SourceRecord, VerifiedClaim } from '@/types/report';

interface ClaimReviewListProps {
  title: string;
  claims: VerifiedClaim[];
  catalog: SourceRecord[];
  onJumpToSource: (sourceId: string) => void;
}

const FILTERS: Array<'All' | ClaimVerdict> = [
  'All',
  'Contradicted',
  'Unsupported',
  'Vague',
  'Supported',
];

export function ClaimReviewList({
  title,
  claims,
  catalog,
  onJumpToSource,
}: ClaimReviewListProps) {
  const [filter, setFilter] = useState<'All' | ClaimVerdict>('All');

  const counts: Record<string, number> = {
    All: claims.length,
    Supported: claims.filter((c) => c.verdict === 'Supported').length,
    Unsupported: claims.filter((c) => c.verdict === 'Unsupported').length,
    Contradicted: claims.filter((c) => c.verdict === 'Contradicted').length,
    Vague: claims.filter((c) => c.verdict === 'Vague').length,
  };

  const visible = filter === 'All' ? claims : claims.filter((c) => c.verdict === filter);

  return (
    <section
      id="section-claims"
      aria-labelledby="claims-heading"
      className="rounded-2xl border border-slate-200/90 glass-panel p-5 sm:p-6 shadow-soft"
    >
      <div className="flex flex-col gap-4 pb-4 border-b border-border">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="claims-heading"
            className="font-display text-[20px] sm:text-[24px] font-bold tracking-[-0.015em] text-ink"
          >
            {title}
          </h2>
          <span className="text-[13px] text-muted tabular-nums">
            {claims.length} marketing {claims.length === 1 ? 'claim' : 'claims'} audited
          </span>
        </div>

        {/* Verdict filter bar */}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter claims by verification status">
          {FILTERS.map((f) => {
            const active = filter === f;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(f)}
                className={cn(
                  'inline-flex min-h-[34px] items-center gap-1.5 border px-3 text-[13px] font-medium transition-colors',
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-surface-subtle text-ink hover:border-primary'
                )}
              >
                <span>{f}</span>
                <span className={cn('tabular-nums text-[12px]', active ? 'text-[#D2D2D2]' : 'text-muted')}>
                  {counts[f]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="mt-5 text-[15px] text-muted">
          No claims match the selected status filter.
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {visible.map((claim, idx) => {
            const originId = findSourceId(catalog, claim.claim_source_url);
            return (
              <li
                key={`${claim.claim_text}-${idx}`}
                className="border border-border bg-surface-subtle p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <VerdictBadge verdict={claim.verdict} />
                    <span className="border border-border bg-panel px-2 py-0.5 text-[12px] text-muted">
                      Type: {claim.claim_type}
                    </span>
                  </div>
                  {originId && (
                    <button
                      type="button"
                      onClick={() => onJumpToSource(originId)}
                      className="text-[12px] font-medium text-ink underline underline-offset-2 hover:text-focus"
                    >
                      Claim source [{originId}]
                    </button>
                  )}
                </div>

                <blockquote className="mt-3 font-display text-[17px] font-bold leading-snug text-ink">
                  “{claim.claim_text}”
                </blockquote>
                <p className="mt-1.5 max-w-[70ch] text-[14px] leading-[1.6] text-ink">
                  {claim.reasoning}
                </p>

                <Disclosure
                  summary="Evidence quotes & missing proof"
                  meta={`${claim.evidence_quotes.length} quote${claim.evidence_quotes.length === 1 ? '' : 's'}`}
                  className="mt-3"
                >
                  {claim.evidence_quotes.length > 0 ? (
                    <ul className="flex flex-col gap-2">
                      {claim.evidence_quotes.map((eq, qIdx) => {
                        const eqId = findSourceId(catalog, eq.source_url);
                        return (
                          <li key={qIdx} className="border border-border bg-panel p-3 text-[13px]">
                            <p className="text-ink leading-relaxed">“{eq.quote}”</p>
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
                              <span>
                                {eqId && (
                                  <button
                                    type="button"
                                    onClick={() => onJumpToSource(eqId)}
                                    className="mr-1.5 font-bold text-ink underline underline-offset-2"
                                  >
                                    [{eqId}]
                                  </button>
                                )}
                                {extractHostname(eq.source_url)}
                              </span>
                              {/^https?:\/\//i.test(eq.source_url) && (
                                <a
                                  href={eq.source_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-ink evidence-link"
                                >
                                  <span>Visit link</span>
                                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-[13px] text-muted">
                      No direct confirming quote was available in the retrieved sources.
                    </p>
                  )}

                  {claim.missing_evidence.length > 0 && (
                    <div className="mt-3 border border-warning-border bg-warning-bg p-3 text-[13px] text-warning">
                      <p className="font-bold">Missing evidence needed to verify:</p>
                      <ul className="mt-1 list-disc pl-5">
                        {claim.missing_evidence.map((m, mIdx) => (
                          <li key={mIdx}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </Disclosure>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
