"use client";

import { useState } from "react";
import { CATALOG, getProduct } from "@/data/catalog";
import { MARKETS } from "@/data/markets";
import { callAi } from "@/lib/ai/client";
import { useStore, useT } from "@/lib/store";
import { Badge, Button, Card, CopyButton, EmptyState, ErrorNote, Field, PageHeader, SkeletonLines, SourceBadge, Sparkle, Spinner, inputClass } from "./ui";

export function MarketsView() {
  const { t, lang } = useT();
  const productId = useStore((s) => s.marketProduct);
  const setProduct = useStore((s) => s.setMarketProduct);
  const advice = useStore((s) => s.marketAdvice[`${productId}:${lang}`]);
  const setAdvice = useStore((s) => s.setMarketAdvice);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [fallback, setFallback] = useState(false);

  const product = CATALOG.some((p) => p.id === productId) ? getProduct(productId) : CATALOG[0];
  const key = `${product.id}:${lang}`;
  const busy = loading === key;

  async function ask() {
    setLoading(key);
    setError(false);
    try {
      const r = await callAi({ task: "market", productId: product.id, lang }, (j) => String(j.text ?? ""));
      setAdvice(key, { text: r.data, source: r.source });
      setFallback(r.fallback);
    } catch {
      setError(true);
    } finally {
      setLoading((cur) => (cur === key ? null : cur));
    }
  }

  return (
    <>
      <PageHeader title={t.markets.title} intro={t.markets.intro} />
      <p role="note" className="mb-5 flex items-start gap-2 rounded-lg border border-warn/30 bg-warn-soft px-3.5 py-2.5 text-[13px] text-warn">
        <span aria-hidden>ⓘ</span>
        {t.markets.disclaimer}
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        {MARKETS.map((m) => {
          const fits = m.fit.includes(product.id);
          return (
            <article key={m.id} className="flex flex-col rounded-xl border border-line bg-surface">
              <header className="flex items-center gap-2.5 border-b border-line px-5 py-3.5">
                <span className="text-2xl leading-none" aria-hidden>
                  {m.flag}
                </span>
                <h2 className="font-semibold">{m.name[lang]}</h2>
                <Badge>{t.common.estimated}</Badge>
                {fits && (
                  <span className="ml-auto">
                    <Badge tone="accent">✓ {lang === "tr" ? product.nameTr : product.nameEn}</Badge>
                  </span>
                )}
              </header>
              <dl className="grid gap-3 px-5 py-4 text-sm">
                <div>
                  <dt className="text-xs font-medium text-muted">{t.markets.demand}</dt>
                  <dd className="mt-0.5">{m.demand[lang]}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted">{t.markets.buyerProfile}</dt>
                  <dd className="mt-0.5">{m.buyer[lang]}</dd>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <dt className="text-xs font-medium text-muted">{t.markets.incoterm}</dt>
                    <dd className="mt-0.5 font-semibold text-accent">{m.incoterm}</dd>
                    <dd className="mt-0.5 text-[13px] text-muted">{m.incotermWhy[lang]}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-muted">{t.markets.payment}</dt>
                    <dd className="mt-0.5">{m.payment[lang]}</dd>
                  </div>
                </div>
                <div className="rounded-lg bg-surface-2 px-3 py-2">
                  <dt className="text-xs font-medium text-muted">{t.markets.watchOut}</dt>
                  <dd className="mt-0.5">{m.watchOut[lang]}</dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>

      <Card
        className="mt-5"
        title={
          <span className="flex items-center gap-2">
            {t.markets.askTitle}
            {advice && !busy && <SourceBadge source={advice.source} fallback={fallback} />}
          </span>
        }
        hint={t.markets.askHint}
        actions={advice && <CopyButton text={advice.text} />}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="sm:w-80">
            <Field label={t.listing.product} htmlFor="market-product">
              <select id="market-product" className={inputClass} value={product.id} onChange={(e) => setProduct(e.target.value)}>
                {CATALOG.map((p) => (
                  <option key={p.id} value={p.id}>
                    {lang === "tr" ? p.nameTr : p.nameEn}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Button variant="primary" onClick={ask} disabled={busy}>
            {busy ? <Spinner /> : <Sparkle />}
            {busy ? t.common.generating : t.markets.ask}
          </Button>
        </div>
        <div className="mt-4">
          {error && <div className="mb-3"><ErrorNote>{t.common.error}</ErrorNote></div>}
          {busy ? (
            <SkeletonLines lines={6} />
          ) : advice ? (
            <div className="rounded-lg border border-line bg-surface-2/50 p-4 text-sm leading-relaxed whitespace-pre-line">{advice.text}</div>
          ) : (
            <EmptyState>{t.markets.empty}</EmptyState>
          )}
        </div>
      </Card>
    </>
  );
}
