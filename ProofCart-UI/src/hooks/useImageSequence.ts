import { useEffect, useRef, useState } from 'react';
import { FRAME_COUNT, FRAME_URLS } from '@/data/frameManifest';

export interface ImageSequenceState {
  imagesRef: React.MutableRefObject<Array<HTMLImageElement | null>>;
  loadedCount: number;
  totalCount: number;
  progress: number;
  isFirstFrameReady: boolean;
  isReady: boolean;
}

/**
 * Progressive, memory-safe image sequence preloader with zero duplicate fetches.
 * Loads frame 0 + coarse keyframes first (every 8th frame) so scrubbing works immediately,
 * then fills remaining frames in concurrency-limited batches to keep the main thread at 60 FPS.
 */
export function useImageSequence(onFrameReady?: (index: number) => void): ImageSequenceState {
  const imagesRef = useRef<Array<HTMLImageElement | null>>(
    Array.from({ length: FRAME_COUNT }, () => null)
  );
  const callbackRef = useRef(onFrameReady);
  callbackRef.current = onFrameReady;

  const [loadedCount, setLoadedCount] = useState(0);
  const [isFirstFrameReady, setIsFirstFrameReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadingStarted = new Set<number>();
    let loaded = 0;

    // Prioritize frame 0, then evenly spaced keyframes, then remaining frames sequentially
    const priorityOrder: number[] = [];
    const pushIdx = (i: number) => {
      if (i >= 0 && i < FRAME_COUNT && !loadingStarted.has(i)) {
        loadingStarted.add(i);
        priorityOrder.push(i);
      }
    };

    pushIdx(0);
    pushIdx(FRAME_COUNT - 1);
    for (let step = 12; step >= 3; step = Math.floor(step / 2)) {
      for (let i = 0; i < FRAME_COUNT; i += step) {
        pushIdx(i);
      }
    }
    for (let i = 0; i < FRAME_COUNT; i++) {
      pushIdx(i);
    }

    let cursor = 0;
    const CONCURRENCY = 6;
    let rafUpdateQueued = false;

    const flushProgress = () => {
      if (cancelled) return;
      rafUpdateQueued = false;
      setLoadedCount(loaded);
    };

    const scheduleProgressUpdate = () => {
      if (rafUpdateQueued) return;
      rafUpdateQueued = true;
      window.requestAnimationFrame(flushProgress);
    };

    const loadNext = () => {
      if (cancelled || cursor >= priorityOrder.length) return;
      const idx = priorityOrder[cursor++];
      const img = new Image();
      img.decoding = 'async';

      const handleDone = (ok: boolean) => {
        if (cancelled) return;
        if (ok) {
          imagesRef.current[idx] = img;
          loaded += 1;
          if (idx === 0) {
            setIsFirstFrameReady(true);
          }
          callbackRef.current?.(idx);
          scheduleProgressUpdate();
        }
        loadNext();
      };

      img.onload = () => handleDone(true);
      img.onerror = () => handleDone(false);
      img.src = FRAME_URLS[idx];
    };

    // Start frame 0 immediately, then spawn parallel workers
    for (let w = 0; w < CONCURRENCY; w++) {
      loadNext();
    }

    return () => {
      cancelled = true;
      // Clear references on unmount to prevent memory retention
      imagesRef.current.forEach((img, idx) => {
        if (img) {
          img.onload = null;
          img.onerror = null;
          imagesRef.current[idx] = null;
        }
      });
    };
  }, []);

  const progress = FRAME_COUNT > 0 ? Math.round((loadedCount / FRAME_COUNT) * 100) : 100;
  return {
    imagesRef,
    loadedCount,
    totalCount: FRAME_COUNT,
    progress,
    isFirstFrameReady,
    isReady: loadedCount >= Math.min(18, FRAME_COUNT),
  };
}
