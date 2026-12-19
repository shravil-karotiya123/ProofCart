import { useState } from 'react';
import { ArrowRight, CheckCircle2, ExternalLink, Scale, AlertTriangle, HelpCircle } from 'lucide-react';
import {
  CATEGORY_GROUPS,
  SHOWCASE_PRODUCTS,
  type ShowcaseProduct,
} from '@/data/showcaseCatalog';
import { cn } from '@/lib/cn';

interface ShowcaseGridProps {
  onOpenProduct: (productId: string) => void;
  onAddToCompare: (productId: string) => void;
}

const FILTER_CHIPS: Array<{ key: string; label: string }> = [
  { key: 'all', label: 'All Categories' },
  { key: 'audio', label: 'Audio & Earbuds' },
  { key: 'phones_tv', label: 'Phones & TV' },
  { key: 'apparel', label: 'Footwear & Apparel' },
  { key: 'skincare', label: 'Skincare & Beauty' },
  { key: 'watches', label: 'Watches' },
  { key: 'flagged', label: 'Flagged Claims Only' },
];

/**
 * Exact Buyhatke Images 3–5 section:
 * - Centered heading with soft yellow highlight ("Real Evidence")
 * - Horizontal scrollable filter chips
 * - Pastel-tinted rounded-3xl category containers (Lavender, Sky, Rose, Mint, Yellow)
 * - Pop-out hover product cards where hovering makes the product image POP OUT larger
 *   outside the container with full name, brand, Trust Score, and quick actions!
 */
