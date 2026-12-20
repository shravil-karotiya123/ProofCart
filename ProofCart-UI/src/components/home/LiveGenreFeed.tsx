import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, RefreshCw, ShieldCheck, Star } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import {
  fetchDashboardFeed,
  mapGenreToCategory,
  type LiveFeedGenre,
  type LiveFeedProduct,
  type LiveFeedResponse,
} from '@/lib/liveFeed';
import { cn } from '@/lib/cn';
import { UI_COPY } from '@/lib/i18n';
import type { RequestedCategory, SupportedLanguage } from '@/types/report';

interface LiveGenreFeedProps {
  language?: SupportedLanguage;
  onCheckProduct: (query: string, category: RequestedCategory, imageUrl?: string) => void;
}

const GENRE_STYLES: Record<
  string,
  { subtitle: string; bgClass: string; accentText: string }
> = {
  audio: {
    subtitle: 'ANC vs ENC checks & battery conflicts',
    bgClass: 'bg-[#EEEDFE]/90 border-[#DCD9FE]',
    accentText: 'text-[#4A47D5]',
  },
  phones_tv: {
    subtitle: 'Energy labels, warranty & IP ratings',
    bgClass: 'bg-[#EBF5FF]/90 border-[#CFE5FC]',
    accentText: 'text-[#1D5FAD]',
  },
  apparel: {
    subtitle: 'Fabric blends, GSM & sole disclosures',
    bgClass: 'bg-[#FFF0F3]/90 border-[#F9D5DD]',
    accentText: 'text-[#A52246]',
  },
  skincare: {
    subtitle: 'Active percentages, INCI & CDSCO checks',
    bgClass: 'bg-[#EAFBF1]/90 border-[#C3EBD4]',
    accentText: 'text-[#157A4B]',
  },
  watches: {
    subtitle: 'WR rating truth & warranty coverage',
    bgClass: 'bg-[#FFF9E6]/90 border-[#F5E3A8]',
    accentText: 'text-[#805000]',
  },
  packaged_food: {
    subtitle: 'Ingredients, allergens & nutrition facts',
    bgClass: 'bg-[#FFF3E8]/90 border-[#F8D8BE]',
    accentText: 'text-[#B45309]',
  },
};

const DEFAULT_GENRE_STYLE = {
  subtitle: 'Live marketplace listings',
  bgClass: 'bg-white/90 border-slate-200',
  accentText: 'text-[#4A47D5]',
};

function getStoreBadge(store: string): { bg: string; glyph: string } {
  const s = store.toLowerCase();
  if (s.includes('amazon')) return { bg: 'bg-[#FEF3C7] text-[#1E293B]', glyph: 'a' };
  if (s.includes('flipkart')) return { bg: 'bg-[#FDE047] text-[#1D4ED8]', glyph: 'f' };
  if (s.includes('nykaa')) return { bg: 'bg-[#FCE7F3] text-[#BE185D]', glyph: 'N' };
  if (s.includes('myntra')) return { bg: 'bg-[#FFE4E6] text-[#E11D48]', glyph: 'M' };
  if (s.includes('blinkit')) return { bg: 'bg-[#FEF08A] text-[#15803D]', glyph: 'b' };
  if (s.includes('zepto')) return { bg: 'bg-[#F3E8FF] text-[#6B21A8]', glyph: 'z' };
  if (s.includes('croma')) return { bg: 'bg-[#DCFCE7] text-[#0F766E]', glyph: 'c' };
  return {
    bg: 'bg-slate-100 text-slate-700',
    glyph: (store.trim()[0] || 'S').toUpperCase(),
  };
}

function formatRelativeTime(iso: string | null): string {
  if (!iso) return 'Just now';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Recently';
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  return `${diffDay}d ago`;
}

/**
 * Replaces the static ShowcaseGrid with live cached multi-genre products from n8n Data Table,
 * reusing the exact pastel category containers and pop-out hover card behavior.
 */
