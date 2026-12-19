import { useState } from 'react';
import { Button } from '@/components/ui/Primitives';
import { cn } from '@/lib/cn';

const COMPONENTS = [
  {
    key: 'completeness',
    label: 'Checklist completeness',
    weight: '35%',
    detail:
      'Measures how many category-required fields are disclosed online (BIS/warranty for electronics, INCI/expiry/CDSCO for cosmetics, FSSAI/allergens/nutrition for food).',
  },
  {
    key: 'claims',
    label: 'Claim support',
    weight: '30%',
    detail:
      'Weighted average across audited marketing claims: Supported = 1.0, Vague = 0.4, Unsupported (could not verify) = 0.2, Contradicted = 0.0.',
  },
  {
    key: 'agreement',
    label: 'Source agreement',
    weight: '20%',
    detail:
      'Deducts 20 points per numeric conflict (>5% variance) and 15 points per semantic mismatch across distinct sources. Neutral 50 when fewer than 2 sources exist.',
  },
  {
    key: 'freshness',
    label: 'Data freshness',
    weight: '15%',
    detail:
      '100 within 90 days, 80 within 180 days, 50 within 1 year, and 20 when listings are older than 1 year (or 50 if date could not be verified).',
  },
  {
    key: 'safety',
    label: 'Safety penalty',
    weight: '−30 max',
    detail:
      'Deducts 15 points per critical safety watchlist hit and 10 points per missing required certification disclosure, capped at 30 points total.',
  },
] as const;

export function FormulaBand({ onCheckNow }: { onCheckNow: () => void }) {
  const [selectedKey, setSelectedKey] = useState<string>('completeness');
  const active = COMPONENTS.find((c) => c.key === selectedKey) || COMPONENTS[0];

  return (
    <section
      aria-labelledby="formula-heading"
      className="mx-auto w-full max-w-page px-4 pt-2 pb-12 sm:px-6 lg:px-8"
    >
      <div className="rounded-[28px] bg-[#0F172A]/95 border border-slate-800 text-white p-6 sm:p-10 lg:p-12 shadow-soft backdrop-blur-md">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <h2
              id="formula-heading"
              className="font-display text-[28px] sm:text-[34px] font-bold leading-[1.15] tracking-[-0.02em] text-white"
            >
              Transparent scoring,{' '}
              <span className="text-[#A5B4FC]">never a black box</span>
            </h2>
            <p className="mt-4 max-w-[46ch] text-[15.5px] leading-[1.6] text-slate-300">
              Every Trust Score shows its exact numerator, denominator, checklist version, and missing-field count right beside the report. It measures evidence coverage — not safety certification.
            </p>
            <div className="mt-6">
              <Button onClick={onCheckNow}>Check a product now</Button>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {COMPONENTS.map((comp) => {
                const isSelected = comp.key === selectedKey;
                return (
                  <button
                    key={comp.key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedKey(comp.key)}
                    className={cn(
                      'flex flex-col items-start justify-between rounded-2xl border p-3.5 text-left transition-all min-h-[88px]',
                      isSelected
                        ? 'bg-[#525CEB] border-[#7882F5] text-white shadow-sm'
                        : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                    )}
                  >
                    <span className="font-display text-[20px] font-bold tabular-nums leading-none">
                      {comp.weight}
                    </span>
                    <span className={cn('mt-2 text-[12px] leading-snug', isSelected ? 'text-indigo-50' : 'text-slate-300')}>
                      {comp.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-[17px] font-bold text-white">
                  {active.label} ({active.weight})
                </h3>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200 tabular-nums">
                  Formula v1.0
                </span>
              </div>
              <p className="mt-2 max-w-[65ch] text-[14px] leading-[1.6] text-slate-200">
                {active.detail}
              </p>
              <div className="mt-4 pt-3 border-t border-white/10 text-[12px] text-indigo-200 overflow-x-auto whitespace-nowrap tabular-nums">
                clamp(0, 100, round(0.35 × completeness + 0.30 × claim_support + 0.20 × source_agreement + 0.15 × freshness − safety_penalty))
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
