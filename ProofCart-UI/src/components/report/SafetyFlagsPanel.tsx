import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { SeverityBadge } from '@/components/ui/Primitives';
import { findSourceId, humanizeFieldName, humanizeFlagTitle } from '@/lib/format';
import type { RedFlagItem, SourceRecord } from '@/types/report';

interface SafetyFlagsPanelProps {
  title: string;
  safetyHighlights: string[];
  safetyFlags: RedFlagItem[];
  catalog: SourceRecord[];
  onJumpToSource: (sourceId: string) => void;
}

export function SafetyFlagsPanel({
  title,
  safetyHighlights,
  safetyFlags,
  catalog,
  onJumpToSource,
}: SafetyFlagsPanelProps) {
  const hasSafetyFlags = safetyFlags.length > 0;

  return (
    <section
      id="section-safety"
      aria-labelledby="safety-heading"
      className={
        hasSafetyFlags
          ? 'rounded-2xl border border-contradicted-border bg-white/92 p-5 sm:p-6 shadow-soft backdrop-blur-md'
          : 'rounded-2xl border border-supported-border bg-supported-bg/92 p-5 sm:p-6 shadow-soft backdrop-blur-md'
      }
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          {hasSafetyFlags ? (
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-contradicted" aria-hidden="true" />
          ) : (
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-supported" aria-hidden="true" />
          )}
          <div>
            <h2
              id="safety-heading"
              className="font-display text-[20px] sm:text-[22px] font-bold leading-snug text-ink"
            >
              {title}
            </h2>
            <p className="mt-1 max-w-[68ch] text-[14px] leading-relaxed text-muted">
              {hasSafetyFlags
                ? 'Sorted first for consumer safety. A missing certification online means “Could not verify” — not proof of a violation.'
                : 'No banned-ingredient watchlist matches or missing regulatory disclosures were found in the retrieved sources. Always verify the physical pack.'}
            </p>
          </div>
        </div>
        {hasSafetyFlags && (
          <span className="border border-contradicted-border bg-contradicted-bg px-2.5 py-1 text-[12px] font-bold text-contradicted shrink-0 tabular-nums">
            {safetyFlags.length} {safetyFlags.length === 1 ? 'flag' : 'flags'}
          </span>
        )}
      </div>

      {hasSafetyFlags && (
        <ul className="mt-5 flex flex-col gap-3">
          {safetyFlags.map((flag, idx) => (
            <li
              key={`${flag.flag_type}-${flag.field}-${idx}`}
              className="border border-border bg-surface-subtle p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <SeverityBadge severity={flag.severity} />
                {flag.could_not_verify && (
                  <span className="border border-warning-border bg-warning-bg px-2 py-0.5 text-[12px] font-medium text-warning">
                    Could not verify
                  </span>
                )}
                <span className="text-[12px] text-muted">
                  Field: {humanizeFieldName(flag.field)}
                </span>
              </div>
              <h3 className="mt-2 font-display text-[16px] font-bold text-ink">
                {flag.title || humanizeFlagTitle(flag.flag_type, flag.field)}
              </h3>
              <p className="mt-1 max-w-[70ch] text-[14px] leading-[1.55] text-ink">
                {flag.message}
              </p>

              {flag.source_evidence.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px]">
                  <span className="text-muted">Sources:</span>
                  {flag.source_evidence.map((ev, eIdx) => {
                    const sid = findSourceId(catalog, ev.source_url);
                    return sid ? (
                      <button
                        key={`${sid}-${eIdx}`}
                        type="button"
                        onClick={() => onJumpToSource(sid)}
                        className="border border-border bg-panel px-2 py-0.5 font-medium text-ink underline underline-offset-2 hover:border-primary"
                      >
                        [{sid}] {ev.value || 'Inspect source'}
                      </button>
                    ) : ev.value ? (
                      <span key={eIdx} className="border border-border bg-panel px-2 py-0.5 text-ink">
                        {ev.value}
                      </span>
                    ) : null;
                  })}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {safetyHighlights.length > 0 && (
        <ul className="mt-4 pt-4 border-t border-border/80 flex flex-col gap-1.5 text-[14px] text-ink">
          {safetyHighlights.map((note, idx) => (
            <li key={idx} className="flex items-start gap-2 max-w-[70ch]">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-primary" aria-hidden="true" />
              <span>{note}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
