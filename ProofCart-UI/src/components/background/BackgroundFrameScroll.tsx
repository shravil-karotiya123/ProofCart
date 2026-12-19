import { useEffect, useRef } from 'react';
import { FRAME_COUNT } from '@/data/frameManifest';
import { useImageSequence } from '@/hooks/useImageSequence';
import { useCanvasRenderer } from '@/hooks/useCanvasRenderer';

/**
 * Fixed full-viewport HTML5 Canvas background driven by native vertical scroll.
 * Stays static in viewport while every scroll pixel maps smoothly to frames 0..143.
 * All UI content sits above it in z-10 with crisp translucent frosted surfaces so
 * the moving product animation remains clearly visible underneath.
 */
export function BackgroundFrameScroll() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameHudRef = useRef<HTMLSpanElement | null>(null);
  const currentTargetFrameRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const { imagesRef, progress, loadedCount, totalCount } = useImageSequence((loadedIdx) => {
    // Immediately repaint if frame 0 or the currently desired scroll frame just decoded
    if (loadedIdx === 0 || Math.abs(loadedIdx - currentTargetFrameRef.current) <= 2) {
      drawFrame(currentTargetFrameRef.current, true);
    }
  });

  const { drawFrame } = useCanvasRenderer({
    canvasRef,
    imagesRef,
    backgroundFill: '#F2F2F2',
  });

  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const computeAndDraw = () => {
      rafRef.current = null;

      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const ratio = Math.max(0, Math.min(1, scrollY / maxScroll));
      const frameIdx = reducedMotion ? 0 : Math.round(ratio * (FRAME_COUNT - 1));

      currentTargetFrameRef.current = frameIdx;
      drawFrame(frameIdx);

      if (frameHudRef.current) {
        const padded = String(frameIdx + 1).padStart(3, '0');
        frameHudRef.current.textContent = `${padded} / ${FRAME_COUNT}`;
      }
    };

    const scheduleFrame = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(computeAndDraw);
    };

    // Draw initial frame synchronously
    computeAndDraw();

    window.addEventListener('scroll', scheduleFrame, { passive: true });
    window.addEventListener('resize', scheduleFrame, { passive: true });

    // Watch document height changes (e.g., switching tabs, opening accordions, switching routes)
    const resizeObserver = new ResizeObserver(() => scheduleFrame());
    resizeObserver.observe(document.body);

    return () => {
      window.removeEventListener('scroll', scheduleFrame);
      window.removeEventListener('resize', scheduleFrame);
      resizeObserver.disconnect();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [drawFrame]);

  return (
    <>
      <div
        className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden bg-[#F2F2F2]"
        aria-hidden="true"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
        {/* Delicate light frosted wash so swirling 3D products stay visible while foreground typography holds high contrast */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/50 via-white/[0.22] to-white/50" />
      </div>

      {/* Subtle corner sync / frame preload badge (passive, zero layout shift) */}
      <div
        className="fixed bottom-4 right-4 z-30 hidden sm:flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/85 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm backdrop-blur-md pointer-events-none no-print"
        aria-hidden="true"
      >
        <span
          className={
            loadedCount >= totalCount
              ? 'h-2 w-2 rounded-full bg-emerald-500'
              : 'h-2 w-2 rounded-full bg-[#525CEB] animate-pulse'
          }
        />
        <span className="tabular-nums">
          {loadedCount < totalCount ? `Loading frames ${progress}%` : 'Scroll sync'}
        </span>
        <span className="text-slate-300">|</span>
        <span ref={frameHudRef} className="tabular-nums text-slate-800">
          001 / {FRAME_COUNT}
        </span>
      </div>
    </>
  );
}
