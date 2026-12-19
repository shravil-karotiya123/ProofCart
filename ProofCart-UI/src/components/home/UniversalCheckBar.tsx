import React, { useId, useState } from 'react';
import {
  AlertCircle,
  Barcode,
  CheckCircle2,
  Link2,
  Loader2,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Button, EDITORIAL_EASE, TextInput } from '@/components/ui/Primitives';
import { QUICK_SAMPLES } from '@/data/sampleReports';
import { isValidBarcode, isValidHttpUrl } from '@/lib/format';
import { UI_COPY } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import type {
  CheckRequestDraft,
  InputMode,
  ProofCartSettings,
  RequestedCategory,
  SupportedLanguage,
} from '@/types/report';

interface UniversalCheckBarProps {
  draft: CheckRequestDraft;
  onDraftChange: (next: CheckRequestDraft) => void;
  onSubmit: (draft: CheckRequestDraft) => void;
  onPickSample: (sampleId: string) => void;
  onOpenComparePicker: () => void;
  onOpenSettings: () => void;
  isSubmitting: boolean;
  errorMessage: string | null;
  settings: ProofCartSettings;
  language: SupportedLanguage;
}

export function UniversalCheckBar({
  draft,
  onDraftChange,
  onSubmit,
  onPickSample,
  onOpenComparePicker,
  onOpenSettings,
  isSubmitting,
  errorMessage,
  settings,
  language,
}: UniversalCheckBarProps) {
  const [validationError, setValidationError] = useState<string | null>(null);
  const inputId = useId();
  const errorId = useId();
  const hintId = useId();
  const categoryId = useId();

  const copy = UI_COPY[language];
  const isLive = !settings.preferSampleMode && /^https?:\/\//i.test(settings.webhookUrl.trim());

  const tabs: Array<{ mode: InputMode; label: string; icon: React.ReactNode }> = [
    { mode: 'product', label: copy.modeName, icon: <Search className="h-4 w-4" aria-hidden="true" /> },
    { mode: 'url', label: copy.modeLink, icon: <Link2 className="h-4 w-4" aria-hidden="true" /> },
    { mode: 'barcode', label: copy.modeBarcode, icon: <Barcode className="h-4 w-4" aria-hidden="true" /> },
  ];

  const fieldLabel =
    draft.mode === 'url'
      ? 'Product page URL'
      : draft.mode === 'barcode'
        ? 'Barcode number (EAN / UPC)'
        : 'Product name';

  const placeholder =
    draft.mode === 'url'
      ? copy.placeholderLink
      : draft.mode === 'barcode'
        ? copy.placeholderBarcode
        : copy.placeholderName;

  const validateAndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmed = draft.value.trim();
    if (draft.mode === 'product') {
      if (trimmed.length < 2) {
        setValidationError('Enter at least 2 characters, for example "Boat Airdopes 141".');
        return;
      }
    } else if (draft.mode === 'url') {
      if (!isValidHttpUrl(trimmed)) {
        setValidationError('Enter a full http:// or https:// product page link.');
        return;
      }
    } else if (draft.mode === 'barcode') {
      if (!isValidBarcode(trimmed)) {
        setValidationError('Enter 6 to 14 numeric digits only, for example 8906080054121.');
        return;
      }
    }

    setValidationError(null);
    onSubmit({ ...draft, value: trimmed });
  };

  const activeError = validationError || errorMessage;

  return (
    <section
      aria-labelledby="check-hero-heading"
      className="mx-auto w-full max-w-[1180px] px-4 pt-10 pb-12 sm:px-6 lg:pt-14 lg:pb-16"
    >
      {/* Centered editorial opening inspired by Buyhatke getting-started hero rhythm, rendered in DESIGN.md monochrome */}
      <div className="flex flex-col items-center text-center">
        <button
          type="button"
          onClick={onOpenSettings}
          className={cn(
            'mb-6 inline-flex items-center gap-2 border px-3 py-1.5 text-[13px] font-medium transition-colors',
            isLive
              ? 'border-supported-border bg-supported-bg text-supported hover:border-supported'
              : 'border-border bg-panel text-primary hover:border-primary'
          )}
        >
          {isLive ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <span className="inline-block h-2 w-2 shrink-0 bg-warning" aria-hidden="true" />
          )}
          <span>
            {isLive
              ? 'Connected to live n8n pipeline'
              : 'Sample library active — connect n8n for live checks'}
          </span>
        </button>

        <h1
          id="check-hero-heading"
          className="font-display text-[40px] sm:text-[52px] lg:text-[64px] font-bold leading-[1.05] tracking-[-0.03em] text-primary max-w-[18ch]"
        >
          {copy.heroTitle}
        </h1>

        <p className="mt-4 max-w-[54ch] text-[17px] sm:text-[18px] leading-[1.55] text-muted">
          {copy.heroSubtitle}
        </p>
      </div>

      {/* Primary universal check panel (flat white, 1px #D2D2D2 border, square 0px geometry) */}
      <div className="mx-auto mt-8 max-w-[820px] border border-border bg-panel">
        {/* Mode tabs with sliding Framer Motion underline */}
        <div
          role="tablist"
          aria-label="Product input mode"
          className="grid grid-cols-3 border-b border-border bg-surface-subtle"
        >
          {tabs.map((tab) => {
            const selected = draft.mode === tab.mode;
            return (
              <button
                key={tab.mode}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setValidationError(null);
                  onDraftChange({ ...draft, mode: tab.mode });
                }}
                className={cn(
                  'relative flex min-h-[48px] items-center justify-center gap-2 px-3 text-[14px] sm:text-[15px] font-medium transition-colors',
                  selected ? 'bg-panel text-primary' : 'text-muted hover:text-primary hover:bg-panel/60'
                )}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {selected && (
                  <motion.span
                    layoutId="input-mode-indicator"
                    transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                    className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-primary"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        <form onSubmit={validateAndSubmit} className="p-5 sm:p-6" noValidate>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={inputId}
                  className="text-[14px] font-medium text-primary"
                >
                  {fieldLabel}
                </label>
                <div className="flex items-center gap-2">
                  <label htmlFor={categoryId} className="text-[13px] text-muted">
                    Checklist:
                  </label>
                  <select
                    id={categoryId}
                    value={draft.category}
                    onChange={(e) =>
                      onDraftChange({
                        ...draft,
                        category: e.target.value as RequestedCategory,
                      })
                    }
                    className="min-h-[32px] border border-border bg-panel px-2 text-[13px] font-medium text-primary hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
                  >
                    <option value="auto">Auto detect</option>
                    <option value="electronics">Electronics</option>
                    <option value="cosmetics">Cosmetics</option>
                    <option value="packaged_food">Packaged food</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <TextInput
                  id={inputId}
                  name="product-query"
                  type={draft.mode === 'url' ? 'url' : 'text'}
                  inputMode={draft.mode === 'barcode' ? 'numeric' : 'text'}
                  value={draft.value}
                  placeholder={placeholder}
                  aria-invalid={Boolean(activeError)}
                  aria-describedby={activeError ? `${hintId} ${errorId}` : hintId}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    if (validationError) setValidationError(null);
                    onDraftChange({ ...draft, value: e.target.value });
                  }}
                  className="flex-1"
                />
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto sm:min-w-[172px]"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>{copy.submittingLabel}</span>
                    </>
                  ) : (
                    <span>{copy.submitLabel}</span>
                  )}
                </Button>
              </div>

              <p id={hintId} className="text-[13px] text-muted">
                {draft.mode === 'barcode'
                  ? 'Checks 6 to 14 digit EAN/UPC barcodes against Open Food Facts and retrieved listings.'
                  : draft.mode === 'url'
                    ? 'Paste a direct Amazon, Flipkart, Nykaa, or manufacturer page link. Tracking parameters are stripped.'
                    : copy.hintExactModel}
              </p>

              {activeError && (
                <div
                  id={errorId}
                  role="alert"
                  className="mt-1 flex items-start gap-2 border border-contradicted-border bg-contradicted-bg px-3 py-2.5 text-[14px] text-contradicted"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{activeError}</span>
                </div>
              )}
            </div>
          </div>
        </form>
      </div>

      {/* Buyhatke Image 2-inspired inline ready/status bar directly below hero input */}
      <div className="mx-auto mt-4 flex max-w-[820px] flex-col gap-3 border border-border bg-panel px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-border bg-surface-subtle">
            <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[15px] font-bold text-primary leading-snug">
              Compare 2 or 3 products fairly
            </p>
            <p className="text-[13px] text-muted leading-snug">
              Aligned category checklists, claim statuses, and sources — never ranked by price or star ratings.
            </p>
          </div>
        </div>
        <Button
          variant="secondary"
          size="compact"
          onClick={onOpenComparePicker}
          className="shrink-0 w-full sm:w-auto"
        >
          Pick products
        </Button>
      </div>

      {/* Buyhatke Image 2-inspired quick-test sample chip row */}
      <div className="mx-auto mt-6 flex max-w-[920px] flex-wrap items-center justify-center gap-2.5">
        <span className="text-[13px] text-muted mr-1">Try a sample report:</span>
        {QUICK_SAMPLES.map((sample) => (
          <button
            key={sample.sample_id}
            type="button"
            onClick={() => onPickSample(sample.sample_id)}
            className="inline-flex min-h-[38px] items-center gap-2 border border-border bg-panel px-3.5 text-[13px] font-medium text-primary transition-colors hover:border-primary hover:bg-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
          >
            <span className="inline-block h-1.5 w-1.5 bg-primary" aria-hidden="true" />
            <span>{sample.label}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            onDraftChange({ ...draft, mode: 'barcode', value: '8901030865279' });
          }}
          className="inline-flex min-h-[38px] items-center gap-2 border border-border bg-panel px-3.5 text-[13px] font-medium text-muted transition-colors hover:border-primary hover:text-primary"
        >
          <Barcode className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="tabular-nums">8901030865279</span>
        </button>
      </div>
    </section>
  );
}
