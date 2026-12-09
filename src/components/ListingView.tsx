"use client";

import { useState } from "react";
import { CATALOG, getProduct, productBriefTr } from "@/data/catalog";
import { callAi } from "@/lib/ai/client";
import { fmt } from "@/lib/i18n";
import { TITLE_MAX, checkListing, listingToText, type ListingDraft } from "@/lib/listing";
import { useStore, useT } from "@/lib/store";
import {
  Button,
  Card,
  Check,
  CopyButton,
  Cross,
  EmptyState,
  ErrorNote,
  Field,
  PageHeader,
  SkeletonLines,
  SourceBadge,
  Sparkle,
  Spinner,
  cx,
  inputClass,
} from "./ui";

const textareaClass =
  "w-full resize-y rounded-lg border border-line bg-surface px-2.5 py-2 text-sm leading-relaxed text-ink focus:border-accent focus:outline-none";

export function ListingView() {
  const { t, lang } = useT();
  const productId = useStore((s) => s.listingProduct);
  const setProduct = useStore((s) => s.setListingProduct);
  const briefOverride = useStore((s) => s.listingBrief[productId]);
  const setBrief = useStore((s) => s.setListingBrief);
  const listing = useStore((s) => s.listings[productId]);
  const setListing = useStore((s) => s.setListing);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [fallback, setFallback] = useState(false);

  const product = CATALOG.some((p) => p.id === productId) ? getProduct(productId) : CATALOG[0];
  const brief = briefOverride ?? productBriefTr(product);
  const busy = loading === product.id;
  const checks = listing ? checkListing(listing, product.primaryKeyword) : [];
  const passed = checks.filter((c) => c.pass).length;

  async function generate() {
    const id = product.id;
    setLoading(id);
    setError(false);
    try {
      const r = await callAi({ task: "listing", productId: id, brief }, (j) => j.listing as ListingDraft);
      setListing(id, { ...r.data, source: r.source });
      setFallback(r.fallback);
    } catch {
      setError(true);
    } finally {
      setLoading((cur) => (cur === id ? null : cur));
    }
  }

  const update = (patch: Partial<ListingDraft>) => listing && setListing(product.id, { ...listing, ...patch });
  const lines = (s: string) => s.split("\n");

  return (
    <>
      <PageHeader title={t.listing.title} intro={t.listing.intro} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Input */}
        <Card title={t.listing.brief} className="lg:self-start">
          <div className="flex flex-col gap-3">
            <Field label={t.listing.product} htmlFor="listing-product">
              <select id="listing-product" className={inputClass} value={product.id} onChange={(e) => setProduct(e.target.value)}>
                {CATALOG.map((p) => (
                  <option key={p.id} value={p.id}>
                    {lang === "tr" ? p.nameTr : p.nameEn} · {p.sku}
                  </option>
                ))}
              </select>
            </Field>
            <textarea
              aria-label={t.listing.brief}
              value={brief}
              lang="tr"
              onChange={(e) => setBrief(product.id, e.target.value)}
              rows={11}
              className={cx(textareaClass, "font-mono text-[13px]")}
            />
            <Button variant="primary" onClick={generate} disabled={busy || !brief.trim()} className="self-start">
              {busy ? <Spinner /> : <Sparkle />}
              {busy ? t.common.generating : listing ? t.common.regenerate : t.common.generate}
            </Button>
            {error && <ErrorNote>{t.common.error}</ErrorNote>}
          </div>
        </Card>

        {/* Output */}
        <div className="flex min-w-0 flex-col gap-5">
          <Card
            title={
              <span className="flex items-center gap-2">
                {t.listing.output}
                {listing && !busy && <SourceBadge source={listing.source} fallback={fallback} />}
              </span>
            }
            actions={listing && <CopyButton text={listingToText(listing)} label={t.listing.copyAll} />}
          >
            {busy ? (
              <SkeletonLines lines={10} />
            ) : !listing ? (
              <EmptyState
                action={
                  <Button variant="primary" onClick={generate}>
                    <Sparkle />
                    {t.common.generate}
                  </Button>
                }
              >
                {t.listing.empty}
              </EmptyState>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <label htmlFor="listing-title" className="text-[13px] font-medium text-muted">
                      {t.listing.productTitle}
                    </label>
                    <span className={cx("text-xs tabular", listing.title.length > TITLE_MAX ? "font-semibold text-bad" : "text-muted")}>
                      {fmt(t.listing.chars, { n: listing.title.length })}
                    </span>
                  </div>
                  <textarea id="listing-title" rows={2} value={listing.title} onChange={(e) => update({ title: e.target.value })} className={cx(textareaClass, "font-medium")} />
                  <div className="h-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                    <div
                      className={cx("h-full rounded-full", listing.title.length > TITLE_MAX ? "bg-bad" : "bg-accent")}
                      style={{ width: `${Math.min(100, (listing.title.length / TITLE_MAX) * 100)}%` }}
                    />
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label={t.listing.keywords} htmlFor="listing-keywords" hint={t.listing.keywordsHint}>
                    <textarea id="listing-keywords" rows={10} value={listing.keywords.join("\n")} onChange={(e) => update({ keywords: lines(e.target.value) })} className={textareaClass} />
                  </Field>
                  <Field label={t.listing.bullets} htmlFor="listing-bullets" hint={t.listing.bulletsHint}>
                    <textarea id="listing-bullets" rows={10} value={listing.bullets.join("\n")} onChange={(e) => update({ bullets: lines(e.target.value) })} className={textareaClass} />
                  </Field>
                </div>
                <Field label={t.listing.descriptionLabel} htmlFor="listing-desc">
                  <textarea id="listing-desc" rows={3} value={listing.description} onChange={(e) => update({ description: e.target.value })} className={textareaClass} />
                </Field>
              </div>
            )}
          </Card>

          {listing && !busy && (
            <Card
              title={t.listing.checklist}
              actions={
                <span className={cx("text-sm font-semibold tabular", passed === checks.length ? "text-good" : "text-warn")}>
                  {passed}/{checks.length}
                </span>
              }
            >
              <ul className="grid gap-1.5 sm:grid-cols-2" aria-live="polite">
                {checks.map((c) => (
                  <li key={c.id} className="flex items-center gap-2 text-sm">
                    <span
                      className={cx("grid size-5 place-items-center rounded-full", c.pass ? "bg-good-soft text-good" : "bg-bad-soft text-bad")}
                      aria-label={c.pass ? "✓" : "✗"}
                    >
                      {c.pass ? <Check /> : <Cross />}
                    </span>
                    <span className={c.pass ? "" : "text-bad"}>{t.listing[`rule_${c.id}`]}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
