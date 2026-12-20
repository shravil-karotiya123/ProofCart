import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  MessageSquareText,
  ShieldAlert,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { Disclosure } from '@/components/ui/Primitives';
import { findSourceId } from '@/lib/format';
import {
  analyzeReviewSnippets,
  type ReviewTrustAnalysis,
} from '@/lib/reviewTrust';
import { cn } from '@/lib/cn';
import type {
  ReviewSnippet,
  ReviewSummaryPayload,
  SourceRecord,
} from '@/types/report';

interface ReviewTrustPanelProps {
  reviewSnippets?: ReviewSnippet[];
  reviewSummary?: ReviewSummaryPayload | null;
  catalog: SourceRecord[];
  onJumpToSource: (sourceId: string) => void;
}

function platformLabelFromSource(src: SourceRecord): string {
  const host = (src.publisher || '').toLowerCase();
  if (host.includes('reddit.')) return 'Reddit';
  if (host.includes('youtube.') || host.includes('youtu.be')) return 'YouTube';
  if (host.includes('amazon.')) return 'Amazon';
  if (host.includes('flipkart.')) return 'Flipkart';
  if (host.includes('nykaa.')) return 'Nykaa';
  if (host.includes('myntra.')) return 'Myntra';
  if (host.includes('gadgets360.')) return 'Gadgets360';
  if (host.includes('91mobiles.')) return '91mobiles';
  return src.publisher || 'Web';
}

const RISK_META = {
  insufficient: {
    label: 'Limited sample',
    tone: 'border-border bg-neutral-badge-bg text-muted',
    icon: MessageSquareText,
  },
  low: {
    label: 'Low AI-like risk',
    tone: 'border-supported-border bg-supported-bg text-supported',
    icon: ShieldCheck,
  },
  moderate: {
    label: 'Moderate AI-like risk',
    tone: 'border-warning-border bg-warning-bg text-warning',
    icon: AlertTriangle,
  },
  high: {
    label: 'High AI-like risk',
    tone: 'border-contradicted-border bg-contradicted-bg text-contradicted',
    icon: ShieldAlert,
  },
} as const;

/**
 * Isolated "Review Trust & Summary" context panel (excluded from the main Trust Score).
 * - Cross-platform summary comes from Gemini Narrative inside n8n (when available).
 * - AI-like phrasing risk is scored locally in JS via lazy-loaded wiswes/fakereviews (MIT) weights.
 */
