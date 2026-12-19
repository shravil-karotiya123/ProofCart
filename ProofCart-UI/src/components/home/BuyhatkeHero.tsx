import { useRef } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  HelpCircle,
  MinusCircle,
  ShieldCheck,
} from 'lucide-react';
import { isValidWebhookUrl } from '@/lib/format';
import { UI_COPY } from '@/lib/i18n';
import type { ProofCartFeature, ProofCartSettings, SupportedLanguage } from '@/types/report';

interface BuyhatkeHeroProps {
  language: SupportedLanguage;
  settings: ProofCartSettings;
  onOpenSample: (sampleId: string) => void;
  onOpenFeature: (feature: Exclude<ProofCartFeature, 'evidence_compare'>, sampleId: string) => void;
  onOpenFeaturePicker: (feature: ProofCartFeature, initialIds?: string[]) => void;
  onOpenCompareSample: (ids: string[]) => void;
  onOpenSettings: () => void;
  onFocusSearch: () => void;
}

/**
 * Exact Buyhatke reference hero & 4-card feature strip layered above the animated scroll canvas:
 * - Green rounded status pill ("Proof Engine Ready" / "Sample mode active")
 * - Subtle uppercase micro-label
 * - Oversized centered "Welcome to ProofCart" headline
 * - 4 rounded white cards with inner framed visual preview + lavender link + vibrant #525CEB button
 * - Floating circular right arrow button
 * - "Test it live on" rounded pills row
 * - Green trust-metrics hairline divider row
 */
