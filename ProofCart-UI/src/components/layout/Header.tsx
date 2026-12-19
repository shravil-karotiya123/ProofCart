import { useRef, useState } from 'react';
import {
  Barcode,
  Camera,
  Globe,
  Heart,
  Menu,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { BrandMark, EDITORIAL_EASE } from '@/components/ui/Primitives';
import { isValidBarcode, isValidHttpUrl, isValidWebhookUrl } from '@/lib/format';
import { LANGUAGE_LABELS, UI_COPY } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import type { PreparedProductImage } from '@/lib/image';
import type { ProofCartSettings, SupportedLanguage } from '@/types/report';

export type ActiveRoute = 'home' | 'progress' | 'report' | 'compare' | 'history';

interface HeaderProps {
  activeRoute: ActiveRoute;
  onNavigate: (route: 'home' | 'compare' | 'history') => void;
  language: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
  settings: ProofCartSettings;
  onOpenSettings: () => void;
  historyCount: number;
  quickQuery: string;
  onQuickQueryChange: (val: string) => void;
  onQuickSearchSubmit: (val: string) => void;
  onBarcodeClick: () => void;
  selectedImage: PreparedProductImage | null;
  imageError: string | null;
  onImageSelect: (file: File) => void;
  onImageClear: () => void;
  onImageSubmit: () => void;
  compareQueueCount: number;
}

/**
 * Header faithfully structured after the Buyhatke reference screenshots:
 * 1. Deep indigo-violet top announcement strip (#4844C7) with currency/language pickers
 * 2. Crisp frosted white navbar (logo, single-row links, Pipeline status, avatar badge)
 * 3. Wide rounded search bar directly beneath with "supports" store badges, barcode quick-btn, and lavender Compare button
 */
export function Header({
  activeRoute,
  onNavigate,
  language,
  onLanguageChange,
  settings,
  onOpenSettings,
  historyCount,
  quickQuery,
  onQuickQueryChange,
  onQuickSearchSubmit,
  onBarcodeClick,
  selectedImage,
  imageError,
  onImageSelect,
  onImageClear,
  onImageSubmit,
  compareQueueCount,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const copy = UI_COPY[language];
  const isLive = !settings.preferSampleMode && isValidWebhookUrl(settings.webhookUrl);
  const trimmedQuery = quickQuery.trim();
  const detectedModeLabel = selectedImage
    ? 'Image'
    : trimmedQuery.length === 0
      ? null
      : isValidHttpUrl(trimmedQuery)
        ? 'URL'
        : isValidBarcode(trimmedQuery)
          ? 'Barcode'
          : 'Text';

  const handleNav = (route: 'home' | 'compare' | 'history') => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <div className="sticky top-0 z-40 no-print">
      {/* Row 1: Exact Buyhatke deep indigo announcement bar (#4844C7) */}
      <div className="bg-[#4844C7] text-white text-[12px] sm:text-[13px]">
        <div className="mx-auto flex max-w-page items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#FDF0B5]" aria-hidden="true" />
            <p className="truncate">
              Verify any product before buying — paste a name, link, barcode, or photo.{' '}
              <span className="hidden md:inline font-semibold text-white">
                Works across Amazon, Flipkart &amp; Nykaa
              </span>
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11.5px] font-medium">
              INR ₹
            </span>
            <div className="inline-flex items-center gap-1">
              <Globe className="h-3.5 w-3.5 text-white/80" aria-hidden="true" />
              <label htmlFor="topbar-lang" className="sr-only">
                Report language
              </label>
              <select
                id="topbar-lang"
                value={language}
                onChange={(e) => onLanguageChange(e.target.value as SupportedLanguage)}
                className="bg-transparent text-[12px] font-medium text-white cursor-pointer focus-visible:outline-none"
              >
                {(['en', 'hi', 'gu'] as SupportedLanguage[]).map((code) => (
                  <option key={code} value={code} className="text-ink">
                    {LANGUAGE_LABELS[code].native}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2 + 3: Crisp translucent white Buyhatke header */}
      <header className="border-b border-border/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-page px-4 sm:px-6 lg:px-8">
          {/* Primary nav row */}
          <div className="flex h-[58px] items-center justify-between gap-4">
            <div className="flex items-center gap-6 lg:gap-8 min-w-0">
              <button
                type="button"
                onClick={() => handleNav('home')}
                className="shrink-0 py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
                aria-label="ProofCart home"
              >
                <BrandMark />
              </button>

              <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
                <NavItem
                  active={activeRoute === 'home' || activeRoute === 'report' || activeRoute === 'progress'}
                  onClick={() => handleNav('home')}
                >
                  {copy.navNewCheck}
                </NavItem>
                <NavItem active={activeRoute === 'compare'} onClick={() => handleNav('compare')}>
                  {copy.navCompare}
                </NavItem>
                <NavItem active={activeRoute === 'history'} onClick={() => handleNav('history')}>
                  {copy.navHistory}
                  {historyCount > 0 && (
                    <span className="ml-1 text-[12px] text-ink-subtle tabular-nums">
                      ({historyCount})
                    </span>
                  )}
                </NavItem>
                <button
                  type="button"
                  onClick={() => {
                    if (activeRoute !== 'home') {
                      handleNav('home');
                      window.setTimeout(() => {
                        document.getElementById('showcase-section')?.scrollIntoView({ behavior: 'smooth' });
                      }, 120);
                    } else {
                      document.getElementById('showcase-section')?.scrollIntoView({ behavior: 'smooth' });
                    }
                  }}
                  className="inline-flex items-center rounded-lg px-3 py-1.5 text-[14.5px] font-medium text-ink-muted hover:bg-primary-soft/50 hover:text-ink transition-colors"
                >
                  Audited Products
                </button>
              </nav>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenSettings}
                className="hidden sm:inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1.5 text-[13px] font-medium text-ink hover:border-primary/50 hover:bg-primary-soft/30 transition-colors"
                aria-label="Open pipeline connection settings"
              >
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    isLive ? 'bg-emerald-500' : 'bg-amber-500'
                  )}
                />
                <span>{isLive ? 'Live n8n' : 'Sample mode'}</span>
                <SlidersHorizontal className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Account and webhook settings"
                className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#334155] text-[13px] font-bold text-white hover:bg-[#1E293B] transition-colors"
              >
                P
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border text-ink"
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Wide rounded Buyhatke search row */}
          <div className="pb-3 pt-1 flex items-center gap-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (selectedImage) onImageSubmit();
                else if (quickQuery.trim()) onQuickSearchSubmit(quickQuery.trim());
              }}
              className="flex flex-1 min-w-0 items-center rounded-xl border border-[#CBD5E1] bg-white px-3 min-h-[46px] shadow-[0_1px_2px_rgba(15,23,42,0.04)] focus-within:border-[#525CEB] focus-within:ring-2 focus-within:ring-[#525CEB]/15 transition-all"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                aria-label="Upload product photo"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) onImageSelect(file);
                }}
              />

              {selectedImage ? (
                <div className="relative mr-2.5 flex items-center shrink-0">
                  <img
                    src={selectedImage.previewUrl}
                    alt={selectedImage.fileName}
                    className="h-8 w-8 rounded-md border border-[#D7DAFE] object-cover bg-white"
                  />
                  <button
                    type="button"
                    onClick={onImageClear}
                    title="Remove selected image"
                    aria-label="Remove selected product image"
                    className="absolute -right-1.5 -top-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-800 text-white hover:bg-red-600 transition-colors"
                  >
                    <X className="h-2.5 w-2.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <Search className="h-4.5 w-4.5 shrink-0 text-slate-400 mr-2.5" aria-hidden="true" />
              )}

              <label htmlFor="global-search-input" className="sr-only">
                {selectedImage
                  ? 'Optional brand or model hint for the uploaded product image'
                  : 'Search for any product or paste a product link or barcode'}
              </label>
              <input
                id="global-search-input"
                type="text"
                value={quickQuery}
                onChange={(e) => onQuickQueryChange(e.target.value)}
                onPaste={(e) => {
                  const items = e.clipboardData?.items;
                  if (!items) return;
                  for (const item of Array.from(items)) {
                    if (item.type.startsWith('image/')) {
                      const file = item.getAsFile();
                      if (file) {
                        e.preventDefault();
                        onImageSelect(file);
                        return;
                      }
                    }
                  }
                }}
                placeholder={
                  selectedImage
                    ? 'Optional hint (brand/model) or press Scan'
                    : 'Search any product or food (e.g. Maggi, boAt Airdopes 141), link, or barcode'
                }
                className="flex-1 min-w-0 bg-transparent text-[16px] sm:text-[14.5px] text-ink placeholder:text-slate-400 focus-visible:outline-none"
              />

              {detectedModeLabel && (
                <span
                  title={`Will route through n8n "${detectedModeLabel}" branch`}
                  className="hidden sm:inline-flex items-center rounded-md border border-[#D7DAFE] bg-[#EEF0FF] px-2 py-0.5 text-[11px] font-semibold text-[#4A47D5] mr-2 shrink-0"
                >
                  {detectedModeLabel}
                </span>
              )}

              {/* Compact "supports" badge cluster echoing Buyhatke screenshot */}
              <div className="hidden lg:flex items-center gap-1.5 px-3 border-r border-slate-200 mr-2 shrink-0">
                <span className="text-[11px] text-slate-400">supports</span>
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#FEF3C7] text-[10px] font-extrabold text-[#1E293B]">
                  a
                </span>
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#FDE047] text-[10px] font-extrabold text-[#1D4ED8]">
                  f
                </span>
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#FCE7F3] text-[10px] font-extrabold text-[#BE185D]">
                  n
                </span>
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#DCFCE7] text-[10px] font-extrabold text-[#15803D]">
                  ✓
                </span>
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Upload or scan a product photo"
                aria-label="Upload product image to scan"
                className={cn(
                  'inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors mr-0.5 shrink-0',
                  selectedImage
                    ? 'bg-[#EEF0FF] text-[#4A47D5]'
                    : 'text-[#525CEB] hover:bg-primary-soft'
                )}
              >
                <Camera className="h-4.5 w-4.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onBarcodeClick}
                title="Scan or enter barcode"
                aria-label="Enter barcode number"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#525CEB] hover:bg-primary-soft transition-colors mr-1 shrink-0"
              >
                <Barcode className="h-4.5 w-4.5" aria-hidden="true" />
              </button>

              <button
                type="submit"
                className="min-h-[38px] rounded-lg bg-[#525CEB] px-3.5 py-1.5 text-[13px] font-semibold text-white hover:bg-[#4340C8] transition-colors shrink-0"
              >
                {selectedImage ? 'Scan' : 'Check'}
              </button>
            </form>

            {/* Buyhatke lavender "Onelist" style button -> ProofCart Compare List */}
            <button
              type="button"
              onClick={() => handleNav('compare')}
              className="hidden sm:inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#D7DAFE] bg-[#EEF0FF] px-4 text-[14px] font-semibold text-[#4A47D5] hover:bg-[#E1E4FE] transition-colors shrink-0"
            >
              <Heart className="h-4 w-4 fill-[#525CEB] text-[#525CEB]" aria-hidden="true" />
              <span>Compare</span>
              {compareQueueCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#525CEB] px-1 text-[11px] font-bold text-white tabular-nums">
                  {compareQueueCount}
                </span>
              )}
            </button>
          </div>
          {imageError && (
            <p role="alert" className="-mt-1 pb-2 text-[12px] font-medium text-contradicted">
              {imageError}
            </p>
          )}
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
              className="md:hidden overflow-hidden border-t border-border bg-white"
            >
              <div className="flex flex-col px-4 py-3 gap-1">
                <button
                  type="button"
                  onClick={() => handleNav('home')}
                  className="flex min-h-[42px] items-center rounded-lg px-3 text-left text-[15px] font-medium text-ink hover:bg-primary-soft/50"
                >
                  {copy.navNewCheck}
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('compare')}
                  className="flex min-h-[42px] items-center justify-between rounded-lg px-3 text-left text-[15px] font-medium text-ink hover:bg-primary-soft/50"
                >
                  <span>{copy.navCompare}</span>
                  {compareQueueCount > 0 && (
                    <span className="rounded-full bg-[#525CEB] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                      {compareQueueCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('history')}
                  className="flex min-h-[42px] items-center justify-between rounded-lg px-3 text-left text-[15px] font-medium text-ink hover:bg-primary-soft/50"
                >
                  <span>{copy.navHistory}</span>
                  <span className="text-[12px] text-ink-subtle tabular-nums">{historyCount}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenSettings();
                  }}
                  className="mt-2 flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-border bg-surface-subtle text-[14px] font-semibold text-ink"
                >
                  <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>{isLive ? 'Live n8n connected' : 'Sample mode settings'}</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </div>
  );
}

function NavItem({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative inline-flex items-center rounded-lg px-3 py-1.5 text-[14.5px] font-medium transition-colors',
        active
          ? 'bg-primary-soft text-[#4A47D5] font-semibold'
          : 'text-ink-muted hover:bg-primary-soft/50 hover:text-ink'
      )}
    >
      {children}
    </button>
  );
}