export function ShowcaseGrid({ onOpenProduct, onAddToCompare }: ShowcaseGridProps) {
  const [filter, setFilter] = useState<string>('all');

  const visibleGroups = CATEGORY_GROUPS.filter((group) => {
    if (filter === 'all' || filter === 'flagged') return true;
    return group.key === filter;
  });

  const getProductsForGroup = (groupKey: string) =>
    SHOWCASE_PRODUCTS.filter((p) => {
      if (p.categoryGroup !== groupKey) return false;
      if (filter === 'flagged') return p.auditTone !== 'supported';
      return true;
    });

  return (
    <section
      id="showcase-section"
      aria-labelledby="showcase-heading"
      className="mx-auto w-full max-w-page px-4 pt-8 pb-16 sm:px-6 lg:px-8"
    >
      {/* Centered heading with Buyhatke soft yellow highlight behind key phrase */}
      <div className="text-center">
        <h2
          id="showcase-heading"
          className="font-display text-[30px] sm:text-[40px] lg:text-[44px] font-bold leading-[1.15] tracking-[-0.025em] text-[#0F172A]"
        >
          Checks for You With{' '}
          <span className="inline-block bg-[#FDF0B5] px-3 py-0.5 text-[#0F172A]">
            Real Evidence
          </span>
        </h2>
        <p className="mt-2.5 text-[15px] sm:text-[16px] text-slate-600">
          Hover any product card to lift it out of its frame and preview its name, score, and key finding.
        </p>
      </div>

      {/* Horizontal filter chips row echoing Buyhatke Image 3 */}
      <div className="mt-7 flex items-center justify-start sm:justify-center gap-2.5 overflow-x-auto no-scrollbar pb-2">
        {FILTER_CHIPS.map((chip) => {
          const active = filter === chip.key;
          return (
            <button
              key={chip.key}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(chip.key)}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-4 py-2 text-[13.5px] font-medium transition-all',
                active
                  ? 'border-[#525CEB] bg-[#525CEB] text-white shadow-sm'
                  : 'border-[#DCE2F0] bg-white/90 text-ink hover:border-[#525CEB] hover:text-[#5250E4] backdrop-blur-sm'
              )}
            >
              <span>{chip.label}</span>
              {!active && <ExternalLink className="h-3 w-3 text-[#525CEB]" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      {/* Pastel Category Containers (Row 1: 3 columns, Row 2: 2 balanced columns) */}
      <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {visibleGroups.map((group) => {
          const items = getProductsForGroup(group.key);
          if (items.length === 0) return null;

          // Keep a super clean 3-top + 2-bottom Buyhatke rhythm across all 10 unique images
          const colSpan =
            visibleGroups.length === 1
              ? 'lg:col-span-12'
              : group.key === 'skincare' || group.key === 'watches'
                ? 'lg:col-span-6'
                : 'lg:col-span-4';

          const innerGrid =
            group.key === 'skincare' || group.key === 'watches'
              ? 'grid-cols-1'
              : 'grid-cols-1 min-[480px]:grid-cols-2';

          return (
            <div
              key={group.key}
              className={cn(
                'relative rounded-[28px] border p-5 sm:p-6 backdrop-blur-md transition-shadow overflow-visible',
                group.bgClass,
                colSpan
              )}
            >
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-display text-[20px] sm:text-[22px] font-bold text-[#0F172A] leading-tight">
                    {group.title}
                  </h3>
                  <p className="mt-0.5 text-[12.5px] text-slate-600">{group.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenProduct(items[0].id)}
                  className={cn(
                    'inline-flex items-center gap-1 text-[13.5px] font-semibold shrink-0 hover:underline',
                    group.accentText
                  )}
                >
                  <span>View all</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className={cn('grid gap-3.5 overflow-visible', innerGrid)}>
                {items.map((product, idx) => (
                  <ProductPopoutCard
                    key={product.id}
                    product={product}
                    featured={
                      group.key === 'skincare' ||
                      group.key === 'watches' ||
                      (items.length === 3 && idx === 0)
                    }
                    onOpen={() => onOpenProduct(product.id)}
                    onCompare={() => onAddToCompare(product.id)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Product card with dramatic yet crisp POP-OUT HOVER effect:
 * On mouse hover / keyboard focus, the image smoothly lifts and breaks out
 * larger beyond its card border (`scale-[1.2] -translate-y-4`) inside a crisp floating frame,
 * revealing the FULL untruncated product title, brand, Trust Score, and quick action buttons!
 */
function ProductPopoutCard({
  product,
  featured,
  onOpen,
  onCompare,
}: {
  product: ShowcaseProduct;
  featured: boolean;
  onOpen: () => void;
  onCompare: () => void;
}) {
  const storeBadge =
    product.storeTag === 'amazon'
      ? { bg: 'bg-[#FEF3C7] text-[#1E293B]', glyph: 'a' }
      : product.storeTag === 'flipkart'
        ? { bg: 'bg-[#FDE047] text-[#1D4ED8]', glyph: 'f' }
        : product.storeTag === 'nykaa'
          ? { bg: 'bg-[#FCE7F3] text-[#BE185D]', glyph: 'N' }
          : { bg: 'bg-[#FFE4E6] text-[#E11D48]', glyph: 'M' };

  const statusColor =
    product.auditTone === 'supported'
      ? 'text-[#157A4B]'
      : product.auditTone === 'contradicted'
        ? 'text-[#A52222]'
        : 'text-[#805000]';

  const statusBg =
    product.auditTone === 'supported'
      ? 'bg-[#E8F8F0] border-[#BCE5D1] text-[#157A4B]'
      : product.auditTone === 'contradicted'
        ? 'bg-[#FCE8E6] border-[#F2B8B5] text-[#A52222]'
        : 'bg-[#FFF4D6] border-[#F5D07A] text-[#805000]';

  const StatusIcon =
    product.auditTone === 'supported'
      ? CheckCircle2
      : product.auditTone === 'contradicted'
        ? AlertTriangle
        : HelpCircle;

  return (
    <div
      className={cn(
        'group relative z-0 hover:z-40 focus-within:z-40 overflow-visible',
        featured && !product.categoryGroup.includes('skincare') && !product.categoryGroup.includes('watches') && 'min-[480px]:col-span-2'
      )}
    >
      {/* Card base (stays cleanly aligned in the grid with zero layout shift) */}
      <article
        onClick={onOpen}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen();
          }
        }}
        className={cn(
          'relative flex h-full cursor-pointer flex-col rounded-2xl border border-white bg-white p-3.5 shadow-soft transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          'sm:group-hover:shadow-popout sm:group-hover:border-[#525CEB]/40 sm:group-hover:scale-[1.03] sm:group-hover:-translate-y-1',
          'group-focus-within:shadow-popout group-focus-within:border-[#525CEB]/60',
          featured && (product.categoryGroup === 'skincare' || product.categoryGroup === 'watches')
            ? 'sm:flex-row sm:items-center sm:gap-5 sm:p-4'
            : ''
        )}
      >
        {/* Image stage — pops physically OUT of the card container on hover! */}
        <div
          className={cn(
            'relative flex items-center justify-center rounded-xl bg-white p-2 overflow-visible shrink-0',
            featured && (product.categoryGroup === 'skincare' || product.categoryGroup === 'watches')
              ? 'h-[190px] w-full sm:h-[210px] sm:w-[220px]'
              : featured
                ? 'h-[168px] w-full'
                : 'h-[138px] w-full'
          )}
        >
          <img
            src={product.image}
            alt={product.imageAlt}
            loading="lazy"
            className={cn(
              'h-full w-full object-contain rounded-lg transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] origin-center',
              'sm:group-hover:scale-[1.28] sm:group-hover:-translate-y-5 sm:group-hover:drop-shadow-[0_18px_28px_rgba(15,23,42,0.28)] sm:group-hover:z-50',
              'group-focus-within:scale-[1.05] sm:group-focus-within:scale-[1.22] sm:group-focus-within:-translate-y-4'
            )}
          />

          {/* Floating score pill that appears on top edge when hovered */}
          <span
            className={cn(
              'pointer-events-none absolute -top-2 -right-2 rounded-full border px-2 py-0.5 text-[11px] font-bold shadow-sm transition-all duration-200 tabular-nums',
              statusBg,
              'opacity-95 group-hover:opacity-100 group-hover:scale-110 group-hover:-translate-y-1'
            )}
          >
            {product.trustScore}/100
          </span>
        </div>

        {/* Text content (truncates neatly idle, expands cleanly on hover) */}
        <div className={cn('mt-3 flex flex-1 flex-col min-w-0', featured && (product.categoryGroup === 'skincare' || product.categoryGroup === 'watches') && 'sm:mt-0')}>
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            {product.brand}
          </span>
          <h4 className="mt-0.5 text-[13.5px] font-semibold text-ink leading-snug line-clamp-1 group-hover:line-clamp-none transition-all">
            {product.shortTitle}
          </h4>

          <div className="mt-2 flex items-center gap-1.5">
            <span
              className={cn(
                'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold',
                storeBadge.bg
              )}
              aria-hidden="true"
            >
              {storeBadge.glyph}
            </span>
            <span className="font-display text-[15px] font-bold text-[#0F172A] tabular-nums">
              {product.price}
            </span>
          </div>

          <p className={cn('mt-1.5 flex items-start gap-1 text-[11.5px] font-semibold leading-snug', statusColor)}>
            <StatusIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{product.auditLine}</span>
          </p>

          {(featured && (product.categoryGroup === 'skincare' || product.categoryGroup === 'watches')) && (
            <p className="mt-2.5 text-[13px] text-slate-600 leading-relaxed max-w-[46ch]">
              {product.highlightNote}
            </p>
          )}

          {/* Extra actions smoothly reveal on spotlight cards or hover popout */}
          <div className="mt-3 flex items-center gap-2 pt-2 border-t border-slate-100">
            <span className="text-[12px] font-semibold text-[#5250E4] group-hover:underline">
              Inspect Truth
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCompare();
              }}
              className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[#D7DAFE] bg-[#EEF0FF] px-2.5 py-1 text-[11.5px] font-semibold text-[#4A47D5] hover:bg-[#DFE3FE] transition-colors"
            >
              <Scale className="h-3 w-3" aria-hidden="true" />
              <span>Compare</span>
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
