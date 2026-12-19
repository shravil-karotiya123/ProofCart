import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, RefreshCw, ShieldCheck, Star } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import {
  fetchDashboardFeed,
  mapGenreToCategory,
  type LiveFeedProduct,
  type LiveFeedResponse,
} from '@/lib/liveFeed';
import { cn } from '@/lib/cn';
import type { RequestedCategory } from '@/types/report';

interface LiveGenreFeedProps {
  onCheckProduct: (query: string, category: RequestedCategory) => void;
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

function FeedImage({ src, alt }: { src: string; alt: string }) {
  const [hidden, setHidden] = useState(false);
  if (hidden || !/^https?:\/\//i.test(src)) {
    return (
      <div className="flex h-[132px] w-full items-center justify-center rounded-xl bg-slate-50 text-[12px] font-medium text-slate-400">
        No preview
      </div>
    );
  }
  return (
    <div className="flex h-[132px] w-full items-center justify-center rounded-xl bg-white p-2">
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setHidden(true)}
        className="h-full w-full object-contain rounded-lg"
      />
    </div>
  );
}

/**
 * Isolated live multi-genre dashboard feed backed by the standalone n8n workflow
 * ("Refresh ProofCart Dashboard Feed") and built-in n8n Data Table.
 * Renders nothing if the feed workflow is unavailable or disabled.
 */
export function LiveGenreFeed({ onCheckProduct }: LiveGenreFeedProps) {
  const [feed, setFeed] = useState<LiveFeedResponse | null>(null);
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [reloading, setReloading] = useState(false);

  const loadFeed = useCallback(async (signal?: AbortSignal) => {
    setReloading(true);
    const data = await fetchDashboardFeed(signal);
    if (!signal?.aborted) {
      if (data && data.genres.length > 0) setFeed(data);
      else setFeed(null);
      setReloading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadFeed(controller.signal);
    return () => controller.abort();
  }, [loadFeed]);

  if (!feed || feed.genres.length === 0) return null;

  const visibleItems: LiveFeedProduct[] =
    selectedGenre === 'all'
      ? feed.genres.flatMap((g) => g.items.slice(0, 2))
      : feed.genres.find((g) => g.genreKey === selectedGenre)?.items || [];

  return (
    <section
      id="live-genre-feed"
      aria-labelledby="live-feed-heading"
      className="mx-auto w-full max-w-page px-4 pt-6 pb-8 sm:px-6 lg:px-8"
    >
      <div className="rounded-[28px] border border-[#DCE2F0] glass-panel p-5 sm:p-6 shadow-soft">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BCE5D1] bg-[#E8F8F0] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#157A4B]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                Refreshes every {feed.refreshIntervalHours || 6}h
              </span>
              {feed.lastRefreshedAt && (
                <span className="text-[12px] font-medium text-muted tabular-nums">
                  Updated {formatRelativeTime(feed.lastRefreshedAt)}
                </span>
              )}
            </div>
            <h2
              id="live-feed-heading"
              className="mt-2 font-display text-[24px] sm:text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-[#0F172A]"
            >
              Live Across{' '}
              <span className="inline-block bg-[#FDF0B5] px-2.5 py-0.5 text-[#0F172A]">
                All Genres
              </span>
            </h2>
            <p className="mt-1 text-[13.5px] text-slate-600">
              Cached live Indian marketplace prices across {feed.genres.length} genres ({feed.totalItems} products). Tap Check Truth to audit any item.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadFeed()}
            disabled={reloading}
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#D7DAFE] bg-[#EEF0FF] px-3.5 text-[13px] font-semibold text-[#4A47D5] hover:bg-[#E1E4FE] transition-colors disabled:opacity-60"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', reloading && 'animate-spin')} aria-hidden="true" />
            <span>Reload feed</span>
          </button>
        </div>

        {/* Genre selector chips */}
        <div className="mt-5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            aria-pressed={selectedGenre === 'all'}
            onClick={() => setSelectedGenre('all')}
            className={cn(
              'shrink-0 rounded-xl border px-3.5 py-1.5 text-[13px] font-medium transition-colors',
              selectedGenre === 'all'
                ? 'border-[#525CEB] bg-[#525CEB] text-white'
                : 'border-[#DCE2F0] bg-white text-ink hover:border-[#525CEB] hover:text-[#4A47D5]'
            )}
          >
            All Genres ({feed.genres.length})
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
                  'shrink-0 rounded-xl border px-3.5 py-1.5 text-[13px] font-medium transition-colors',
                  active
                    ? 'border-[#525CEB] bg-[#525CEB] text-white'
                    : 'border-[#DCE2F0] bg-white text-ink hover:border-[#525CEB] hover:text-[#4A47D5]'
                )}
              >
                {genre.genreLabel}
              </button>
            );
          })}
        </div>

        {/* Lightweight real-time product cards */}
        <div className="mt-5 grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleItems.map((item) => {
            const priceLabel =
              item.extractedPrice !== null && item.extractedPrice > 0
                ? formatCurrency(item.extractedPrice, item.currency || 'INR')
                : item.priceRaw || 'Price unavailable';
            const hasLink = /^https?:\/\//i.test(item.link);

            return (
              <article
                key={item.id}
                className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm transition-shadow hover:shadow-md"
              >
                <FeedImage src={item.image} alt={item.title} />

                <div className="mt-3 flex flex-1 flex-col min-w-0">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="rounded-md bg-[#EEF0FF] px-2 py-0.5 font-semibold text-[#4A47D5] truncate">
                      {item.genreLabel}
                    </span>
                    <span className="font-medium text-slate-500 truncate">{item.store}</span>
                  </div>

                  <h3 className="mt-2 text-[13.5px] font-semibold text-ink leading-snug line-clamp-2">
                    {item.title}
                  </h3>

                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="font-display text-[17px] font-bold text-[#0F172A] tabular-nums">
                      {priceLabel}
                    </span>
                    {item.rating !== null && (
                      <span className="inline-flex items-center gap-1 text-[12px] font-medium text-muted tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                        <span>{item.rating.toFixed(1)}</span>
                        {item.reviews !== null && (
                          <span className="text-slate-400">({item.reviews.toLocaleString('en-IN')})</span>
                        )}
                      </span>
                    )}
                  </div>

                  {item.delivery && (
                    <p className="mt-1 text-[11.5px] text-slate-500 line-clamp-1">{item.delivery}</p>
                  )}

                  <div className="mt-3 flex items-center gap-2 pt-2.5 border-t border-slate-100 mt-auto">
                    <button
                      type="button"
                      onClick={() => onCheckProduct(item.title, mapGenreToCategory(item.genreKey))}
                      className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#525CEB] px-3 text-[12.5px] font-semibold text-white hover:bg-[#4340C8] transition-colors"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Check Truth</span>
                    </button>
                    {hasLink && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${item.title} on ${item.store}`}
                        className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-ink hover:border-[#525CEB] hover:text-[#4A47D5] transition-colors shrink-0"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
