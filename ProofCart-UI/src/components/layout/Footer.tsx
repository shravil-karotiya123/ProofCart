import { BrandMark } from '@/components/ui/Primitives';

export function Footer({ onOpenSettings }: { onOpenSettings: () => void }) {
  return (
    <footer className="border-t border-border/80 bg-white/90 backdrop-blur-md mt-8 no-print">
      <div className="mx-auto max-w-page px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2">
            <BrandMark />
            <p className="max-w-[62ch] text-[13px] leading-relaxed text-ink-muted">
              Evidence coverage scores measure disclosed fields, cross-source agreement, and freshness. They do not certify product safety or replace reading the physical label.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[13px] font-medium text-ink">
            <button
              type="button"
              onClick={onOpenSettings}
              className="text-[#5250E4] underline underline-offset-4 hover:text-primary"
            >
              n8n webhook settings
            </button>
            <span className="text-slate-300">|</span>
            <span className="text-ink-subtle">Checklist v1.0</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
