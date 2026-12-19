import { CheckCircle2, ExternalLink, Info, XCircle } from 'lucide-react';
import { Disclosure } from '@/components/ui/Primitives';
import { formatDateShort } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { SourceRecord } from '@/types/report';

export function SourcesList({
  title,
  catalog,
  highlightedSourceId,
}: {
  title: string;
  catalog: SourceRecord[];
  highlightedSourceId: string | null;
}) {
  return (
    <section
      id="section-sources"
      aria-labelledby="sources-heading"
      className="rounded-2xl border border-slate-200/90 glass-panel p-5 sm:p-6 shadow-soft"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-border">
        <h2
          id="sources-heading"
          className="font-display text-[22px] sm:text-[26px] font-bold tracking-[-0.015em] text-ink"
        >
          {title}
        </h2>
        <span className="text-[13px] text-muted tabular-nums">
          {catalog.length} tracked reference{catalog.length === 1 ? '' : 's'}
        </span>
      </div>

      {catalog.length === 0 ? (
        <p className="mt-4 text-[15px] text-muted">
          No external source records were returned for this product.
        </p>
      ) : (
        <ol className="mt-4 flex flex-col gap-3">
          {catalog.map((src) => {
            const isHighlighted = highlightedSourceId === src.id;
            const unavailable = src.status === 'failed' || src.status === 'unavailable';
            return (
              <li
                key={src.id}
                id={`source-${src.id}`}
                tabIndex={-1}
                className={cn(
                  'border p-4 transition-colors focus:outline focus:outline-2 focus:outline-focus',
                  isHighlighted
                    ? 'border-focus bg-surface-subtle'
                    : 'border-border bg-panel'
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="inline-flex h-6 min-w-[32px] shrink-0 items-center justify-center border border-primary bg-primary px-1.5 text-[12px] font-bold text-primary-foreground tabular-nums">
                      {src.id}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] font-bold text-ink leading-snug">
                        {src.title}
                      </p>
                      <p className="mt-0.5 text-[13px] text-muted">
                        {src.publisher} — {src.source_type.replace(/_/g, ' ')}
                      </p>
                    </div>
                  </div>

                  <span
                    className={cn(
                      'inline-flex items-center gap-1 border px-2 py-0.5 text-[12px] font-medium shrink-0',
                      src.status === 'ok'
                        ? 'border-supported-border bg-supported-bg text-supported'
                        : unavailable
                          ? 'border-contradicted-border bg-contradicted-bg text-contradicted'
                          : 'border-border bg-neutral-badge-bg text-muted'
                    )}
                  >
                    {src.status === 'ok' ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        <span>Available</span>
                      </>
                    ) : unavailable ? (
                      <>
                        <XCircle className="h-3 w-3" aria-hidden="true" />
                        <span>Unavailable</span>
                      </>
                    ) : (
                      <>
                        <Info className="h-3 w-3" aria-hidden="true" />
                        <span>No match</span>
                      </>
                    )}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
                  <div className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                    <span>Retrieved: {formatDateShort(src.retrieved_at)}</span>
                    {src.published_date && (
                      <span>Source date: {formatDateShort(src.published_date)}</span>
                    )}
                  </div>
                  {src.url && /^https?:\/\//i.test(src.url) && (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-ink evidence-link"
                    >
                      <span>Open external source</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>

                {src.excerpt && (
                  <Disclosure summary="View retrieved excerpt" className="mt-3">
                    <p className="max-w-[72ch] text-[13px] leading-relaxed text-ink bg-surface-subtle border border-border p-3">
                      {src.excerpt}
                    </p>
                  </Disclosure>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
