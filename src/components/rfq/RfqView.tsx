"use client";

import { RFQS, getRfq } from "@/data/rfqs";
import { formatNumber } from "@/lib/i18n";
import { useStore, useT } from "@/lib/store";
import { Badge, Card, PageHeader, cx } from "../ui";
import { Calculator } from "./Calculator";
import { ProformaPanel } from "./ProformaPanel";
import { ReplyDraft } from "./ReplyDraft";
import { useQuote } from "./useQuote";

export function RfqView() {
  const { t, lang } = useT();
  const selected = useStore((s) => s.selectedRfq);
  const select = useStore((s) => s.selectRfq);
  const rfq = RFQS.some((r) => r.id === selected) ? getRfq(selected) : RFQS[0];
  const { product } = useQuote(rfq);

  return (
    <>
      <PageHeader title={t.rfq.title} intro={t.rfq.intro} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        {/* Inbox */}
        <div className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          <h2 className="mb-2 px-1 text-xs font-semibold tracking-wide text-muted uppercase">{t.rfq.inbox}</h2>
          <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {RFQS.map((r) => {
              const active = r.id === rfq.id;
              return (
                <li key={r.id} className="w-[260px] shrink-0 lg:w-auto">
                  <button
                    type="button"
                    onClick={() => select(r.id)}
                    aria-pressed={active}
                    className={cx(
                      "flex w-full flex-col gap-1 rounded-xl border p-3.5 text-left transition-colors",
                      active ? "border-accent bg-accent-soft/60" : "border-line bg-surface hover:border-accent/40",
                    )}
                  >
                    <span className="flex items-center gap-2 text-[13px] text-muted">
                      <span aria-hidden>{r.flag}</span>
                      {lang === "tr" ? r.countryTr : r.countryEn}
                      <span className="ml-auto tabular">{r.receivedAt.slice(5)}</span>
                    </span>
                    <span className="text-sm font-semibold leading-snug">{r.buyerCompany.replace(" (sample)", "")}</span>
                    <span className="text-[13px] text-muted">{r.buyerType[lang]}</span>
                    <span className="mt-1 flex flex-wrap gap-1.5">
                      <Badge>{formatNumber(r.quantity, lang)} {r.productId === "hotel-set" ? (lang === "tr" ? "set" : "sets") : t.common.pcs}</Badge>
                      <Badge tone="accent">{r.incoterm}</Badge>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Card
            title={rfq.subject}
            hint={`${rfq.buyerContact} · ${rfq.buyerCompany} · ${t.rfq.received} ${rfq.receivedAt}`}
          >
            <p className="text-sm leading-relaxed whitespace-pre-line">{rfq.message}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg bg-surface-2 px-3 py-2 text-[13px]">
              <span className="text-muted">{t.rfq.matchedProduct}:</span>
              <span className="font-medium">{lang === "tr" ? product.nameTr : product.nameEn}</span>
              <span className="font-mono text-xs text-muted">{product.sku}</span>
              <span className="text-muted">
                · {product.gsm} gsm · MOQ {product.moq} {lang === "tr" ? product.unitTr : product.unitEn} · {t.rfq.leadTime} {product.leadTimeDays} {t.rfq.days}
              </span>
            </div>
          </Card>

          <ReplyDraft rfq={rfq} />
          <Calculator rfq={rfq} />
          <ProformaPanel rfq={rfq} />
        </div>
      </div>
    </>
  );
}
