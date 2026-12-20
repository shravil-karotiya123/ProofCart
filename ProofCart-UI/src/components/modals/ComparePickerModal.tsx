import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Lock, Search, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/Primitives';
import {
  FEATURE_META,
  FEATURE_ORDER,
  getSelectableCatalogProducts,
} from '@/lib/catalog';
import { formatCategoryLabel } from '@/lib/format';
import { cn } from '@/lib/cn';
import type {
  HistoryEntry,
  ProductCategory,
  ProofCartFeature,
  RequestedCategory,
} from '@/types/report';

interface ComparePickerModalProps {
  open: boolean;
  feature: ProofCartFeature;
  initialSelectedIds: string[];
  initialCustomQuery?: string | null;
  history: HistoryEntry[];
  onClose: () => void;
  onFeatureChange: (feature: ProofCartFeature) => void;
  onConfirmCompare: (selectedSampleIds: string[]) => void;
  onConfirmSingle: (feature: Exclude<ProofCartFeature, 'evidence_compare'>, sampleId: string) => void;
  onConfirmCustomLive: (
    feature: ProofCartFeature,
    queries: string[],
    category: RequestedCategory
  ) => void;
}

const CATEGORY_FILTERS: Array<{ key: 'all' | ProductCategory; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'electronics', label: 'Electronics' },
  { key: 'cosmetics', label: 'Cosmetics' },
  { key: 'packaged_food', label: 'Packaged food' },
];

