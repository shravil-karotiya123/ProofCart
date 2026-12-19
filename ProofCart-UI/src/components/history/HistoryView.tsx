import { ArrowLeft, Clock, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Primitives';
import { formatCategoryLabel, formatDateShort } from '@/lib/format';
import type { HistoryEntry } from '@/types/report';

interface HistoryViewProps {
  entries: HistoryEntry[];
  backLabel?: string;
  onBack: () => void;
  onOpenEntry: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onStartNewCheck: () => void;
}

export function HistoryView({
  entries,
  backLabel = 'Back',
  onBack,
  onOpenEntry,
  onDeleteEntry,
  onClearAll,
  onStartNewCheck,
}: HistoryViewProps) {
  return (
    <section className="mx-auto w-full max-w-[1040px] px-4 py-6 sm:py-8 sm:px-6 lg:px-10">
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
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-border">
        <div>
          <h1 className="font-display text-[28px] sm:text-[36px] font-bold tracking-[-0.02em] text-ink">
            Checked history
          </h1>
          <p className="mt-2 text-[15px] text-muted">
            Saved locally in this browser so you can revisit reports or check timestamps offline.
          </p>
        </div>
        {entries.length > 0 && (
          <Button variant="secondary" size="compact" onClick={onClearAll}>
            Clear history
          </Button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-slate-200/90 glass-panel p-10 text-center flex flex-col items-center shadow-soft">
          <Clock className="h-6 w-6 text-muted mb-3" aria-hidden="true" />
          <h2 className="font-display text-[20px] font-bold text-ink">No saved checks yet</h2>
          <p className="mt-1.5 max-w-[44ch] text-[14px] text-muted">
            Every product report you open is stored locally here for quick reference.
          </p>
          <Button onClick={onStartNewCheck} className="mt-5">
            Check a product
          </Button>
        </div>
      ) : (
        <ul className="mt-6 flex flex-col divide-y divide-border rounded-2xl border border-slate-200/90 glass-panel overflow-hidden shadow-soft">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted">
                  <span>{formatCategoryLabel(entry.category)}</span>
                  <span>—</span>
                  <span className="tabular-nums">Checked {formatDateShort(entry.checked_at)}</span>
                  {entry.is_sample && (
                    <span className="border border-border bg-surface px-1.5 py-0.5 text-[11px] text-muted">
                      Sample
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenEntry(entry)}
                  className="mt-1 block text-left font-display text-[18px] font-bold text-ink underline-offset-4 hover:underline"
                >
                  {entry.canonical_name}
                </button>
                <p className="mt-1 text-[13px] text-muted tabular-nums">
                  Checklist: {entry.completeness_present}/{entry.completeness_total} fields
                  <span className="mx-2 text-border">|</span>
                  {entry.safety_flag_count} safety {entry.safety_flag_count === 1 ? 'flag' : 'flags'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
                <div className="text-right pr-3 border-r border-border tabular-nums">
                  <span className="block font-display text-[22px] font-bold leading-none text-ink">
                    {entry.overall_score}
                  </span>
                  <span className="block text-[11px] text-muted mt-0.5">/ 100</span>
                </div>
                <Button variant="secondary" size="compact" onClick={() => onOpenEntry(entry)}>
                  Open report
                </Button>
                <button
                  type="button"
                  onClick={() => onDeleteEntry(entry.id)}
                  aria-label={`Remove ${entry.canonical_name} from history`}
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center border border-border text-muted hover:border-contradicted hover:text-contradicted"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
