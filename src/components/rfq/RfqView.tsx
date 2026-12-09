"use client";

import { getProduct } from "@/data/catalog";
import { RFQS, getRfq, type Rfq } from "@/data/rfqs";
import { fmt, formatNumber } from "@/lib/i18n";
import { rankByScore, scoreRfq, scoreTier, type Score } from "@/lib/opportunity";
import { useStore, useT } from "@/lib/store";
import { Badge, Card, PageHeader, cx } from "../ui";
import { Calculator } from "./Calculator";
import { ProformaPanel } from "./ProformaPanel";
import { ReplyDraft } from "./ReplyDraft";
import { useQuote } from "./useQuote";

const scoreOf = (r: Rfq): Score => scoreRfq({ ...r, moq: getProduct(r.productId).moq });
/** Scored once: the sample inbox and the demo clock are fixed. */
const RANKED = rankByScore(RFQS, scoreOf).map((r) => ({ rfq: r, score: scoreOf(r) }));

const TIER_CLASS = {
  high: "bg-accent text-accent-ink",
  medium: "bg-accent-soft text-accent",
  low: "bg-surface-2 text-muted",
} as const;

export function RfqView() {
  const { t, lang } = useT();
  const selected = useStore((s) => s.selectedRfq);
  const select = useStore((s) => s.selectRfq);
  const rfq = RFQS.some((r) => r.id === selected) ? getRfq(selected) : RANKED[0].rfq;
  const activeScore = RANKED.find((x) => x.rfq.id === rfq.id)!.score;
  const { product } = useQuote(rfq);

  return (
    <>
      <PageHeader title={t.rfq.title} intro={t.rfq.intro} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        {/* Inbox */}
        <div className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          <h2 className="px-1 text-xs font-semibold tracking-wide text-muted uppercase">{t.rfq.inbox}</h2>
          <p className="mb-2 px-1 text-xs text-muted">{t.rfq.scoreSorted}</p>
          <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {RANKED.map(({ rfq: r, score }) => {
              const active = r.id === rfq.id;
              const tier = scoreTier(score.total);
              return (
                <li key={r.id} className="w-[260px] shrink-0 lg:w-auto">
                  <button
                    type="button"
                    onClick={() => select(r.id)}
                    aria-pressed={active}
                    className={cx(
                      "flex w-full gap-3 rounded-xl border p-3.5 text-left transition-colors",
                      active ? "border-accent bg-accent-soft/60" : "border-line bg-surface hover:border-accent/40",
                    )}
                  >
                    <span
                      className={cx("relative flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg", TIER_CLASS[tier])}
                      title={`${t.rfq.scoreLabel}: ${t.rfq[`tier_${tier}`]}`}
                    >
                      <span className="tabular text-base leading-none font-semibold">{score.total}</span>
                      <span className="sr-only">
                        {t.rfq.scoreLabel} {t.rfq[`tier_${tier}`]}
                      </span>
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex items-center gap-2 text-[13px] text-muted">
                        <span aria-hidden>{r.flag}</span>
                        <span className="truncate">{lang === "tr" ? r.countryTr : r.countryEn}</span>
                        <span className="ml-auto shrink-0 tabular">{fmt(t.rfq.waiting, { h: Math.round(score.hoursWaiting) })}</span>
                      </span>
                      <span className="text-sm leading-snug font-semibold">{r.buyerCompany.replace(" (sample)", "")}</span>
                      <span className="text-[13px] text-muted">{r.buyerType[lang]}</span>
                      <span className="mt-1 flex flex-wrap gap-1.5">
                        <Badge>
                          {formatNumber(r.quantity, lang)} {r.productId === "hotel-set" ? (lang === "tr" ? "set" : "sets") : t.common.pcs}
                        </Badge>
                        <Badge tone="accent">{r.incoterm}</Badge>
                      </span>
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
            hint={`${rfq.buyerContact} · ${rfq.buyerCompany} · ${t.rfq.received} ${rfq.receivedAt.slice(0, 16).replace("T", " ")} UTC`}
          >
            <p className="mb-4 rounded-lg border border-line px-3 py-2 text-[13px]">
              <span className="font-semibold">
                {t.rfq.scoreLabel} {activeScore.total}/100
              </span>
              <span className="text-muted"> · {fmt(t.rfq.scoreHow, activeScore.parts)}</span>
            </p>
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
