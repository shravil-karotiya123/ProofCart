import { CheckCircle2, AlertTriangle, HelpCircle, MinusCircle } from 'lucide-react';
import { Button } from '@/components/ui/Primitives';

interface CapabilityGridProps {
  onOpenSample: (sampleId: string) => void;
  onOpenCompareSample: (sampleIds: string[]) => void;
}

/**
 * 4-column feature showcase echoing Buyhatke Image 3's card anatomy:
 * visual miniature UI preview on top, bold title, concise 2-line description,
 * and dual bottom CTA row (secondary + primary) — styled flat monochrome per DESIGN.md.
 */
export function CapabilityGrid({
  onOpenSample,
  onOpenCompareSample,
}: CapabilityGridProps) {
  return (
    <section
      aria-labelledby="capabilities-heading"
      className="mx-auto w-full max-w-[1320px] px-4 py-12 sm:px-6 lg:px-10 border-t border-border"
    >
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="capabilities-heading"
            className="font-display text-[28px] sm:text-[36px] font-bold leading-[1.15] tracking-[-0.02em] text-primary"
          >
            What every report checks
          </h2>
          <p className="mt-2 max-w-[60ch] text-[16px] text-muted">
            Built directly on the 8-stage verification pipeline: gather sources, normalize specs, catch mismatches, and label uncertainty honestly.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Consolidated fact sheet */}
        <article className="flex flex-col border border-border bg-panel">
          <div className="flex h-[184px] flex-col justify-center border-b border-border bg-surface p-4">
            <div className="border border-border bg-panel p-3 text-[12px]">
              <div className="flex items-center justify-between border-b border-border pb-1.5 font-medium text-primary">
                <span>Battery playback</span>
                <span className="tabular-nums">42 hr [S1]</span>
              </div>
              <div className="flex items-center justify-between border-b border-border py-1.5 text-primary">
                <span>Warranty</span>
                <span className="tabular-nums">12 mo [S2]</span>
              </div>
              <div className="flex items-center justify-between border-b border-border py-1.5 text-primary">
                <span>Ingress rating</span>
                <span>IPX4 [S4]</span>
              </div>
              <div className="flex items-center justify-between pt-1.5">
                <span className="text-muted">BIS R-number</span>
                <span className="border border-warning-border bg-warning-bg px-1.5 py-0.5 text-[11px] font-medium text-warning">
                  Not found
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-1 flex-col p-5">
            <h3 className="font-display text-[18px] font-bold text-primary leading-snug">
              Fact sheet
            </h3>
            <p className="mt-2 flex-1 text-[14px] leading-[1.5] text-muted">
              Normalizes units across marketplaces, manufacturer pages, and open databases. Missing items stay labeled Not found.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Button variant="secondary" size="compact" onClick={() => onOpenSample('noise-buds-vs104-max')}>
                View clean
              </Button>
              <Button size="compact" onClick={() => onOpenSample('boat-airdopes-141')}>
                Try it
              </Button>
            </div>
          </div>
        </article>

        {/* Card 2: Red flags & conflicts */}
        <article className="flex flex-col border border-border bg-panel">
          <div className="flex h-[184px] flex-col justify-center border-b border-border bg-surface p-4">
            <div className="border border-border bg-panel p-3 text-[12px]">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-bold text-primary">Playback conflict</span>
                <span className="bg-contradicted px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
                  High
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="border border-border bg-surface-subtle p-2">
                  <div className="text-[10px] text-muted">Amazon [S1]</div>
                  <div className="mt-0.5 font-bold text-primary tabular-nums">42 hr</div>
                </div>
                <div className="border border-contradicted-border bg-contradicted-bg p-2">
                  <div className="text-[10px] text-contradicted">Flipkart [S3]</div>
                  <div className="mt-0.5 font-bold text-contradicted tabular-nums">30 hr</div>
                </div>
              </div>
              <div className="mt-2 text-[11px] text-muted tabular-nums">
                Variance: 29% across listings
              </div>
            </div>
          </div>
          <div className="flex flex-1 flex-col p-5">
            <h3 className="font-display text-[18px] font-bold text-primary leading-snug">
              Conflicts & red flags
            </h3>
            <p className="mt-2 flex-1 text-[14px] leading-[1.5] text-muted">
              Places disagreeing specs and wording side by side with dates, highlighting safety gaps and stale listings first.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Button variant="secondary" size="compact" onClick={() => onOpenSample('dermaglow-spf50')}>
                Skincare
              </Button>
              <Button size="compact" onClick={() => onOpenSample('boat-airdopes-141')}>
                Try it
              </Button>
            </div>
          </div>
        </article>

        {/* Card 3: Claim verification */}
        <article className="flex flex-col border border-border bg-panel">
          <div className="flex h-[184px] flex-col justify-center border-b border-border bg-surface p-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between border border-border bg-panel px-2.5 py-1.5 text-[12px]">
                <span className="text-primary truncate mr-2">IPX4 splash rated</span>
                <span className="inline-flex items-center gap-1 border border-supported-border bg-supported-bg px-1.5 py-0.5 text-[11px] font-medium text-supported shrink-0">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Supported
                </span>
              </div>
              <div className="flex items-center justify-between border border-border bg-panel px-2.5 py-1.5 text-[12px]">
                <span className="text-primary truncate mr-2">80 ms latency</span>
                <span className="inline-flex items-center gap-1 border border-warning-border bg-warning-bg px-1.5 py-0.5 text-[11px] font-medium text-warning shrink-0">
                  <HelpCircle className="h-3 w-3" aria-hidden="true" />
                  Unsupported
                </span>
              </div>
              <div className="flex items-center justify-between border border-border bg-panel px-2.5 py-1.5 text-[12px]">
                <span className="text-primary truncate mr-2">Paraben-free</span>
                <span className="inline-flex items-center gap-1 border border-contradicted-border bg-contradicted-bg px-1.5 py-0.5 text-[11px] font-medium text-contradicted shrink-0">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Contradicted
                </span>
              </div>
              <div className="flex items-center justify-between border border-border bg-panel px-2.5 py-1.5 text-[12px]">
                <span className="text-primary truncate mr-2">100% natural</span>
                <span className="inline-flex items-center gap-1 border border-border bg-neutral-badge-bg px-1.5 py-0.5 text-[11px] font-medium text-primary shrink-0">
                  <MinusCircle className="h-3 w-3" aria-hidden="true" />
                  Vague
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-1 flex-col p-5">
            <h3 className="font-display text-[18px] font-bold text-primary leading-snug">
              Claim review
            </h3>
            <p className="mt-2 flex-1 text-[14px] leading-[1.5] text-muted">
              Audits marketing lines verbatim against specs and ingredient lists with expandable source quotes and plain notes.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Button variant="secondary" size="compact" onClick={() => onOpenSample('nutricrunch-granola')}>
                Food demo
              </Button>
              <Button size="compact" onClick={() => onOpenSample('dermaglow-spf50')}>
                Try it
              </Button>
            </div>
          </div>
        </article>

        {/* Card 4: Fair comparison */}
        <article className="flex flex-col border border-border bg-panel">
          <div className="flex h-[184px] flex-col justify-center border-b border-border bg-surface p-4">
            <div className="border border-border bg-panel text-[12px]">
              <div className="grid grid-cols-3 border-b border-border bg-surface-subtle px-2.5 py-1.5 font-bold text-primary">
                <span>Check</span>
                <span className="text-right">boAt</span>
                <span className="text-right">Noise</span>
              </div>
              <div className="grid grid-cols-3 border-b border-border px-2.5 py-1.5 text-primary tabular-nums">
                <span className="text-muted">Checklist</span>
                <span className="text-right">7/8</span>
                <span className="text-right font-bold">8/8</span>
              </div>
              <div className="grid grid-cols-3 border-b border-border px-2.5 py-1.5 text-primary tabular-nums">
                <span className="text-muted">Conflicts</span>
                <span className="text-right text-contradicted font-medium">2</span>
                <span className="text-right text-supported font-medium">0</span>
              </div>
              <div className="grid grid-cols-3 px-2.5 py-1.5 text-primary tabular-nums">
                <span className="text-muted">Score</span>
                <span className="text-right">56</span>
                <span className="text-right font-bold">91</span>
              </div>
            </div>
          </div>
          <div className="flex flex-1 flex-col p-5">
            <h3 className="font-display text-[18px] font-bold text-primary leading-snug">
              Fair comparison
            </h3>
            <p className="mt-2 flex-1 text-[14px] leading-[1.5] text-muted">
              Aligns 2 or 3 products on verified evidence, gaps, and safety flags — never declaring a winner from price alone.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                size="compact"
                onClick={() => onOpenCompareSample(['dermaglow-spf50', 'pureshield-mineral-spf50'])}
              >
                Skincare
              </Button>
              <Button
                size="compact"
                onClick={() => onOpenCompareSample(['boat-airdopes-141', 'noise-buds-vs104-max'])}
              >
                Compare
              </Button>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
