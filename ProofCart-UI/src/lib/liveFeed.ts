import type { RequestedCategory } from '@/types/report';

export const LIVE_DASHBOARD_FEED_URL =
  'https://shravil.app.n8n.cloud/webhook/dashboard-feed';

export interface LiveFeedProduct {
  id: string;
  title: string;
  store: string;
  priceRaw: string;
  extractedPrice: number | null;
  currency: string;
  rating: number | null;
  reviews: number | null;
  delivery: string;
  image: string;
  link: string;
  genreKey: string;
  genreLabel: string;
  refreshedAt: string | null;
}

export interface LiveFeedGenre {
  genreKey: string;
  genreLabel: string;
  sourceLabel: string;
  itemCount: number;
  refreshedAt: string | null;
  items: LiveFeedProduct[];
}

export interface LiveFeedResponse {
  status: string;
  refreshIntervalHours: number;
  lastRefreshedAt: string | null;
  totalItems: number;
  genres: LiveFeedGenre[];
}

export function mapGenreToCategory(genreKey: string): RequestedCategory {
  if (genreKey === 'skincare') return 'cosmetics';
  if (genreKey === 'packaged_food') return 'packaged_food';
  if (genreKey === 'audio' || genreKey === 'phones_tv' || genreKey === 'watches') {
    return 'electronics';
  }
  return 'auto';
}

export async function fetchDashboardFeed(
  signal?: AbortSignal
): Promise<LiveFeedResponse | null> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const res = await fetch(LIVE_DASHBOARD_FEED_URL, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data || !Array.isArray(data.genres)) return null;
    return data as LiveFeedResponse;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onAbort);
  }
}
