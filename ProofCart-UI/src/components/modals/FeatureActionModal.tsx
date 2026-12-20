import { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Scale,
  X,
} from 'lucide-react';
import { UI_COPY } from '@/lib/i18n';
import type { ProofCartFeature, SupportedLanguage } from '@/types/report';

interface FeatureActionModalProps {
  open: boolean;
  productLabel: string;
  productImage?: string | null;
  modeLabel?: string;
  language: SupportedLanguage;
  onClose: () => void;
  onSelectFeature: (feature: ProofCartFeature) => void;
}

const FEATURE_ICONS: Record<ProofCartFeature, typeof AlertTriangle> = {
  conflict_alerts: AlertTriangle,
  evidence_compare: Scale,
  claim_verifier: CheckCircle2,
  source_fact_sheet: FileText,
};

const FEATURE_ACCENTS: Record<ProofCartFeature, string> = {
  conflict_alerts: 'bg-[#FCE8E6] text-[#A52222] border-[#F2B8B5]',
  evidence_compare: 'bg-[#EEF0FF] text-[#4A47D5] border-[#D7DAFE]',
  claim_verifier: 'bg-[#E8F8F0] text-[#157A4B] border-[#BCE5D1]',
  source_fact_sheet: 'bg-[#FFF4D6] text-[#805000] border-[#F5D07A]',
};

/**
 * Shown after searching any product or clicking any dashboard product card so
 * the user explicitly picks one of ProofCart's 4 main functions before running.
 */
export function FeatureActionModal({
  open,
  productLabel,
  productImage,
  modeLabel,
  language,
  onClose,
  onSelectFeature,
}: FeatureActionModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const copy = UI_COPY[language];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const cards: Array<{ key: ProofCartFeature; title: string; desc: string; cta: string }> = [
    {
      key: 'conflict_alerts',
      title: copy.fnConflictTitle,
      desc: copy.fnConflictDesc,
      cta: copy.chooseAction,
    },
    {
      key: 'evidence_compare',
      title: copy.fnCompareTitle,
      desc: copy.fnCompareDesc,
      cta: copy.fnCompareCta,
    },
    {
      key: 'claim_verifier',
      title: copy.fnClaimTitle,
      desc: copy.fnClaimDesc,
      cta: copy.chooseAction,
    },
    {
      key: 'source_fact_sheet',
      title: copy.fnFactTitle,
      desc: copy.fnFactDesc,
      cta: copy.chooseAction,
    },
  ];

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      aria-labelledby="feature-action-modal-title"
      className="proofcart-dialog"
      style={{ maxWidth: 'min(760px, calc(100vw - 1.5rem))' }}
    >
      <div className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            {productImage && (
              <img
                src={productImage}
                alt={productLabel}
                className="h-12 w-12 shrink-0 rounded-xl border border-border bg-white object-contain p-1"
              />
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="feature-action-modal-title"
                  className="font-display text-[19px] sm:text-[21px] font-bold text-ink leading-tight"
                >
                  {copy.chooseFunctionTitle}
                </h2>
                {modeLabel && (
                  <span className="rounded-full border border-[#D7DAFE] bg-[#EEF0FF] px-2 py-0.5 text-[11px] font-semibold text-[#4A47D5]">
                    {modeLabel}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[13px] text-muted truncate max-w-[54ch]">
                {productLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeLabel}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-ink hover:bg-slate-100 transition-colors"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2 sm:p-6 overflow-y-auto">
          {cards.map((card) => {
            const Icon = FEATURE_ICONS[card.key];
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => onSelectFeature(card.key)}
                className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all hover:border-[#525CEB] hover:bg-[#F8F9FF] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#525CEB]"
              >
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${FEATURE_ACCENTS[card.key]}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 font-display text-[17px] font-bold text-ink">
                  {card.title}
                </h3>
                <p className="mt-1 flex-1 text-[13px] leading-[1.45] text-slate-600">
                  {card.desc}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#525CEB] px-3.5 py-2 text-[13px] font-semibold text-white group-hover:bg-[#4340C8] transition-colors self-start">
                  <span>{card.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}