export function BuyhatkeHero({
  language,
  settings,
  onOpenSample,
  onOpenFeature,
  onOpenFeaturePicker,
  onOpenCompareSample,
  onOpenSettings,
  onFocusSearch,
}: BuyhatkeHeroProps) {
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const copy = UI_COPY[language];
  const isLive = !settings.preferSampleMode && isValidWebhookUrl(settings.webhookUrl);

  const scrollCarousel = () => {
    carouselRef.current?.scrollBy({ left: 320, behavior: 'smooth' });
  };

  return (
    <section className="mx-auto w-full max-w-page px-4 pt-8 pb-8 sm:px-6 lg:px-8">
      {/* Centered Hero */}
      <div className="mx-auto max-w-[820px] flex flex-col items-center text-center">
        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-2 rounded-full border border-[#BCE5D1] bg-[#E8F8F0]/95 px-4 py-1.5 text-[13px] font-semibold text-[#157A4B] shadow-sm backdrop-blur-sm hover:bg-[#DCF4E7] transition-colors"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{isLive ? 'Live n8n Engine Connected' : 'Proof Engine Ready (Sample Library)'}</span>
        </button>

        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          Product Truth &amp; Evidence Checker
        </p>

        <h1 className="mt-2 font-display text-[36px] sm:text-[50px] lg:text-[58px] font-bold leading-[1.08] tracking-[-0.03em] text-[#0F172A]">
          Welcome to ProofCart
        </h1>

        <p className="mt-3 max-w-[54ch] text-[16px] sm:text-[18px] leading-[1.5] text-slate-600 bg-white/50 rounded-full px-4 py-1 backdrop-blur-[2px]">
          {copy.heroSubtitle} Scroll to watch products move behind the page.
        </p>
      </div>

      {/* 4-Card Buyhatke Reference Carousel Row */}
      <div className="relative mt-9">
        <div
          ref={carouselRef}
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 pb-2"
        >
          {/* Card 1: Red Flags & Conflicts */}
          <article className="flex flex-col rounded-[22px] border border-[#E6EAF5] bg-white/92 p-3.5 shadow-soft backdrop-blur-md">
            <div className="flex h-[196px] flex-col justify-center rounded-2xl border border-[#ECEFF7] bg-[#F8FAFE] p-4">
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm text-[12px]">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-ink">Playback Check</span>
                  <span className="rounded-full bg-[#FCE8E6] px-2 py-0.5 text-[10.5px] font-bold text-[#A52222]">
                    Conflict
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                    <span className="block text-[10px] text-slate-500">Amazon [S1]</span>
                    <span className="font-display text-[15px] font-bold text-ink tabular-nums">42 hrs</span>
                  </div>
                  <div className="rounded-lg border border-[#F2B8B5] bg-[#FCE8E6] p-2">
                    <span className="block text-[10px] text-[#A52222]">Flipkart [S3]</span>
                    <span className="font-display text-[15px] font-bold text-[#A52222] tabular-nums">30 hrs</span>
                  </div>
                </div>
                <p className="mt-2 text-[10.5px] text-slate-500 tabular-nums">29% variance flagged automatically</p>
              </div>
            </div>
            <div className="flex flex-1 flex-col px-2 pt-4 pb-1">
              <h2 className="font-display text-[18px] font-bold text-ink">Conflict Alerts</h2>
              <p className="mt-1.5 flex-1 text-[13.5px] leading-[1.45] text-slate-600">
                Flags disagreements in battery hours, material blends, and seller wording side by side.
              </p>
              <div className="mt-4 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenFeature('conflict_alerts', 'dermaglow-spf50')}
                  className="text-[13.5px] font-semibold text-[#5250E4] hover:underline px-2 py-2"
                >
                  Quick Demo
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFeaturePicker('conflict_alerts', ['boat-airdopes-141'])}
                  className="min-w-[116px] rounded-xl bg-[#525CEB] px-3.5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#4340C8] transition-colors shadow-sm"
                >
                  Choose Product
                </button>
              </div>
            </div>
          </article>

          {/* Card 2: Fair Evidence Compare */}
          <article className="flex flex-col rounded-[22px] border border-[#E6EAF5] bg-white/92 p-3.5 shadow-soft backdrop-blur-md">
            <div className="flex h-[196px] flex-col justify-center rounded-2xl border border-[#ECEFF7] bg-[#F8FAFE] p-4">
              <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm text-[11.5px]">
                <div className="grid grid-cols-3 border-b border-slate-100 pb-1.5 font-bold text-ink">
                  <span>Metric</span>
                  <span className="text-right">boAt</span>
                  <span className="text-right text-[#5250E4]">Noise</span>
                </div>
                <div className="grid grid-cols-3 py-1.5 border-b border-slate-100 tabular-nums">
                  <span className="text-slate-500">Checklist</span>
                  <span className="text-right">7/8</span>
                  <span className="text-right font-bold text-ink">8/8</span>
                </div>
                <div className="grid grid-cols-3 py-1.5 border-b border-slate-100 tabular-nums">
                  <span className="text-slate-500">Conflicts</span>
                  <span className="text-right text-[#A52222] font-semibold">2</span>
                  <span className="text-right text-[#157A4B] font-semibold">0</span>
                </div>
                <div className="grid grid-cols-3 pt-1.5 tabular-nums">
                  <span className="text-slate-500">Coverage</span>
                  <span className="text-right font-bold">56</span>
                  <span className="text-right font-bold text-[#157A4B]">91</span>
                </div>
              </div>
            </div>
            <div className="flex flex-1 flex-col px-2 pt-4 pb-1">
              <h2 className="font-display text-[18px] font-bold text-ink">Evidence Compare</h2>
              <p className="mt-1.5 flex-1 text-[13.5px] leading-[1.45] text-slate-600">
                Compare 2 or 3 products fairly in one view — never ranked by price or star ratings.
              </p>
              <div className="mt-4 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenCompareSample(['dermaglow-spf50', 'pureshield-mineral-spf50'])}
                  className="text-[13.5px] font-semibold text-[#5250E4] hover:underline px-2 py-2"
                >
                  Skincare
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFeaturePicker('evidence_compare')}
                  className="min-w-[116px] rounded-xl bg-[#525CEB] px-3.5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#4340C8] transition-colors shadow-sm"
                >
                  Choose &amp; Compare
                </button>
              </div>
            </div>
          </article>

          {/* Card 3: Claim Verification */}
          <article className="flex flex-col rounded-[22px] border border-[#E6EAF5] bg-white/92 p-3.5 shadow-soft backdrop-blur-md">
            <div className="flex h-[196px] flex-col justify-center gap-2 rounded-2xl border border-[#ECEFF7] bg-[#F8FAFE] p-4">
              <div className="flex items-center justify-between rounded-lg border border-[#BCE5D1] bg-[#E8F8F0] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#157A4B]">
                <span>IPX4 splash rated</span>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[#F5D07A] bg-[#FFF4D6] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#805000]">
                <span>80 ms latency</span>
                <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[#F2B8B5] bg-[#FCE8E6] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#A52222]">
                <span>Paraben-free claim</span>
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700">
                <span>100% natural</span>
                <MinusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </div>
            </div>
            <div className="flex flex-1 flex-col px-2 pt-4 pb-1">
              <h2 className="font-display text-[18px] font-bold text-ink">Claim Verifier</h2>
              <p className="mt-1.5 flex-1 text-[13.5px] leading-[1.45] text-slate-600">
                Classifies marketing promises as Supported, Unsupported, Contradicted, or Vague.
              </p>
              <div className="mt-4 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenFeature('claim_verifier', 'nutricrunch-granola')}
                  className="text-[13.5px] font-semibold text-[#5250E4] hover:underline px-2 py-2"
                >
                  Food Demo
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFeaturePicker('claim_verifier', ['dermaglow-spf50'])}
                  className="min-w-[116px] rounded-xl bg-[#525CEB] px-3.5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#4340C8] transition-colors shadow-sm"
                >
                  Choose Product
                </button>
              </div>
            </div>
          </article>

          {/* Card 4: Fact Sheet & Sources */}
          <article className="flex flex-col rounded-[22px] border border-[#E6EAF5] bg-white/92 p-3.5 shadow-soft backdrop-blur-md">
            <div className="flex h-[196px] flex-col justify-center rounded-2xl border border-[#ECEFF7] bg-[#F8FAFE] p-4">
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm text-[11.5px] space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">FSSAI License</span>
                  <span className="font-bold text-[#157A4B]">Verified [S1]</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Allergens</span>
                  <span className="font-semibold text-ink">Almonds, Soy</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Trans fat</span>
                  <span className="rounded bg-[#FFF4D6] px-1.5 py-0.5 text-[10px] font-bold text-[#805000]">
                    Not found
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2">
                  <span className="text-slate-500">Source age</span>
                  <span className="font-semibold text-ink tabular-nums">66 days</span>
                </div>
              </div>
            </div>
            <div className="flex flex-1 flex-col px-2 pt-4 pb-1">
              <h2 className="font-display text-[18px] font-bold text-ink">Source Fact Sheet</h2>
              <p className="mt-1.5 flex-1 text-[13.5px] leading-[1.45] text-slate-600">
                Consolidates specs, ingredients, expiry, and certifications with clickable [S#] citations.
              </p>
              <div className="mt-4 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onFocusSearch}
                  className="text-[13.5px] font-semibold text-[#5250E4] hover:underline px-2 py-2"
                >
                  Paste Link
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFeaturePicker('source_fact_sheet', ['lg-qned-ai-tv'])}
                  className="min-w-[116px] rounded-xl bg-[#525CEB] px-3.5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#4340C8] transition-colors shadow-sm"
                >
                  Choose Product
                </button>
              </div>
            </div>
          </article>
        </div>

        {/* Floating circular arrow badge echoing Buyhatke Image 2 */}
        <button
          type="button"
          onClick={scrollCarousel}
          aria-label="Scroll to audited products"
          className="hidden xl:flex absolute -right-4 top-1/2 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-[#525CEB] shadow-md hover:bg-primary-soft transition-colors"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Buyhatke Image 3: "Test it live on" rounded pills row */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
        <span className="text-[13.5px] font-medium text-slate-600 mr-1">Test it live on</span>
        {[
          { label: 'boAt Airdopes 141', dot: '#1E293B', id: 'boat-airdopes-141' },
          { label: 'Noise Over-Ear', dot: '#525CEB', id: 'noise-over-ear-headphones' },
          { label: 'LG QNED AI TV', dot: '#E11D48', id: 'lg-qned-ai-tv' },
          { label: 'Derma Co Wash', dot: '#0D9488', id: 'dermaco-salicinamide-wash' },
          { label: 'Kenneth Cole Watch', dot: '#D97706', id: 'kenneth-cole-watch' },
        ].map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => onOpenSample(chip.id)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2 text-[13px] font-semibold text-ink shadow-sm backdrop-blur-sm hover:border-[#525CEB] hover:text-[#5250E4] transition-colors"
          >
            <span
              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
              style={{ backgroundColor: chip.dot }}
              aria-hidden="true"
            >
              {chip.label[0]}
            </span>
            <span>{chip.label}</span>
            <ExternalLink className="h-3 w-3 text-[#525CEB]" aria-hidden="true" />
          </button>
        ))}
      </div>

      {/* Buyhatke Image 3: Green trust stats row with flanking dashed lines */}
      <div className="mx-auto mt-8 max-w-[920px] flex items-center gap-4">
        <div className="hidden sm:block flex-1 border-t border-dashed border-[#A7DFC3]" />
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12.5px] font-bold text-[#157A4B] bg-white/75 rounded-full px-5 py-1.5 backdrop-blur-sm">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            144 Scroll Frames Synced
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            10 Audited Product Demos
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            5 Evidence Source Checks
          </span>
        </div>
        <div className="hidden sm:block flex-1 border-t border-dashed border-[#A7DFC3]" />
      </div>
    </section>
  );
}
