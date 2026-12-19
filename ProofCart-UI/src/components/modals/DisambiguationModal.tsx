import { useEffect } from 'react';
import { PackageSearch, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button, EDITORIAL_EASE } from '@/components/ui/Primitives';
import { formatCategoryLabel } from '@/lib/format';
import type { DisambiguationOption } from '@/types/report';

interface DisambiguationModalProps {
  query: string;
  options: DisambiguationOption[];
  onClose: () => void;
  onSelect: (option: DisambiguationOption) => void;
}

/**
 * Shows brand, model, and variant choices when a search matches multiple products
 * (required by DESIGN.md section 1: New check).
 */
export function DisambiguationModal({
  query,
  options,
  onClose,
  onSelect,
}: DisambiguationModalProps) {
  const open = options.length > 0;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="disambiguate-title"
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
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
            className="relative z-10 flex w-full max-w-[740px] max-h-[90vh] flex-col rounded-[28px] border border-slate-200 bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <span className="text-[13px] font-medium text-muted">
                Multiple matches found for “{query}”
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close match selector"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-6">
              <h2
                id="disambiguate-title"
                className="font-display text-[26px] font-bold tracking-[-0.02em] text-primary"
              >
                Select the exact model or variant
              </h2>
              <p className="mt-1.5 text-[15px] text-muted">
                Confirming the variant avoids mixing specs from unrelated releases.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelect(opt)}
                    className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-[#525CEB] hover:bg-[#EEF0FF]/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary-border bg-primary-soft text-primary">
                      <PackageSearch className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] font-medium text-ink-muted">
                        {opt.brand} — {formatCategoryLabel(opt.category)}
                      </span>
                      <span className="mt-0.5 block text-[15px] font-bold text-ink">
                        {opt.model}
                      </span>
                      <span className="block text-[13px] text-ink-muted">
                        Variant: {opt.variant}
                      </span>
                      <span className="mt-1.5 block text-[12px] text-ink-subtle leading-snug">
                        {opt.summary_note}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end border-t border-border px-6 py-4">
              <Button variant="secondary" size="compact" onClick={onClose}>
                Edit search
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
