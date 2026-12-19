import { useCallback, useEffect, useRef } from 'react';
import { FRAME_COUNT } from '@/data/frameManifest';

export interface CanvasRendererOptions {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  imagesRef: React.MutableRefObject<Array<HTMLImageElement | null>>;
  backgroundFill?: string;
}

/**
 * DPR-aware HTML5 Canvas renderer optimized for 60 FPS scroll scrubbing.
 * Finds the nearest already-decoded frame when scrubbing quickly so no blank flicker occurs.
 * Preserves aspect ratio cleanly (cover on landscape, padded contain on portrait) without distortion.
 */
export function useCanvasRenderer({
  canvasRef,
  imagesRef,
  backgroundFill = '#F2F2F2',
}: CanvasRendererOptions) {
  const lastDrawnFrameRef = useRef<number>(-1);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });

  const findNearestLoaded = useCallback(
    (targetIdx: number): HTMLImageElement | null => {
      const frames = imagesRef.current;
      const clamped = Math.max(0, Math.min(FRAME_COUNT - 1, Math.round(targetIdx)));
      if (frames[clamped]) return frames[clamped];

      for (let offset = 1; offset < FRAME_COUNT; offset++) {
        const lower = clamped - offset;
        if (lower >= 0 && frames[lower]) return frames[lower];
        const upper = clamped + offset;
        if (upper < FRAME_COUNT && frames[upper]) return frames[upper];
      }
      return null;
    },
    [imagesRef]
  );

  const resize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (
      sizeRef.current.width === width &&
      sizeRef.current.height === height &&
      sizeRef.current.dpr === dpr
    ) {
      return;
    }

    sizeRef.current = { width, height, dpr };
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    lastDrawnFrameRef.current = -1;
  }, [canvasRef]);

  const drawFrame = useCallback(
    (frameIndex: number, force = false) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const clamped = Math.max(0, Math.min(FRAME_COUNT - 1, Math.round(frameIndex)));
      if (!force && lastDrawnFrameRef.current === clamped) return;

      const img = findNearestLoaded(clamped);
      if (!img || !img.naturalWidth || !img.naturalHeight) return;

      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      const { width, height, dpr } = sizeRef.current;
      if (width === 0 || height === 0) return;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Seamless studio light fill matching frame background corners
      ctx.fillStyle = backgroundFill;
      ctx.fillRect(0, 0, width, height);

      const imgAspect = img.naturalWidth / img.naturalHeight;
      const vpAspect = width / height;

      let drawW: number;
      let drawH: number;

      // Preserve original aspect ratio: smooth cover on wide/landscape screens,
      // centered contain on tall mobile screens so the product ribbon stays sharp and legible
      if (vpAspect >= 0.9) {
        if (vpAspect > imgAspect) {
          drawW = width;
          drawH = width / imgAspect;
        } else {
          drawH = height;
          drawW = height * imgAspect;
        }
      } else {
        drawW = width * 1.15;
        drawH = drawW / imgAspect;
      }

      const drawX = (width - drawW) * 0.5;
      const drawY = (height - drawH) * 0.5;

      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();

      lastDrawnFrameRef.current = clamped;
    },
    [backgroundFill, canvasRef, findNearestLoaded]
  );

  useEffect(() => {
    resize();
    const onResize = () => {
      resize();
      if (lastDrawnFrameRef.current >= 0) {
        drawFrame(lastDrawnFrameRef.current, true);
      } else {
        drawFrame(0, true);
      }
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [drawFrame, resize]);

  return { drawFrame, resize };
}