export function ComparePickerModal({
  open,
  feature,
  initialSelectedIds,
  initialCustomQuery = null,
  history,
  onClose,
  onFeatureChange,
  onConfirmCompare,
  onConfirmSingle,
  onConfirmCustomLive,
}: ComparePickerModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const allProducts = useMemo(() => getSelectableCatalogProducts(), []);
  const meta = FEATURE_META[feature];
  const isCompare = meta.selectionMode === 'compare';

  const [sourceTab, setSourceTab] = useState<'catalog' | 'custom'>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [selected, setSelected] = useState<string[]>(initialSelectedIds);
  const [customSingle, setCustomSingle] = useState('');
  const [customCompareInputs, setCustomCompareInputs] = useState<string[]>(['', '', '']);
  const [customCategory, setCustomCategory] = useState<RequestedCategory>('auto');
  const [validationNote, setValidationNote] = useState<string | null>(null);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !wasOpenRef.current) {
      const trimmedCustom = initialCustomQuery?.trim() || '';
      if (trimmedCustom) {
        setSourceTab('custom');
        setCustomSingle(trimmedCustom);
        setCustomCompareInputs([trimmedCustom, '', '']);
      } else {
        setSourceTab('catalog');
      }
      setSearchQuery('');
      setCategoryFilter('all');
      setValidationNote(null);
      const validIds = initialSelectedIds.filter((id) => allProducts.some((p) => p.id === id));
      if (isCompare) {
        setSelected(
          validIds.length > 0 ? validIds.slice(0, 3) : meta.defaultIds.slice(0, 3)
        );
      } else {
        setSelected(validIds.length > 0 ? [validIds[0]] : [meta.defaultIds[0]]);
      }

      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (!open && wasOpenRef.current && dialog.open) {
      dialog.close();
    }
    wasOpenRef.current = open;
  }, [open, initialSelectedIds, initialCustomQuery, allProducts, isCompare, meta.defaultIds]);

  // Progressive fallback for light dismiss on browsers lacking `closedby="any"`
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProducts.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return item.searchText.includes(q);
    });
  }, [allProducts, categoryFilter, searchQuery]);

  const handleFeatureSwitch = (nextFeature: ProofCartFeature) => {
    setValidationNote(null);
    onFeatureChange(nextFeature);
    const nextMeta = FEATURE_META[nextFeature];
    if (nextMeta.selectionMode === 'compare') {
      setSelected((prev) =>
        prev.length >= 2 ? prev.slice(0, 3) : nextMeta.defaultIds.slice(0, 3)
      );
    } else {
      setSelected((prev) => (prev.length >= 1 ? [prev[0]] : [nextMeta.defaultIds[0]]));
    }
  };

  const toggleItem = (id: string) => {
    setValidationNote(null);
    if (!isCompare) {
      setSelected([id]);
      return;
    }
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const handleSubmit = () => {
    setValidationNote(null);
    if (sourceTab === 'custom') {
      if (isCompare) {
        const entries = customCompareInputs.map((v) => v.trim()).filter((v) => v.length >= 2);
        if (entries.length < 2) {
          setValidationNote('Enter at least 2 product names, links, or barcodes (at least 2 characters each).');
          return;
        }
        onConfirmCustomLive(feature, entries.slice(0, 3), customCategory);
        return;
      }
      const single = customSingle.trim();
      if (single.length < 2) {
        setValidationNote('Enter a product name (at least 2 characters), product URL, or barcode.');
        return;
      }
      onConfirmCustomLive(feature, [single], customCategory);
      return;
    }

    if (isCompare) {
      if (selected.length < 2) {
        setValidationNote('Select 2 or 3 products to compare.');
        return;
      }
      onConfirmCompare(selected.slice(0, 3));
      return;
    }

    if (selected.length < 1) {
      setValidationNote('Select 1 product to inspect.');
      return;
    }
    onConfirmSingle(feature as Exclude<ProofCartFeature, 'evidence_compare'>, selected[0]);
  };

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
      if (dialog.open) dialog.close();
    }
    onClose();
  };

  const canSubmit =
    sourceTab === 'custom'
      ? isCompare
        ? customCompareInputs.filter((v) => v.trim().length >= 2).length >= 2
        : customSingle.trim().length >= 2
      : isCompare
        ? selected.length >= 2
        : selected.length >= 1;

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="product-picker-title"
      onClose={() => {
        const dialog = dialogRef.current;
        if (dialog) dialog.returnValue = '';
        onClose();
      }}
      className="proofcart-dialog"
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col rounded-[24px] sm:rounded-[28px] border border-slate-200 bg-white shadow-2xl overflow-hidden">
        {/* Top bar with function switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-3 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Choose ProofCart function">
            {FEATURE_ORDER.map((fk) => {
              const fm = FEATURE_META[fk];
              const active = fk === feature;
              return (
                <button
                  key={fk}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleFeatureSwitch(fk)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition-colors',
                    active
                      ? 'bg-[#525CEB] text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-[#EEF0FF] hover:text-[#4A47D5]'
                  )}
                >
                  {fm.shortLabel}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close product picker"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <h1
            id="product-picker-title"
            className="font-display text-[24px] sm:text-[28px] font-bold leading-[1.15] tracking-[-0.02em] text-ink"
          >
            {meta.label}: select {isCompare ? '2 or 3 products' : 'a product'}
          </h1>
          <p className="mt-1.5 text-[14.5px] text-ink-muted">
            {meta.description}
          </p>

          {/* Catalog vs Custom Live tabs */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                aria-pressed={sourceTab === 'catalog'}
                onClick={() => {
                  setSourceTab('catalog');
                  setValidationNote(null);
                }}
                className={cn(
                  'rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition-colors',
                  sourceTab === 'catalog'
                    ? 'bg-white text-[#4A47D5] shadow-sm'
                    : 'text-slate-600 hover:text-ink'
                )}
              >
                Website products ({allProducts.length})
              </button>
              <button
                type="button"
                aria-pressed={sourceTab === 'custom'}
                onClick={() => {
                  setSourceTab('custom');
                  setValidationNote(null);
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition-colors',
                  sourceTab === 'custom'
                    ? 'bg-white text-[#4A47D5] shadow-sm'
                    : 'text-slate-600 hover:text-ink'
                )}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Custom live lookup</span>
              </button>
            </div>
          </div>

          {sourceTab === 'catalog' ? (
            <>
              {/* Search & Category filters */}
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <label htmlFor="picker-search-input" className="sr-only">
                    Filter products by name, brand, or category
                  </label>
                  <input
                    id="picker-search-input"
                    type="search"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search all ${allProducts.length} products (e.g. boAt, LG, Derma Co, Granola)...`}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-[16px] sm:text-[13.5px] text-ink placeholder:text-slate-400 focus-visible:border-[#525CEB] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#525CEB]/30"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_FILTERS.map((cat) => {
                    const active = categoryFilter === cat.key;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCategoryFilter(cat.key)}
                        className={cn(
                          'rounded-lg border px-2.5 py-1.5 text-[12px] font-semibold transition-colors',
                          active
                            ? 'border-[#525CEB] bg-[#EEF0FF] text-[#4A47D5]'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        )}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* All static products grid */}
              {filteredProducts.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center">
                  <p className="text-[14px] font-medium text-ink">
                    No static products match &ldquo;{searchQuery}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (isCompare) {
                        setCustomCompareInputs([searchQuery.trim(), '', '']);
                      } else {
                        setCustomSingle(searchQuery.trim());
                      }
                      setSourceTab('custom');
                    }}
                    className="mt-2 text-[13.5px] font-semibold text-[#4A47D5] underline underline-offset-4 hover:text-primary"
                  >
                    Run live n8n search for &ldquo;{searchQuery.trim()}&rdquo; instead
                  </button>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {filteredProducts.map((item) => {
                    const isSelected = selected.includes(item.id);
                    const disabled = isCompare && !isSelected && selected.length >= 3;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={disabled}
                        aria-pressed={isSelected}
                        onClick={() => toggleItem(item.id)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all',
                          isSelected
                            ? 'border-[#525CEB] bg-[#EEF0FF]/75 shadow-sm'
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
                              {item.brand[0] || item.title[0]}
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-bold text-ink">
                            {item.title}
                          </span>
                          <span className="block truncate text-[12px] text-ink-muted">
                            {item.subtitle}
                          </span>
                          <span className="block truncate text-[11px] text-slate-500 mt-0.5">
                            {item.auditLine}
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
              )}

              {history.length > 0 && (
                <p className="mt-3 text-[12px] text-ink-subtle">
                  {history.length} saved {history.length === 1 ? 'report' : 'reports'} also available in History.
                </p>
              )}
            </>
          ) : (
            <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-[13px] text-ink-muted leading-relaxed">
                Runs the full live 8-stage n8n pipeline (SerpAPI + Firecrawl v2 + Google Gemini) on any product name, marketplace URL, or 6–14 digit barcode.
              </p>

              {isCompare ? (
                <div className="flex flex-col gap-2.5">
                  {customCompareInputs.map((val, idx) => (
                    <div key={idx}>
                      <label
                        htmlFor={`custom-compare-${idx}`}
                        className="block text-[12.5px] font-semibold text-ink mb-1"
                      >
                        Product {idx + 1} {idx < 2 ? '(required)' : '(optional)'}
                      </label>
                      <input
                        id={`custom-compare-${idx}`}
                        type="text"
                        autoFocus={idx === 0}
                        value={val}
                        onChange={(e) => {
                          const next = customCompareInputs.slice();
                          next[idx] = e.target.value;
                          setCustomCompareInputs(next);
                          setValidationNote(null);
                        }}
                        placeholder={
                          idx === 0
                            ? 'e.g. boAt Airdopes 141'
                            : idx === 1
                              ? 'e.g. Noise Buds VS104 Max'
                              : 'e.g. OnePlus Nord Buds 2r'
                        }
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-[16px] sm:text-[14px] text-ink placeholder:text-slate-400 focus-visible:border-[#525CEB] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#525CEB]/30"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div>
                  <label htmlFor="custom-single-input" className="block text-[12.5px] font-semibold text-ink mb-1">
                    Product name, URL, or barcode
                  </label>
                  <input
                    id="custom-single-input"
                    type="text"
                    autoFocus
                    value={customSingle}
                    onChange={(e) => {
                      setCustomSingle(e.target.value);
                      setValidationNote(null);
                    }}
                    placeholder="e.g. Boat Airdopes 141, https://www.amazon.in/..., or 8901030865279"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-[16px] sm:text-[14px] text-ink placeholder:text-slate-400 focus-visible:border-[#525CEB] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#525CEB]/30"
                  />
                </div>
              )}

              <div>
                <label htmlFor="custom-category-select" className="block text-[12.5px] font-semibold text-ink mb-1">
                  Category checklist
                </label>
                <select
                  id="custom-category-select"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value as RequestedCategory)}
                  className="w-full sm:w-[240px] min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-[13.5px] text-ink"
                >
                  <option value="auto">Auto-detect</option>
                  {(['electronics', 'cosmetics', 'packaged_food'] as ProductCategory[]).map((c) => (
                    <option key={c} value={c}>
                      {formatCategoryLabel(c)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {validationNote && (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-contradicted-border bg-contradicted-bg px-3.5 py-2 text-[13px] font-medium text-contradicted"
            >
              {validationNote}
            </p>
          )}

          {/* Notice strip */}
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-[#ECFAF2] px-4 py-3 text-[12.5px] text-[#0F172A]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#157A4B]" aria-hidden="true" />
            <p className="leading-snug">
              {sourceTab === 'catalog'
                ? 'Selected website products are sent to your production n8n webhook (Process Static Feature Audit) so every function executes through n8n without wasting search API quota.'
                : 'Custom lookups call the full live n8n pipeline and use your configured SerpAPI, Firecrawl, and Gemini credentials.'}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-white px-6 py-4">
          <span className="text-[13.5px] font-medium text-ink-muted tabular-nums">
            {sourceTab === 'custom'
              ? isCompare
                ? `${customCompareInputs.filter((v) => v.trim().length >= 2).length} of 3 entered`
                : customSingle.trim().length >= 2
                  ? 'Ready for live check'
                  : 'Enter a product to check'
              : isCompare
                ? `${selected.length} of 3 picked`
                : selected.length === 1
                  ? '1 product selected'
                  : 'Select 1 product'}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-3 py-2 text-[13.5px] font-medium text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
            <Button disabled={!canSubmit} onClick={handleSubmit}>
              {sourceTab === 'custom' ? `Run live ${meta.shortLabel}` : meta.ctaLabel}
            </Button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
