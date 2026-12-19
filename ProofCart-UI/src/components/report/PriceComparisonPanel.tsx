import { useState } from 'react';
import { ExternalLink, ScanEye, ShoppingBag, Star } from 'lucide-react';
import { Disclosure } from '@/components/ui/Primitives';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { PriceComparisonOffer } from '@/types/report';

interface PriceComparisonPanelProps {
  offers: PriceComparisonOffer[];
  visionSummary?: string;
}

function OfferThumbnail({ src, alt }: { src: string; alt: string }) {
  const [hidden, setHidden] = useState(false);
  if (hidden || !/^https?:\/\//i.test(src)) return null;
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setHidden(true)}
      className="h-12 w-12 shrink-0 rounded-lg border border-border bg-white object-contain p-1"
    />
  );
}

/**
 * Displays cross-site shopping offers fetched from SerpAPI Google Shopping (lowest to highest),
 * plus an optional collapsible summary of what Gemini Vision read from an uploaded product photo.
 */
export function PriceComparisonPanel({ offers, visionSummary }: PriceComparisonPanelProps) {
  const hasOffers = Array.isArray(offers) && offers.length > 0;
  const hasVision = Boolean(visionSummary && visionSummary.trim());

  if (!hasOffers && !hasVision) return null;

  const sorted = [...(offers || [])].sort(
    (a, b) => (a.extracted_price ?? 1e12) - (b.extracted_price ?? 1e12)
  );
  const priced = sorted.filter((o) => typeof o.extracted_price === 'number' && o.extracted_price > 0);
  const lowestPrice = priced.length > 0 ? priced[0].extracted_price : null;
  const highestPrice = priced.length > 0 ? priced[priced.length - 1].extracted_price : null;
  const storeCount = new Set(sorted.map((o) => o.store.toLowerCase())).size;

  return (
    <section
      id="section-prices"
      aria-labelledby="price-compare-heading"
      className="rounded-2xl border border-slate-200/90 glass-panel p-5 sm:p-6 shadow-soft"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-border">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
          <h2
            id="price-compare-heading"
            className="font-display text-[20px] sm:text-[24px] font-bold tracking-[-0.015em] text-ink"
          >
            Price Comparison Across Sites
          </h2>
        </div>
        {hasOffers && (
          <span className="text-[13px] font-medium text-muted tabular-nums">
            {sorted.length} offer{sorted.length === 1 ? '' : 's'} across {storeCount}{' '}
            {storeCount === 1 ? 'store' : 'stores'}
          </span>
        )}
      </div>

      {hasVision && (
        <div className="mt-4 rounded-xl border border-[#D7DAFE] bg-[#F5F6FF] p-3.5">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#4A47D5]">
            <ScanEye className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Scanned from your uploaded product photo</span>
          </div>
          <Disclosure summary="What ProofCart read from your image" className="mt-2">
            <p className="mt-2 whitespace-pre-line text-[13.5px] leading-relaxed text-ink bg-white/90 border border-[#E2E5FE] rounded-lg p-3">
              {visionSummary!.trim()}
            </p>
          </Disclosure>
        </div>
      )}

      {hasOffers && (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[13px]">
            {lowestPrice !== null && highestPrice !== null ? (
              <p className="text-ink font-medium tabular-nums">
                Observed range:{' '}
                <span className="font-bold text-supported">
                  {formatCurrency(lowestPrice, sorted[0].currency || 'INR')}
                </span>
                {highestPrice > lowestPrice && (
                  <>
                    {' – '}
                    <span className="font-semibold">
                      {formatCurrency(highestPrice, sorted[0].currency || 'INR')}
                    </span>
                  </>
                )}
              </p>
            ) : (
              <p className="text-muted">Sorted by available price listings.</p>
            )}
            <p className="text-[12px] text-muted">
              Price context only — excluded from Trust Score
            </p>
          </div>

          <ul className="mt-4 flex flex-col divide-y divide-border rounded-xl border border-border bg-white overflow-hidden">
            {sorted.map((offer, idx) => {
              const isLowest =
                lowestPrice !== null &&
                offer.extracted_price !== null &&
                offer.extracted_price === lowestPrice &&
                idx === 0;
              const formattedPrice =
                offer.extracted_price !== null && offer.extracted_price > 0
                  ? formatCurrency(offer.extracted_price, offer.currency || 'INR')
                  : offer.price_raw || 'Price unavailable';
              const hasLink = /^https?:\/\//i.test(offer.link);

              return (
                <li
                  key={`${offer.store}-${offer.price_raw}-${idx}`}
                  className={cn(
                    'flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between',
                    isLowest && 'bg-[#F3FCF7]'
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <OfferThumbnail src={offer.thumbnail} alt={offer.title || offer.store} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13.5px] font-bold text-ink">{offer.store}</span>
                        {isLowest && (
                          <span className="rounded-full border border-supported-border bg-supported-bg px-2 py-0.5 text-[11px] font-bold text-supported">
                            Lowest observed
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[13px] text-ink-muted line-clamp-2 leading-snug">
                        {offer.title || 'Product listing'}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
                        {offer.rating !== null && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                            <span>{offer.rating.toFixed(1)}</span>
                            {offer.reviews !== null && (
                              <span>({offer.reviews.toLocaleString('en-IN')})</span>
                            )}
                          </span>
                        )}
                        {offer.delivery && <span>{offer.delivery}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-1 sm:pt-0 border-t border-border/60 sm:border-t-0">
                    <span
                      className={cn(
                        'font-display text-[17px] font-bold tabular-nums',
                        isLowest ? 'text-supported' : 'text-ink'
                      )}
                    >
                      {formattedPrice}
                    </span>
                    {hasLink ? (
                      <a
                        href={offer.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-[12.5px] font-semibold text-ink hover:border-primary hover:text-primary transition-colors whitespace-nowrap"
                      >
                        <span>View offer</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-[12px] text-muted whitespace-nowrap">No direct link</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
