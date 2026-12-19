import { useEffect, useState } from 'react';
import { AlertCircle, Check, Loader2, RotateCcw } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button, EDITORIAL_EASE } from '@/components/ui/Primitives';
import { UI_COPY } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import type { CheckRequestDraft, SupportedLanguage } from '@/types/report';

interface AnalysisProgressProps {
  draft: CheckRequestDraft;
  currentStageIndex: number; // 0..4
  indeterminate: boolean;
  errorMessage: string | null;
  language: SupportedLanguage;
  onRetry: () => void;
  onBack: () => void;
}

/**
 * 5-stage analysis progress tracker per DESIGN.md section 2:
 * Identify product -> Collect sources -> Extract facts -> Check claims -> Prepare report.
 * Uses indeterminate motion when waiting on synchronous live webhook calls.
 */
export function AnalysisProgress({
  draft,
  currentStageIndex,
  indeterminate,
  errorMessage,
  language,
  onRetry,
  onBack,
}: AnalysisProgressProps) {
  const copy = UI_COPY[language];
  const stageLabels = copy.stages;
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (errorMessage || !indeterminate) {
      setElapsedSec(0);
      return;
    }
    const start = Date.now();
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [errorMessage, indeterminate, draft.value]);

  const estimatedStage = indeterminate
    ? elapsedSec < 2
      ? 0
      : elapsedSec < 6
        ? 1
        : elapsedSec < 9
          ? 2
          : elapsedSec < 12
            ? 3
            : 4
    : currentStageIndex;
  const effectiveStage = Math.min(estimatedStage, stageLabels.length - 1);
  const activeStageLabel = stageLabels[effectiveStage];

  return (
    <section
      aria-labelledby="progress-heading"
      className="mx-auto w-full max-w-[760px] px-4 py-12 sm:px-6 lg:py-20"
    >
      <div className="rounded-3xl border border-slate-200/90 glass-panel p-6 sm:p-10 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b border-border">
          <span className="text-[13px] font-medium text-muted">
            {draft.mode === 'image'
              ? 'Scanning product image'
              : `Checking ${draft.mode === 'url' ? 'product link' : draft.mode === 'barcode' ? 'barcode' : 'product name'}`}
          </span>
          <div className="flex items-center gap-2 min-w-0">
            {draft.mode === 'image' && draft.imagePreviewUrl && (
              <img
                src={draft.imagePreviewUrl}
                alt={draft.imageFileName || 'Uploaded product photo'}
                className="h-7 w-7 rounded-md border border-border object-cover shrink-0 bg-white"
              />
            )}
            <span className="text-[13px] text-primary font-medium truncate max-w-[320px]">
              {draft.value}
            </span>
          </div>
        </div>

        <h1
          id="progress-heading"
          className="mt-6 font-display text-[28px] sm:text-[36px] font-bold leading-[1.15] tracking-[-0.02em] text-ink"
        >
          {errorMessage ? 'Report could not be generated' : activeStageLabel}
        </h1>

        <p className="mt-2 text-[15px] text-muted" role="status" aria-live="polite">
          {errorMessage
            ? 'Your entered product details are preserved below so you can retry immediately.'
            : indeterminate
              ? `Running live n8n pipeline · ${elapsedSec}s elapsed (typical run: ${draft.mode === 'image' ? '16–28s' : '13–22s'})`
              : `Step ${currentStageIndex + 1} of 5: ${activeStageLabel}`}
        </p>

        {/* Restrained linear progress indicator */}
        {!errorMessage && (
          <div className="mt-6 h-[6px] w-full rounded-full bg-slate-200 overflow-hidden relative" aria-hidden="true">
            {indeterminate ? (
              <motion.div
                className="h-full bg-primary"
                animate={{ width: `${Math.min(92, Math.max(12, ((effectiveStage + 1) / 5) * 88))}%` }}
                transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
              />
            ) : (
              <motion.div
                className="h-full bg-primary"
                initial={{ width: '0%' }}
                animate={{ width: `${Math.min(100, ((currentStageIndex + 1) / 5) * 100)}%` }}
                transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
              />
            )}
          </div>
        )}

        {/* Ordered 5-step checklist */}
        <ol className="mt-8 flex flex-col divide-y divide-border border-t border-b border-border">
          {stageLabels.map((label, idx) => {
            const isDone = !errorMessage && idx < effectiveStage;
            const isActive = !errorMessage && idx === effectiveStage;
            return (
              <li key={label} className="flex items-center justify-between gap-4 py-3.5">
                <div className="flex items-center gap-3.5">
                  <span
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center border text-[12px] font-bold tabular-nums',
                      isDone
                        ? 'border-supported bg-supported-bg text-supported'
                        : isActive
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-surface text-muted'
                    )}
                    aria-hidden="true"
                  >
                    {isDone ? (
                      <Check className="h-4 w-4" strokeWidth={2.5} />
                    ) : isActive ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <span
                    className={cn(
                      'text-[15px]',
                      isActive ? 'font-bold text-primary' : isDone ? 'font-medium text-primary' : 'text-muted'
                    )}
                  >
                    {label}
                  </span>
                </div>
                <span className="text-[12px] text-muted">
                  {isDone ? 'Done' : isActive ? (indeterminate ? 'Running…' : 'In progress') : 'Pending'}
                </span>
              </li>
            );
          })}
        </ol>

        {errorMessage && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 border border-contradicted-border bg-contradicted-bg p-4 text-[14px] text-contradicted"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold">Analysis failed</p>
              <p className="mt-1 leading-relaxed">{errorMessage}</p>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" onClick={onBack}>
            Edit input
          </Button>
          {errorMessage && (
            <Button onClick={onRetry}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retry check</span>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