export function ReviewTrustPanel({
  reviewSnippets,
  reviewSummary,
  catalog,
  onJumpToSource,
}: ReviewTrustPanelProps) {
  const effectiveSnippets = useMemo<ReviewSnippet[]>(() => {
    if (Array.isArray(reviewSnippets) && reviewSnippets.length > 0) {
      return reviewSnippets;
    }
    return catalog
      .filter(
        (s) =>
          s.excerpt &&
          s.excerpt.trim().length >= 25 &&
          (s.source_key === 'serpapi_reviews' ||
            s.source_type === 'community_review' ||
            s.source_type === 'review_site')
      )
      .slice(0, 8)
      .map((s) => ({
        platform: platformLabelFromSource(s),
        title: s.title,
        url: s.url,
        snippet: s.excerpt!.trim().slice(0, 480),
        date: s.published_date,
        source_type: s.source_type,
      }));
  }, [catalog, reviewSnippets]);

  const [analysis, setAnalysis] = useState<ReviewTrustAnalysis | null>(null);
  const [scoringError, setScoringError] = useState<string | null>(null);
  const [scoring, setScoring] = useState(false);

  useEffect(() => {
    if (effectiveSnippets.length === 0) {
      setAnalysis(null);
      setScoringError(null);
      return;
    }
    let cancelled = false;
    setScoring(true);
    setScoringError(null);
    analyzeReviewSnippets(effectiveSnippets)
      .then((res) => {
        if (!cancelled) setAnalysis(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setScoringError(
            err instanceof Error ? err.message : 'Could not score review authenticity.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setScoring(false);
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveSnippets]);

  const hasSummary = Boolean(reviewSummary && reviewSummary.overall_summary?.trim());
  if (!hasSummary && effectiveSnippets.length === 0) return null;

  const riskKey = analysis?.riskLevel || 'insufficient';
  const riskMeta = RISK_META[riskKey];
  const RiskIcon = riskMeta.icon;

  return (
    <section
      id="section-reviews"
      aria-labelledby="review-trust-heading"
      className="rounded-2xl border border-slate-200/90 glass-panel p-5 sm:p-6 shadow-soft"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border">
        <div className="flex items-center gap-2">
          <MessageSquareText className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
          <h2
            id="review-trust-heading"
            className="font-display text-[20px] sm:text-[24px] font-bold tracking-[-0.015em] text-ink"
          >
            Review Trust &amp; Summary
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-bold',
              riskMeta.tone
            )}
          >
            <RiskIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{scoring ? 'Checking…' : riskMeta.label}</span>
          </span>
          {analysis && analysis.sampleSize > 0 && (
            <span className="text-[12px] font-medium text-muted tabular-nums">
              {analysis.flaggedCount}/{analysis.sampleSize} flagged
            </span>
          )}
        </div>
      </div>

      {/* Cross-platform Gemini review synthesis */}
      {hasSummary && reviewSummary && (
        <div className="mt-4 space-y-4">
          <p className="max-w-[72ch] text-[15px] leading-[1.6] text-ink">
            {reviewSummary.overall_summary}
          </p>

          {(reviewSummary.pros.length > 0 || reviewSummary.cons.length > 0) && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {reviewSummary.pros.length > 0 && (
                <div className="rounded-xl border border-supported-border bg-supported-bg/60 p-3.5">
                  <div className="flex items-center gap-1.5 text-[13px] font-bold text-supported">
                    <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Common pros</span>
                  </div>
                  <ul className="mt-2 space-y-1.5 text-[13.5px] text-ink">
                    {reviewSummary.pros.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-supported" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {reviewSummary.cons.length > 0 && (
                <div className="rounded-xl border border-contradicted-border bg-contradicted-bg/60 p-3.5">
                  <div className="flex items-center gap-1.5 text-[13px] font-bold text-contradicted">
                    <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Common cons</span>
                  </div>
                  <ul className="mt-2 space-y-1.5 text-[13.5px] text-ink">
                    {reviewSummary.cons.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-contradicted" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {reviewSummary.recurring_complaints.length > 0 && (
            <div className="rounded-xl border border-warning-border bg-warning-bg/60 p-3.5">
              <p className="text-[12.5px] font-bold text-warning">Recurring complaints</p>
              <ul className="mt-1.5 space-y-1 text-[13px] text-ink">
                {reviewSummary.recurring_complaints.map((c, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {reviewSummary.by_platform.length > 0 && (
            <div>
              <h3 className="text-[13px] font-bold uppercase tracking-wide text-muted">
                Across platforms
              </h3>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {reviewSummary.by_platform.map((plat, idx) => {
                  const sid = findSourceId(catalog, plat.source_url);
                  const sentTone =
                    plat.sentiment === 'positive'
                      ? 'border-supported-border bg-supported-bg text-supported'
                      : plat.sentiment === 'negative'
                        ? 'border-contradicted-border bg-contradicted-bg text-contradicted'
                        : 'border-warning-border bg-warning-bg text-warning';
                  return (
                    <div
                      key={`${plat.platform}-${idx}`}
                      className="rounded-xl border border-border bg-white p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-bold text-ink">{plat.platform}</span>
                        <span
                          className={cn(
                            'rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize',
                            sentTone
                          )}
                        >
                          {plat.sentiment}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[13px] leading-snug text-ink-muted">
                        {plat.summary}
                      </p>
                      <div className="mt-2 flex items-center gap-3 text-[12px]">
                        {sid && (
                          <button
                            type="button"
                            onClick={() => onJumpToSource(sid)}
                            className="font-semibold text-ink underline underline-offset-2 hover:text-focus"
                          >
                            [{sid}]
                          </button>
                        )}
                        {plat.source_url && /^https?:\/\//i.test(plat.source_url) && (
                          <a
                            href={plat.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                          >
                            <span>Source</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ML authenticity check details (wiswes/fakereviews MIT) */}
      {scoringError && (
        <p className="mt-4 text-[13px] text-warning">
          Review authenticity model could not load: {scoringError}
        </p>
      )}

      {analysis && analysis.items.length > 0 && (
        <div className="mt-4 rounded-xl border border-[#D7DAFE] bg-[#F5F6FF] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
            <span className="font-semibold text-[#4A47D5]">
              AI-like phrasing check ({analysis.sampleSize} sampled review
              {analysis.sampleSize === 1 ? '' : 's'})
            </span>
            <span className="text-[12px] font-medium text-muted tabular-nums">
              Avg score: {Math.round(analysis.avgProbability * 100)}%
              {analysis.duplicatePairs > 0 && ` · ${analysis.duplicatePairs} near-duplicate pair`}
            </span>
          </div>

          <Disclosure summary="Inspect per-snippet scores & trigger tokens" className="mt-2">
            <ul className="mt-3 space-y-2.5">
              {analysis.items.map((item, idx) => {
                const pct = Math.round(item.aiLikeProbability * 100);
                const flagged = item.label === 'ai_like';
                const sid = findSourceId(catalog, item.snippet.url);
                return (
                  <li
                    key={`${item.snippet.platform}-${idx}`}
                    className="rounded-lg border border-border bg-white p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-ink">{item.snippet.platform}</span>
                        {sid && (
                          <button
                            type="button"
                            onClick={() => onJumpToSource(sid)}
                            className="font-medium text-ink underline underline-offset-2 hover:text-focus"
                          >
                            [{sid}]
                          </button>
                        )}
                      </div>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold tabular-nums',
                          flagged
                            ? 'border-contradicted-border bg-contradicted-bg text-contradicted'
                            : 'border-supported-border bg-supported-bg text-supported'
                        )}
                      >
                        {flagged ? (
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>
                          {flagged ? 'AI-like phrasing' : 'Likely organic'} ({pct}%)
                        </span>
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          pct >= 55 ? 'bg-contradicted' : pct >= 35 ? 'bg-amber-500' : 'bg-supported'
                        )}
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>

                    <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
                      {item.snippet.snippet}
                    </p>

                    {(item.signals.length > 0 || item.heuristics.length > 0) && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {item.signals.slice(0, 4).map((sig) => (
                          <span
                            key={sig.token}
                            title={`Linear model weight contribution: +${sig.weight}`}
                            className="rounded-md border border-[#E2E5FE] bg-[#F5F6FF] px-1.5 py-0.5 text-[11px] font-medium text-[#4A47D5]"
                          >
                            &ldquo;{sig.token}&rdquo;
                          </span>
                        ))}
                        {item.heuristics.map((h) => (
                          <span
                            key={h}
                            className="rounded-md border border-warning-border bg-warning-bg px-1.5 py-0.5 text-[11px] font-medium text-warning"
                          >
                            {h}
                          </span>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Disclosure>
        </div>
      )}

      <p className="mt-4 text-[12px] leading-relaxed text-muted">
        Context only — excluded from Trust Score. Powered by{' '}
        <a
          href="https://github.com/wiswes/fakereviews"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-ink"
        >
          wiswes/fakereviews
        </a>{' '}
        (MIT, trained on Salminen et al., 2022) to flag AI-like phrasing on sampled public snippets.
        It does not detect paid human reviews or rating manipulation.
      </p>
    </section>
  );
}
