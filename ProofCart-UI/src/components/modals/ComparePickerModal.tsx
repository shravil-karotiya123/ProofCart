import { useEffect, useState } from 'react';
import { Check, Lock, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button, EDITORIAL_EASE } from '@/components/ui/Primitives';
import { SHOWCASE_PRODUCTS } from '@/data/showcaseCatalog';
import { SAMPLE_DISAMBIGUATION } from '@/data/sampleReports';
import { formatCategoryLabel } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { HistoryEntry } from '@/types/report';

interface PickerItem {
  id: string;
  title: string;
  subtitle: string;
  image?: string;
}

interface ComparePickerModalProps {
  open: boolean;
  initialSelectedIds: string[];
  history: HistoryEntry[];
  onClose: () => void;
  onConfirm: (selectedSampleIds: string[]) => void;
}

/**
 * Exact visual match to Buyhatke's Step 2 of 3 onboarding dialog screenshot:
 * - Soft rounded modal with lavender step progress dashes top-left
 * - Bold heading & subtle description
 * - 2-column rounded bordered option tiles with thumbnail/icon left + title/sub + right radio/check circle
 * - Mint-green security/methodology banner inside bottom
 * - Footer with picked count + Skip/Cancel + solid rounded indigo CTA
 */
export function ComparePickerModal({
  open,
  initialSelectedIds,
  history,
  onClose,
  onConfirm,
}: ComparePickerModalProps) {
  const [selected, setSelected] = useState<string[]>(initialSelectedIds);

  useEffect(() => {
    if (open) setSelected(initialSelectedIds.slice(0, 3));
  }, [open, initialSelectedIds]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const items: PickerItem[] = [
    ...SHOWCASE_PRODUCTS.slice(0, 6).map((p) => ({
      id: p.id,
      title: p.shortTitle,
      subtitle: `${p.brand} — ${p.price} · Score ${p.trustScore}/100`,
      image: p.image,
    })),
    ...SAMPLE_DISAMBIGUATION.slice(0, 2).map((opt) => ({
      id: opt.sample_id,
      title: `${opt.brand} ${opt.model}`,
      subtitle: `${formatCategoryLabel(opt.category)} — ${opt.variant}`,
    })),
  ];

  const toggleItem = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-picker-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0F172A]/45 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
            className="relative z-10 flex w-full max-w-[820px] max-h-[90vh] flex-col rounded-[28px] border border-slate-200 bg-white shadow-2xl overflow-hidden"
          >
            {/* Top step indicator bar matching Buyhatke screenshot */}
            <div className="flex items-center justify-between px-6 pt-5 pb-3">
              <div className="flex items-center gap-3">
                <span className="text-[12px] font-bold tracking-[0.06em] text-[#5250E4]">
                  STEP 1 OF 2
                </span>
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-[4px] w-8 rounded-full bg-[#525CEB]" />
                  <span className="h-[4px] w-8 rounded-full bg-[#E2E8F0]" />
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close comparison picker"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-3">
              <h2
                id="compare-picker-title"
                className="font-display text-[26px] sm:text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-ink"
              >
                What do you want to compare?
              </h2>
              <p className="mt-1.5 text-[15px] text-ink-muted">
                Pick 2 or 3 products and we&apos;ll align verified evidence side by side.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {items.map((item) => {
                  const isSelected = selected.includes(item.id);
                  const disabled = !isSelected && selected.length >= 3;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={disabled}
                      aria-pressed={isSelected}
                      onClick={() => toggleItem(item.id)}
                      className={cn(
                        'flex w-full items-center gap-3.5 rounded-2xl border p-3 text-left transition-all',
                        isSelected
                          ? 'border-[#525CEB] bg-[#EEF0FF]/70 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-[#525CEB]/50 hover:bg-slate-50',
                        disabled && 'opacity-45 cursor-not-allowed'
                      )}
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 p-1 overflow-hidden">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt=""
                            className="h-full w-full object-contain rounded-lg"
                          />
                        ) : (
                          <span className="text-[13px] font-bold text-[#5250E4]">
                            {item.title[0]}
                          </span>
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14.5px] font-bold text-ink">
                          {item.title}
                        </span>
                        <span className="block truncate text-[12.5px] text-ink-muted">
                          {item.subtitle}
                        </span>
                      </span>
                      <span
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                          isSelected
                            ? 'border-[#525CEB] bg-[#525CEB] text-white'
                            : 'border-slate-300 bg-white'
                        )}
                        aria-hidden="true"
                      >
                        {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {history.length > 0 && (
                <p className="mt-3 text-[12.5px] text-ink-subtle">
                  {history.length} saved {history.length === 1 ? 'report' : 'reports'} also available in History.
                </p>
              )}

              {/* Mint green notice strip matching Buyhatke Step 2 screenshot */}
              <div className="mt-5 flex items-start gap-3 rounded-2xl bg-[#ECFAF2] px-4 py-3.5 text-[13.5px] text-[#0F172A]">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#157A4B]" aria-hidden="true" />
                <p className="leading-snug">
                  ProofCart compares strictly on verified specs, conflicts, and safety disclosures — never declaring an overall winner from price or star ratings alone.
                </p>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-white px-6 py-4">
              <span className="text-[14px] font-medium text-ink-muted tabular-nums">
                {selected.length} of 3 picked
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-2 text-[14px] font-medium text-ink-muted hover:text-ink"
                >
                  Skip, I&apos;ll explore on my own
                </button>
                <Button disabled={selected.length < 2} onClick={() => onConfirm(selected)}>
                  Compare selected
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
