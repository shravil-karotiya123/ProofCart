import { ExternalLink } from 'lucide-react';
import { SeverityBadge } from '@/components/ui/Primitives';
import {
  extractHostname,
  findSourceId,
  formatDateShort,
  humanizeFieldName,
  humanizeFlagTitle,
} from '@/lib/format';
import type { RedFlagItem, SourceRecord } from '@/types/report';

interface RedFlagsListProps {
  title: string;
  flags: RedFlagItem[];
  uncertaintyNotes: string[];
  catalog: SourceRecord[];
  onJumpToSource: (sourceId: string) => void;
}

export function RedFlagsList({
  title,
  flags,
  uncertaintyNotes,
  catalog,
  onJumpToSource,
}: RedFlagsListProps) {
  return (
    <section
      id="section-flags"
      aria-labelledby="flags-heading"
      className="rounded-2xl border border-slate-200/90 glass-panel p-5 sm:p-6 shadow-soft"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-border">
        <h2
          id="flags-heading"
          className="font-display text-[20px] sm:text-[24px] font-bold tracking-[-0.015em] text-ink"
        >
          {title}
        </h2>
        <span className="text-[13px] text-muted tabular-nums">
          {flags.length} non-safety {flags.length === 1 ? 'finding' : 'findings'}
        </span>
      </div>

      {flags.length === 0 ? (
        <p className="mt-4 text-[15px] text-muted">
          No additional conflicts, stale listings, or missing non-safety fields were detected in the retrieved sources.
        </p>
      ) : (
        <ul className="mt-4 flex flex-col divide-y divide-border">
          {flags.map((flag, idx) => {
            const isSideBySide =
              (flag.flag_type.includes('conflict') || flag.flag_type === 'price_variance') &&
              flag.source_evidence.length >= 2;

            return (
              <li key={`${flag.flag_type}-${flag.field}-${idx}`} className="py-5 first:pt-2 last:pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityBadge severity={flag.severity} />
                  {flag.could_not_verify && (
                    <span className="border border-warning-border bg-warning-bg px-2 py-0.5 text-[12px] font-medium text-warning">
                      Could not verify
                    </span>
                  )}
                  <span className="text-[12px] text-muted">
                    Affected field: {humanizeFieldName(flag.field)}
                  </span>
                </div>

                <h3 className="mt-2 font-display text-[17px] font-bold text-ink">
                  {flag.title || humanizeFlagTitle(flag.flag_type, flag.field)}
                </h3>
                <p className="mt-1.5 max-w-[70ch] text-[15px] leading-[1.55] text-ink">
                  {flag.message}
                </p>

                {/* Side-by-side conflicting values with sources and dates (DESIGN.md section 4) */}
                {isSideBySide ? (
                  <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {flag.source_evidence.slice(0, 4).map((ev, eIdx) => {
                      const sid = findSourceId(catalog, ev.source_url);
                      return (
                        <div
                          key={eIdx}
                          className="border border-border bg-surface-subtle p-3.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-[12px] text-muted">
                            <span className="truncate font-medium text-ink">
                              {ev.label || extractHostname(ev.source_url)}
                            </span>
                            {sid && (
                              <button
                                type="button"
                                onClick={() => onJumpToSource(sid)}
                                className="font-medium underline underline-offset-2 text-ink hover:text-focus shrink-0"
                              >
                                [{sid}]
                              </button>
                            )}
                          </div>
                          <p className="mt-1.5 font-display text-[18px] font-bold text-ink tabular-nums">
                            {ev.value || ev.quote || 'Value unavailable'}
                          </p>
                          <div className="mt-1.5 flex items-center justify-between gap-2 text-[12px] text-muted">
                            <span>{ev.date ? formatDateShort(ev.date) : 'Date unknown'}</span>
                            {ev.source_url && /^https?:\/\//i.test(ev.source_url) && (
                              <a
                                href={ev.source_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-ink evidence-link"
                              >
                                <span>Open source</span>
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : flag.source_evidence.length > 0 ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="text-muted">Source reference:</span>
                    {flag.source_evidence.map((ev, eIdx) => {
                      const sid = findSourceId(catalog, ev.source_url);
                      return (
                        <span key={eIdx} className="inline-flex items-center gap-1.5 border border-border bg-surface-subtle px-2 py-1 text-ink">
                          {sid && (
                            <button
                              type="button"
                              onClick={() => onJumpToSource(sid)}
                              className="font-bold underline underline-offset-2"
                            >
                              [{sid}]
                            </button>
                          )}
                          <span>{ev.value || ev.quote || formatDateShort(ev.date)}</span>
                        </span>
                      );
                    })}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {uncertaintyNotes.length > 0 && (
        <div className="mt-5 border-t border-border pt-4">
          <p className="text-[13px] font-bold text-ink">Uncertainty & coverage notes</p>
          <ul className="mt-2 flex flex-col gap-1.5 text-[14px] text-muted">
            {uncertaintyNotes.map((note, idx) => (
              <li key={idx} className="max-w-[70ch]">
                {note}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
