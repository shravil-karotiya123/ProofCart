import { BrandMark } from '@/components/ui/Primitives';
import { UI_COPY } from '@/lib/i18n';
import type { SupportedLanguage } from '@/types/report';

export function Footer({
  language = 'en',
}: {
  language?: SupportedLanguage;
  onOpenSettings?: () => void;
}) {
  const copy = UI_COPY[language];
  return (
    <footer className="border-t border-border/80 bg-white/90 backdrop-blur-md mt-8 no-print">
      <div className="mx-auto max-w-page px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2">
            <BrandMark />
            <p className="max-w-[62ch] text-[13px] leading-relaxed text-ink-muted">
              {copy.footerDisclaimer}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[13px] font-medium text-ink">
            <span className="text-ink-subtle">{copy.checklistVersion}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
