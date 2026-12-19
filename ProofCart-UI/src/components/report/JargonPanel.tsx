import { Disclosure } from '@/components/ui/Primitives';
import type { JargonExplanation } from '@/types/report';

export function JargonPanel({
  title,
  items,
}: {
  title: string;
  items: JargonExplanation[];
}) {
  if (!items || items.length === 0) return null;

  return (
    <section
      id="section-jargon"
      aria-labelledby="jargon-heading"
      className="rounded-2xl border border-slate-200/90 glass-panel p-5 sm:p-6 shadow-soft"
    >
      <div className="pb-3 border-b border-border">
        <h2
          id="jargon-heading"
          className="font-display text-[22px] sm:text-[26px] font-bold tracking-[-0.015em] text-ink"
        >
          {title}
        </h2>
        <p className="mt-1 text-[14px] text-muted">
          Technical labels explained in plain language without altering the original source wording.
        </p>
      </div>

      <div className="mt-1">
        {items.map((item, idx) => (
          <Disclosure
            key={item.term}
            summary={<span className="font-display font-bold">{item.term}</span>}
            defaultOpen={idx === 0}
            className={idx === 0 ? 'border-t-0' : ''}
          >
            <p className="max-w-[70ch] text-[15px] leading-[1.55] text-ink">
              {item.simple_explanation}
            </p>
            <p className="mt-2 max-w-[70ch] text-[13px] leading-[1.5] text-muted">
              <strong className="font-medium text-ink">Why it matters:</strong>{' '}
              {item.why_it_matters}
            </p>
          </Disclosure>
        ))}
      </div>
    </section>
  );
}
