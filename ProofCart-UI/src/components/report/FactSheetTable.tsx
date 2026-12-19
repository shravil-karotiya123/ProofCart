import { findSourceId, formatCurrency } from '@/lib/format';
import type { FactSheet, SourceRecord } from '@/types/report';

interface FactSheetTableProps {
  title: string;
  factSheet: FactSheet;
  catalog: SourceRecord[];
  onJumpToSource: (sourceId: string) => void;
  notFoundLabel: string;
}

export function FactSheetTable({
  title,
  factSheet,
  catalog,
  onJumpToSource,
  notFoundLabel,
}: FactSheetTableProps) {
  const rows: Array<{
    field: string;
    value: string;
    note?: string;
    sourceUrl?: string;
    isMissing?: boolean;
  }> = [
    {
      field: 'Brand',
      value: factSheet.brand || notFoundLabel,
      isMissing: !factSheet.brand,
    },
    {
      field: 'Model',
      value: factSheet.model || notFoundLabel,
      isMissing: !factSheet.model,
    },
    {
      field: 'Variant',
      value: factSheet.variant || notFoundLabel,
      isMissing: !factSheet.variant,
    },
    {
      field: 'Seller observed',
      value: factSheet.seller || notFoundLabel,
      isMissing: !factSheet.seller,
    },
    {
      field: 'Manufacturer details',
      value: factSheet.manufacturer_info.name
        ? [factSheet.manufacturer_info.name, factSheet.manufacturer_info.address_or_country]
            .filter(Boolean)
            .join(', ')
        : notFoundLabel,
      sourceUrl: factSheet.manufacturer_info.source_url,
      isMissing: !factSheet.manufacturer_info.name,
    },
    {
      field: 'Warranty',
      value: factSheet.warranty.value || notFoundLabel,
      sourceUrl: factSheet.warranty.source_url,
      isMissing: !factSheet.warranty.value,
    },
    {
      field: 'Expiry / shelf life',
      value: factSheet.expiry_or_shelf_life.value || notFoundLabel,
      sourceUrl: factSheet.expiry_or_shelf_life.source_url,
      isMissing: !factSheet.expiry_or_shelf_life.value,
    },
    ...factSheet.price_observations.map((p, idx) => ({
      field: `Observed price ${factSheet.price_observations.length > 1 ? idx + 1 : ''}`.trim(),
      value:
        p.normalized_amount !== undefined && p.normalized_amount !== null
          ? formatCurrency(p.normalized_amount, p.normalized_currency || 'INR')
          : p.raw || notFoundLabel,
      note: 'Shown for context only; excluded from evidence score',
      sourceUrl: p.source_url,
      isMissing: !p.raw && !p.normalized_amount,
    })),
    ...factSheet.specs.map((s) => {
      const displayVal = s.value
        ? `${s.normalized_value !== null && s.normalized_value !== undefined ? s.normalized_value : s.value}${
            s.normalized_unit || s.unit ? ` ${s.normalized_unit || s.unit}` : ''
          }`
        : notFoundLabel;
      return {
        field: s.name,
        value: displayVal,
        note: s.raw_text && s.raw_text !== displayVal ? s.raw_text : undefined,
        sourceUrl: s.source_url,
        isMissing: !s.value,
      };
    }),
  ];

  const renderSourceRef = (url: string | undefined) => {
    const sid = findSourceId(catalog, url);
    if (!sid) {
      return <span className="text-muted text-[12px]">—</span>;
    }
    return (
      <button
        type="button"
        onClick={() => onJumpToSource(sid)}
        className="text-[13px] font-medium text-ink underline underline-offset-2 hover:text-focus whitespace-nowrap"
      >
        [{sid}]
      </button>
    );
  };

  return (
    <section
      id="section-facts"
      aria-labelledby="facts-heading"
      className="rounded-2xl border border-slate-200/90 glass-panel p-5 sm:p-6 shadow-soft"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-border">
        <h2
          id="facts-heading"
          className="font-display text-[20px] sm:text-[24px] font-bold tracking-[-0.015em] text-ink"
        >
          {title}
        </h2>
        <span className="text-[13px] text-muted tabular-nums">
          Normalized values across collected sources
        </span>
      </div>

      {/* Scrollable clean structured table */}
      <div className="mt-4 scroll-table-container">
        <table className="w-full min-w-[520px] border-collapse text-left text-[14px]">
          <thead>
            <tr className="border-b border-primary text-[12px] font-bold text-ink">
              <th scope="col" className="py-2.5 pr-4 w-[36%]">Field</th>
              <th scope="col" className="py-2.5 pr-4">Normalized value</th>
              <th scope="col" className="py-2.5 text-right w-[90px]">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row, idx) => (
              <tr key={`${row.field}-${idx}`} className="align-top">
                <th scope="row" className="py-3 pr-4 font-medium text-ink">
                  {row.field}
                </th>
                <td className="py-3 pr-4">
                  {row.isMissing ? (
                    <span className="inline-block border border-warning-border bg-warning-bg px-2 py-0.5 text-[12px] font-medium text-warning">
                      {row.value}
                    </span>
                  ) : (
                    <span className="text-ink tabular-nums">{row.value}</span>
                  )}
                  {row.note && (
                    <p className="mt-0.5 text-[12px] text-muted leading-snug max-w-[54ch]">
                      {row.note}
                    </p>
                  )}
                </td>
                <td className="py-3 text-right">{renderSourceRef(row.sourceUrl)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Certifications */}
      <div className="mt-6 pt-5 border-t border-border">
        <h3 className="font-display text-[16px] font-bold text-ink">
          Certifications & regulatory marks
        </h3>
        {factSheet.certifications.length === 0 ? (
          <p className="mt-2 text-[14px] text-warning border border-warning-border bg-warning-bg px-3 py-2 inline-block">
            {notFoundLabel} online — check the printed product label
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {factSheet.certifications.map((cert, idx) => (
              <li
                key={idx}
                className="flex flex-wrap items-center justify-between gap-2 border border-border bg-surface-subtle px-3.5 py-2.5 text-[14px]"
              >
                <span className="font-medium text-ink">
                  {cert.name}
                  {cert.code_or_number && (
                    <span className="ml-2 text-muted font-normal tabular-nums">
                      ({cert.code_or_number})
                    </span>
                  )}
                </span>
                {renderSourceRef(cert.source_url)}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Ingredients & Allergens (Cosmetics / Packaged Food) */}
      {(factSheet.ingredients.length > 0 || factSheet.allergens.length > 0) && (
        <div className="mt-6 pt-5 border-t border-border grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <h3 className="font-display text-[16px] font-bold text-ink">
              Ingredients ({factSheet.ingredients.length})
            </h3>
            {factSheet.ingredients.length === 0 ? (
              <p className="mt-2 text-[14px] text-muted">{notFoundLabel}</p>
            ) : (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {factSheet.ingredients.map((ing, idx) => (
                  <li
                    key={idx}
                    className="border border-border bg-surface-subtle px-2.5 py-1 text-[13px] text-ink"
                  >
                    {ing.name}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="font-display text-[16px] font-bold text-ink">
              Allergens & warnings
            </h3>
            {factSheet.allergens.length === 0 ? (
              <p className="mt-2 text-[14px] text-warning">{notFoundLabel} online</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-1.5">
                {factSheet.allergens.map((alg, idx) => (
                  <li
                    key={idx}
                    className="border border-warning-border bg-warning-bg px-3 py-1.5 text-[13px] text-warning font-medium"
                  >
                    {alg.name}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Nutrition facts (Packaged Food) */}
      {factSheet.nutrition_facts.length > 0 && (
        <div className="mt-6 pt-5 border-t border-border">
          <h3 className="font-display text-[16px] font-bold text-ink mb-3">
            Nutrition facts disclosed
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-l border-border">
            {factSheet.nutrition_facts.map((nf, idx) => (
              <div key={idx} className="border-r border-b border-border p-3 bg-surface-subtle">
                <p className="text-[12px] text-muted">{nf.name}</p>
                <p className="mt-1 font-display text-[18px] font-bold text-ink tabular-nums">
                  {nf.value} {nf.unit}
                </p>
                {nf.per_serving && (
                  <p className="text-[11px] text-muted mt-0.5">{nf.per_serving}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
