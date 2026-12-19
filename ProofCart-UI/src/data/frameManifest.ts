import { resolveAssetUrl } from '@/lib/assets';

/**
 * Auto-verified manifest of production scroll frames copied from:
 * H:\ProofCart\background image for scrolling -> public/images/production/
 *
 * Total detected: 144 JPEG frames (ezgif-frame-001.jpg .. ezgif-frame-144.jpg)
 * Missing: 0 | Duplicates: 0 | Dimensions: 1920x1080 (16:9)
 */
export const FRAME_COUNT = 144;
export const FRAME_WIDTH = 1920;
export const FRAME_HEIGHT = 1080;

export function getFrameUrl(index: number): string {
  const clamped = Math.max(0, Math.min(FRAME_COUNT - 1, Math.floor(index)));
  const num = String(clamped + 1).padStart(3, '0');
  return resolveAssetUrl(`images/production/ezgif-frame-${num}.jpg`);
}

export const FRAME_URLS: readonly string[] = Array.from(
  { length: FRAME_COUNT },
  (_, idx) => getFrameUrl(idx)
);
