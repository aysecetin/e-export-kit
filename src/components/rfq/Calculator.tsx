"use client";

import type { Rfq } from "@/data/rfqs";
import { defaultNamedPlace } from "@/data/rfqs";
import { fmt, formatNumber, formatUsd } from "@/lib/i18n";
import {
  INCOTERMS,
  RESPONSIBILITY,
  RESPONSIBILITY_ROWS,
  cartonsNeeded,
  relevantInputs,
  shipmentCbm,
  type CostKey,
} from "@/lib/pricing";
import { useStore, useT, type CalcState } from "@/lib/store";
import { Button, Card, ErrorNote, Field, NumberInput, cx, inputClass } from "../ui";
import { useQuote } from "./useQuote";

const STEP: Partial<Record<CostKey, number>> = { freight: 50, inlandTransport: 10, originPortCharges: 10, exportClearance: 10, destinationDelivery: 10 };

export function Calculator({ rfq }: { rfq: Rfq }) {
  const { t, lang } = useT();
  const setCalc = useStore((s) => s.setCalc);
  const resetCalc = useStore((s) => s.resetCalc);
  const { calc, quote, product, namedPlace } = useQuote(rfq);
  const set = (patch: Partial<CalcState>) => setCalc(rfq.id, patch);

  const unit = lang === "tr" ? product.unitTr : product.unitEn;
  const cartons = cartonsNeeded(quote.quantity, product.unitsPerCarton);
  const cbm = shipmentCbm(cartons, product.cartonCm);
  const belowMoq = quote.quantity > 0 && quote.quantity < product.moq;
  const id = (k: string) => `calc-${rfq.id}-${k}`;

  return (
    <Card
      title={t.rfq.calcTitle}
      hint={t.rfq.calcHint}
      actions={
        <Button variant="ghost" onClick={() => resetCalc(rfq.id)}>
          {t.common.reset}
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Inputs */}
        <div className="flex flex-col gap-4">
          <div role="radiogroup" aria-label={t.rfq.incoterm} className="grid grid-cols-6 gap-1 rounded-lg bg-surface-2 p-1">
            {INCOTERMS.map((term) => (
              <button
                key={term}
                type="button"
                role="radio"
                aria-checked={calc.incoterm === term}
                onClick={() => set({ incoterm: term, namedPlace: undefined })}
                className={cx(
                  "rounded-md py-1.5 text-[13px] font-semibold transition-colors",
                  calc.incoterm === term ? "bg-surface text-accent shadow-sm" : "text-muted hover:text-ink",
                )}
              >
                {term}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label={`${t.rfq.quantity} (${unit})`} htmlFor={id("qty")}>
              <NumberInput id={id("qty")} value={calc.quantity} step={50} onChange={(n) => set({ quantity: Math.round(n) })} />
            </Field>
            <Field label={t.rfq.exwUnit} htmlFor={id("exw")}>
              <NumberInput id={id("exw")} value={calc.exwUnitPrice} step={0.05} onChange={(n) => set({ exwUnitPrice: n })} suffix="USD" />
            </Field>
            <div className="col-span-2">
              <Field label={t.rfq.namedPlace} htmlFor={id("place")}>
                <input
                  id={id("place")}
                  className={inputClass}
                  value={calc.namedPlace ?? ""}
                  placeholder={defaultNamedPlace(calc.incoterm, rfq)}
                  onChange={(e) => set({ namedPlace: e.target.value })}
                />
              </Field>
            </div>
            {relevantInputs(calc.incoterm).map((k) => (
              <Field key={k} label={t.costs[k]} htmlFor={id(k)}>
                <NumberInput id={id(k)} value={calc[k as keyof CalcState] as number} step={STEP[k] ?? 10} onChange={(n) => set({ [k]: n })} suffix="USD" />
              </Field>
            ))}
            {calc.incoterm === "CIF" && (
              <Field label={t.rfq.insuranceRate} htmlFor={id("ins")} hint={t.rfq.insuranceFormula}>
                <NumberInput id={id("ins")} value={calc.insuranceRatePct} step={0.05} onChange={(n) => set({ insuranceRatePct: Math.min(n, 20) })} suffix="%" />
              </Field>
            )}
          </div>
          {belowMoq && <ErrorNote>{fmt(t.rfq.belowMoq, { moq: `${product.moq} ${unit}` })}</ErrorNote>}
        </div>

        {/* Result */}
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-line">
            <div className="border-b border-line px-4 py-2.5 text-xs font-semibold tracking-wide text-muted uppercase">
              {t.rfq.breakdown} · {calc.incoterm} {namedPlace}
            </div>
            <dl className="divide-y divide-line text-sm">
              {quote.lines.map((l) => (
                <div key={l.key} className="flex justify-between gap-3 px-4 py-2">
                  <dt className="text-muted">{t.costs[l.key]}</dt>
                  <dd className="tabular">{formatUsd(l.amount, lang)}</dd>
                </div>
              ))}
              <div className="flex items-baseline justify-between gap-3 bg-surface-2/60 px-4 py-3">
                <dt className="font-semibold">{t.rfq.total}</dt>
                <dd className="text-lg font-semibold tabular">{formatUsd(quote.total, lang)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 px-4 py-3">
                <dt className="font-semibold text-accent">
                  {t.rfq.unitPrice} ({calc.incoterm})
                </dt>
                <dd className="text-2xl font-semibold text-accent tabular">{formatUsd(quote.unitPrice, lang)}</dd>
              </div>
            </dl>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              [t.rfq.cartons, formatNumber(cartons, lang)],
              [t.rfq.volume, `${formatNumber(cbm, lang, 2)} m³`],
              [t.rfq.weight, `${formatNumber(cartons * product.cartonKg, lang)} kg`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg bg-surface-2 px-2 py-2">
                <div className="text-xs text-muted">{k}</div>
                <div className="text-sm font-semibold tabular">{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Responsibility matrix */}
      <div className="mt-6">
        <h3 className="mb-2 text-sm font-semibold">{t.rfq.whoPays}</h3>
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[620px] text-[13px]">
            <thead>
              <tr className="bg-surface-2 text-muted">
                <th className="px-3 py-2 text-left font-medium" />
                {INCOTERMS.map((term) => (
                  <th
                    key={term}
                    scope="col"
                    className={cx("px-2 py-2 text-center font-semibold", term === calc.incoterm && "bg-accent-soft text-accent")}
                  >
                    {term}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {RESPONSIBILITY_ROWS.map((row) => (
                <tr key={row}>
                  <th scope="row" className="px-3 py-1.5 text-left font-normal text-muted">
                    {t.costs[row]}
                  </th>
                  {INCOTERMS.map((term) => {
                    const party = RESPONSIBILITY[term][row];
                    return (
                      <td key={term} className={cx("px-2 py-1.5 text-center", term === calc.incoterm && "bg-accent-soft/50")}>
                        <span className={cx("text-xs font-medium", party === "seller" ? "text-accent" : "text-muted")}>
                          {party === "seller" ? t.rfq.seller : t.rfq.buyer}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[13px] text-muted">
          <span className="font-medium text-ink">{t.rfq.riskTransfer} ({calc.incoterm}):</span> {t.risk[calc.incoterm]}
          {calc.incoterm === "DAP" && <span className="block">{t.rfq.dapInsuranceNote}</span>}
        </p>
      </div>
    </Card>
  );
}