export function LiveGenreFeed({ language = 'en', onCheckProduct }: LiveGenreFeedProps) {
  const copy = UI_COPY[language];
  const [feed, setFeed] = useState<LiveFeedResponse | null>(null);
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const loadFeed = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadFailed(false);
    const data = await fetchDashboardFeed(signal);
    if (!signal?.aborted) {
      if (data && data.genres.length > 0) {
        setFeed(data);
        setLoadFailed(false);
      } else {
        setLoadFailed(true);
      }
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadFeed(controller.signal);
    return () => controller.abort();
  }, [loadFeed]);

  const visibleGenres: LiveFeedGenre[] = feed
    ? selectedGenre === 'all'
      ? feed.genres
      : feed.genres.filter((g) => g.genreKey === selectedGenre)
    : [];

  return (
    <section
      id="showcase-section"
      aria-labelledby="showcase-heading"
      className="mx-auto w-full max-w-page px-4 pt-8 pb-16 sm:px-6 lg:px-8"
    >
      {/* Centered heading matching the original static showcase */}
      <div className="text-center">
        <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BCE5D1] bg-[#E8F8F0] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#157A4B]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            {copy.refreshesEvery} {feed?.refreshIntervalHours || 6}h
          </span>
          {feed?.lastRefreshedAt && (
            <span className="text-[12px] font-medium text-muted tabular-nums">
              {formatRelativeTime(feed.lastRefreshedAt)}
            </span>
          )}
          <button
            type="button"
            onClick={() => loadFeed()}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-full border border-[#D7DAFE] bg-[#EEF0FF] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#4A47D5] hover:bg-[#E1E4FE] transition-colors disabled:opacity-60"
          >
            <RefreshCw className={cn('h-3 w-3', loading && 'animate-spin')} aria-hidden="true" />
            <span>{copy.reloadLabel}</span>
          </button>
        </div>

        <h2
          id="showcase-heading"
          className="font-display text-[30px] sm:text-[40px] lg:text-[44px] font-bold leading-[1.15] tracking-[-0.025em] text-[#0F172A]"
        >
          {copy.liveHeadingPrefix}{' '}
          <span className="inline-block bg-[#FDF0B5] px-3 py-0.5 text-[#0F172A]">
            {copy.liveHeadingHighlight}
          </span>
        </h2>
        <p className="mt-2.5 text-[15px] sm:text-[16px] text-slate-600">
          {copy.liveSubtitle}
        </p>
      </div>

      {/* Loading skeleton */}
      {loading && !feed && (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-[340px] animate-pulse rounded-[28px] border border-slate-200/80 bg-white/70 p-6"
            />
          ))}
        </div>
      )}

      {/* Offline / empty fallback */}
      {!loading && loadFailed && !feed && (
        <div className="mx-auto mt-8 max-w-[540px] rounded-2xl border border-slate-200 bg-white/95 p-6 text-center shadow-soft">
          <p className="text-[14.5px] font-medium text-ink">
            {copy.liveLoadError}
          </p>
          <p className="mt-1 text-[13px] text-slate-500">
            {copy.liveLoadErrorSub}
          </p>
          <button
            type="button"
            onClick={() => loadFeed()}
            className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#525CEB] px-4 text-[13px] font-semibold text-white hover:bg-[#4340C8] transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.retryFeed}</span>
          </button>
        </div>
      )}

      {/* Genre filter chips */}
      {feed && (
        <>
          <div className="mt-7 flex items-center justify-start sm:justify-center gap-2.5 overflow-x-auto no-scrollbar pb-2">
            <button
              type="button"
              aria-pressed={selectedGenre === 'all'}
              onClick={() => setSelectedGenre('all')}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-4 py-2 text-[13.5px] font-medium transition-all',
                selectedGenre === 'all'
                  ? 'border-[#525CEB] bg-[#525CEB] text-white shadow-sm'
                  : 'border-[#DCE2F0] bg-white/90 text-ink hover:border-[#525CEB] hover:text-[#5250E4] backdrop-blur-sm'
              )}
            >
              <span>{copy.allGenres}</span>
            </button>
            {feed.genres.map((genre) => {
              const active = selectedGenre === genre.genreKey;
              return (
                <button
                  key={genre.genreKey}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedGenre(genre.genreKey)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-4 py-2 text-[13.5px] font-medium transition-all',
                    active
                      ? 'border-[#525CEB] bg-[#525CEB] text-white shadow-sm'
                      : 'border-[#DCE2F0] bg-white/90 text-ink hover:border-[#525CEB] hover:text-[#5250E4] backdrop-blur-sm'
                  )}
                >
                  <span>{copy.genreLabels[genre.genreKey] || genre.genreLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Pastel Category Containers with pop-out hover cards */}
          <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {visibleGenres.map((genre) => {
              const style = GENRE_STYLES[genre.genreKey] || DEFAULT_GENRE_STYLE;
              const isExpanded = selectedGenre === genre.genreKey;
              const showFullGenre = isExpanded || showAllProducts;
              const displayedItems = showFullGenre ? genre.items : genre.items.slice(0, 3);
              if (displayedItems.length === 0) return null;

              const colSpan = visibleGenres.length === 1 ? 'lg:col-span-12' : 'lg:col-span-4';
              const innerGrid = isExpanded
                ? 'grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3'
                : 'grid-cols-1 min-[480px]:grid-cols-2';

              return (
                <div
                  key={genre.genreKey}
                  className={cn(
                    'relative rounded-[28px] border p-5 sm:p-6 backdrop-blur-md transition-shadow overflow-visible',
                    style.bgClass,
                    colSpan
                  )}
                >
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div>
                      <h3 className="font-display text-[20px] sm:text-[22px] font-bold text-[#0F172A] leading-tight">
                        {copy.genreLabels[genre.genreKey] || genre.genreLabel}
                      </h3>
                      <p className="mt-0.5 text-[12.5px] text-slate-600">{style.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedGenre(isExpanded ? 'all' : genre.genreKey)
                      }
                      className={cn(
                        'inline-flex items-center gap-1 text-[13.5px] font-semibold shrink-0 hover:underline',
                        style.accentText
                      )}
                    >
                      <span>{isExpanded ? copy.showAll : copy.viewAll}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className={cn('grid gap-3.5 overflow-visible', innerGrid)}>
                    {displayedItems.map((product, idx) => (
                      <LiveProductPopoutCard
                        key={product.id}
                        product={product}
                        checkTruthLabel={copy.checkTruth}
                        openLabel={copy.openLabel}
                        featured={!showFullGenre && displayedItems.length === 3 && idx === 0}
                        onCheck={() =>
                          onCheckProduct(
                            product.title,
                            mapGenreToCategory(product.genreKey),
                            product.image || undefined
                          )
                        }
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {selectedGenre === 'all' &&
            feed.genres.some((genre) => genre.items.length > 3) && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAllProducts((prev) => !prev)}
                  className="inline-flex min-h-[44px] min-w-[148px] items-center justify-center rounded-xl border border-[#BFC4FC] bg-[#F4F5FF] px-6 py-2.5 text-[14.5px] font-semibold text-[#5250E4] transition-colors hover:bg-[#E7E9FE]"
                >
                  {showAllProducts ? copy.showLess : copy.viewMore}
                </button>
              </div>
            )}
        </>
      )}
    </section>
  );
}

/**
 * Pop-out hover card matching the original static ShowcaseGrid ProductPopoutCard behavior:
 * Hover/focus lifts the card and scales the product image out past its border while expanding
 * the full untruncated product title.
 */
function LiveProductPopoutCard({
  product,
  featured,
  checkTruthLabel,
  openLabel,
  onCheck,
}: {
  product: LiveFeedProduct;
  featured: boolean;
  checkTruthLabel: string;
  openLabel: string;
  onCheck: () => void;
}) {
  const [imgHidden, setImgHidden] = useState(false);
  const storeBadge = getStoreBadge(product.store);
  const priceLabel =
    product.extractedPrice !== null && product.extractedPrice > 0
      ? formatCurrency(product.extractedPrice, product.currency || 'INR')
      : product.priceRaw || 'Price unavailable';
  const hasLink = /^https?:\/\//i.test(product.link);
  const hasImg = !imgHidden && /^https?:\/\//i.test(product.image);

  const badgeTone =
    product.rating !== null && product.rating >= 4
      ? 'bg-[#E8F8F0] border-[#BCE5D1] text-[#157A4B]'
      : product.rating !== null && product.rating < 3.5
        ? 'bg-[#FCE8E6] border-[#F2B8B5] text-[#A52222]'
        : 'bg-[#FFF4D6] border-[#F5D07A] text-[#805000]';

  return (
    <div
      className={cn(
        'group relative z-0 hover:z-40 focus-within:z-40 overflow-visible',
        featured && 'min-[480px]:col-span-2'
      )}
    >
      <article
        onClick={onCheck}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onCheck();
          }
        }}
        className={cn(
          'relative flex h-full cursor-pointer flex-col rounded-2xl border border-white bg-white p-3.5 shadow-soft transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          'sm:group-hover:shadow-popout sm:group-hover:border-[#525CEB]/40 sm:group-hover:scale-[1.03] sm:group-hover:-translate-y-1',
          'group-focus-within:shadow-popout group-focus-within:border-[#525CEB]/60'
        )}
      >
        {/* Image stage — pops physically OUT of the card container on hover */}
        <div
          className={cn(
            'relative flex items-center justify-center rounded-xl bg-white p-2 overflow-visible shrink-0',
            featured ? 'h-[168px] w-full' : 'h-[138px] w-full'
          )}
        >
          {hasImg ? (
            <img
              src={product.image}
              alt={product.title}
              loading="lazy"
              onError={() => setImgHidden(true)}
              className={cn(
                'h-full w-full object-contain rounded-lg transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] origin-center',
                'sm:group-hover:scale-[1.28] sm:group-hover:-translate-y-5 sm:group-hover:drop-shadow-[0_18px_28px_rgba(15,23,42,0.28)] sm:group-hover:z-50',
                'group-focus-within:scale-[1.05] sm:group-focus-within:scale-[1.22] sm:group-focus-within:-translate-y-4'
              )}
            />
          ) : (
            <span className="text-[12px] font-medium text-slate-400">No preview</span>
          )}

          {/* Floating badge that lifts out on hover */}
          {product.rating !== null && (
            <span
              className={cn(
                'pointer-events-none absolute -top-2 -right-2 inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[11px] font-bold shadow-sm transition-all duration-200 tabular-nums',
                badgeTone,
                'opacity-95 group-hover:opacity-100 group-hover:scale-110 group-hover:-translate-y-1'
              )}
            >
              <Star className="h-3 w-3 fill-current" aria-hidden="true" />
              <span>{product.rating.toFixed(1)}</span>
            </span>
          )}
        </div>

        {/* Text content (truncates neatly idle, expands cleanly on hover) */}
        <div className="mt-3 flex flex-1 flex-col min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 truncate">
            {product.store}
          </span>
          <h4 className="mt-0.5 text-[13.5px] font-semibold text-ink leading-snug line-clamp-1 group-hover:line-clamp-none transition-all">
            {product.title}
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
              {priceLabel}
            </span>
            {product.reviews !== null && (
              <span className="text-[11px] text-slate-400 tabular-nums truncate">
                ({product.reviews.toLocaleString('en-IN')})
              </span>
            )}
          </div>

          {product.delivery && (
            <p className="mt-1.5 text-[11.5px] font-medium text-slate-500 line-clamp-1">
              {product.delivery}
            </p>
          )}

          <div className="mt-auto flex items-center gap-2 pt-3 border-t border-slate-100">
            <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#5250E4] group-hover:underline">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{checkTruthLabel}</span>
            </span>
            {hasLink && (
              <a
                href={product.link}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`Open ${product.title} on ${product.store}`}
                className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[#D7DAFE] bg-[#EEF0FF] px-2.5 py-1 text-[11.5px] font-semibold text-[#4A47D5] hover:bg-[#DFE3FE] transition-colors"
              >
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                <span>{openLabel}</span>
              </a>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
