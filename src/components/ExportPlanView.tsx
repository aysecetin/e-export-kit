"use client";

import { useState } from "react";
import { getProduct } from "@/data/catalog";
import { callAi } from "@/lib/ai/client";
import {
  CERTS,
  CERT_LABEL,
  COUNTRY_OPTIONS,
  GOALS,
  GOAL_LABEL,
  GROUP_LABEL,
  PRODUCT_GROUPS,
  buildExportPlan,
  type ExportPlanInput,
} from "@/lib/export-plan";
import { fmt } from "@/lib/i18n";
import { useStore, useT } from "@/lib/store";
import {
  Badge,
  Button,
  Card,
  CopyButton,
  Download,
  EmptyState,
  ErrorNote,
  Field,
  NumberInput,
  PageHeader,
  SkeletonLines,
  SourceBadge,
  Sparkle,
  Spinner,
  cx,
  inputClass,
} from "./ui";

const sameInput = (a: ExportPlanInput, b: ExportPlanInput) => JSON.stringify(a) === JSON.stringify(b);

function Chip({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label
      className={cx(
        "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] transition-colors select-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40",
        checked ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface text-muted hover:text-ink",
      )}
    >
      <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {children}
    </label>
  );
}

export function ExportPlanView() {
  const { t, lang } = useT();
  const input = useStore((s) => s.planInput);
  const setInput = useStore((s) => s.setPlanInput);
  const result = useStore((s) => s.planResult);
  const setResult = useStore((s) => s.setPlanResult);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState(false);

  const plan = result ? buildExportPlan(result.input) : null;
  // A different form or UI language means the note no longer matches what is on screen.
  const stale = result !== null && (!sameInput(result.input, input) || result.lang !== lang);
  const pname = (id: string) => (lang === "tr" ? getProduct(id).nameTr : getProduct(id).nameEn);

  async function create() {
    const snapshot = { ...input, currentCountries: [...input.currentCountries], certificates: [...input.certificates] };
    setBusy(true);
    setError(false);
    try {
      const r = await callAi({ task: "export-plan", lang, input: snapshot }, (j) => String(j.text ?? ""));
      setResult({ input: snapshot, lang, note: r.data, source: r.source, fallback: r.fallback });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  async function downloadPdf() {
    if (!plan || !result) return;
    setPdfBusy(true);
    setPdfError(false);
    try {
      const { downloadExportPlanPdf } = await import("@/lib/plan-pdf");
      const slug = (result.input.company || "manufacturer").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      // The PDF follows the language the note was written in, so it never mixes languages.
      await downloadExportPlanPdf(plan, result.note, result.lang, `export-plan-${slug}-${result.lang}.pdf`);
    } catch (e) {
      console.error(e);
      setPdfError(true);
    } finally {
      setPdfBusy(false);
    }
  }

  const toggle = <T extends string>(list: T[], v: T, on: boolean) => (on ? [...new Set([...list, v])] : list.filter((x) => x !== v));

  return (
    <>
      <PageHeader title={t.plan.title} intro={t.plan.intro}>
        <Badge>{t.plan.sample}</Badge>
      </PageHeader>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        {/* Form */}
        <Card title={t.plan.formTitle} className="lg:sticky lg:top-20 lg:self-start">
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void create();
            }}
          >
            <Field label={t.plan.company} htmlFor="plan-company">
              <input id="plan-company" className={inputClass} value={input.company} maxLength={80} onChange={(e) => setInput({ company: e.target.value })} />
            </Field>
            <Field label={t.plan.productGroup} htmlFor="plan-group">
              <select id="plan-group" className={inputClass} value={input.productGroup} onChange={(e) => setInput({ productGroup: e.target.value as ExportPlanInput["productGroup"] })}>
                {PRODUCT_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {GROUP_LABEL[g][lang]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t.plan.capacity} htmlFor="plan-capacity">
              <NumberInput id="plan-capacity" value={input.capacity} step={1000} onChange={(n) => setInput({ capacity: Math.round(n) })} />
            </Field>
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-[13px] font-medium text-muted">{t.plan.currentCountries}</legend>
              <div className="flex flex-wrap gap-1.5">
                {COUNTRY_OPTIONS.map((c) => (
                  <Chip key={c.code} checked={input.currentCountries.includes(c.code)} onChange={(on) => setInput({ currentCountries: toggle(input.currentCountries, c.code, on) })}>
                    <span aria-hidden>{c.flag}</span>
                    {c.name[lang]}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-[13px] font-medium text-muted">{t.plan.certificates}</legend>
              <div className="flex flex-wrap gap-1.5">
                {CERTS.map((c) => (
                  <Chip key={c} checked={input.certificates.includes(c)} onChange={(on) => setInput({ certificates: toggle(input.certificates, c, on) })}>
                    {CERT_LABEL[c]}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <Field label={t.plan.goal} htmlFor="plan-goal">
              <select id="plan-goal" className={inputClass} value={input.goal} onChange={(e) => setInput({ goal: e.target.value as ExportPlanInput["goal"] })}>
                {GOALS.map((g) => (
                  <option key={g} value={g}>
                    {GOAL_LABEL[g][lang]}
                  </option>
                ))}
              </select>
            </Field>
            <Button type="submit" variant="primary" disabled={busy} className="self-start">
              {busy ? <Spinner /> : <Sparkle />}
              {busy ? t.common.generating : result ? t.plan.update : t.plan.create}
            </Button>
            {error && <ErrorNote>{t.common.error}</ErrorNote>}
          </form>
        </Card>

        {/* Result */}
        <div className="flex min-w-0 flex-col gap-5">
          {busy && !plan ? (
            <Card title={t.plan.noteTitle}>
              <SkeletonLines lines={8} />
            </Card>
          ) : !plan || !result ? (
            <Card title={t.plan.pdfTitle}>
              <EmptyState
                action={
                  <Button variant="primary" onClick={create}>
                    <Sparkle />
                    {t.plan.create}
                  </Button>
                }
              >
                {t.plan.empty}
              </EmptyState>
            </Card>
          ) : (
            <>
              <Card
                title={
                  <span className="flex flex-wrap items-center gap-2">
                    {t.plan.noteTitle}
                    {!busy && <SourceBadge source={result.source} fallback={result.fallback} />}
                  </span>
                }
                hint={`${result.input.company} · ${GROUP_LABEL[result.input.productGroup][lang]} · ${GOAL_LABEL[result.input.goal][lang]}`}
                actions={
                  <>
                    <CopyButton text={result.note} />
                    <Button variant="primary" onClick={downloadPdf} disabled={pdfBusy || busy}>
                      {pdfBusy ? <Spinner /> : <Download />}
                      {t.plan.downloadPdf}
                    </Button>
                  </>
                }
              >
                {stale && <p className="mb-3 rounded-lg bg-warn-soft px-3 py-2 text-[13px] text-warn">{t.plan.stale}</p>}
                {pdfError && (
                  <div className="mb-3">
                    <ErrorNote>{t.plan.pdfError}</ErrorNote>
                  </div>
                )}
                {busy ? <SkeletonLines lines={4} /> : <p className="text-sm leading-relaxed">{result.note}</p>}
              </Card>

              <Card title={t.plan.marketsTitle} hint={t.plan.sample}>
                <ol className="grid gap-3 md:grid-cols-3">
                  {plan.markets.map((m, i) => (
                    <li key={m.code} className="flex flex-col gap-2 rounded-xl border border-line p-3.5">
                      <div className="flex items-center gap-2">
                        <span className="grid size-6 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-ink tabular">{i + 1}</span>
                        <span aria-hidden>{m.flag}</span>
                        <span className="font-semibold">{m.name[lang]}</span>
                      </div>
                      <ul className="flex flex-col gap-0.5 text-[13px] text-muted">
                        {m.reasons.map((r) => (
                          <li key={r.en}>· {r[lang]}</li>
                        ))}
                      </ul>
                      <dl className="mt-auto grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 border-t border-line pt-2 text-[13px]">
                        <dt className="text-muted">{t.plan.incoterm}</dt>
                        <dd>
                          <Badge tone="accent">{m.incoterm}</Badge>
                        </dd>
                        <dt className="text-muted">{t.plan.payment}</dt>
                        <dd>{m.payment[lang]}</dd>
                        <dt className="text-muted">{t.plan.watchOut}</dt>
                        <dd>{m.watchOut[lang]}</dd>
                      </dl>
                    </li>
                  ))}
                </ol>
                {plan.activeMarkets.length > 0 && (
                  <p className="mt-3 text-[13px] text-muted">{fmt(t.plan.activeNote, { list: plan.activeMarkets.map((m) => `${m.flag} ${m.name[lang]}`).join(", ") })}</p>
                )}
              </Card>

              <Card title={t.plan.listingsTitle}>
                <ol className="flex flex-col divide-y divide-line">
                  {plan.listings.map((l, i) => (
                    <li key={l.productId} className="grid gap-1 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[1.5rem_minmax(0,12rem)_minmax(0,1fr)] sm:gap-3">
                      <span className="text-sm font-semibold text-muted tabular">{i + 1}</span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium">{pname(l.productId)}</div>
                        <div className="text-[13px] text-accent">{l.keyword}</div>
                        {l.keywordAr && (
                          <div dir="rtl" lang="ar" className="text-right text-[13px] text-accent sm:text-left">
                            {l.keywordAr}
                          </div>
                        )}
                      </div>
                      <p className="text-[13px] leading-relaxed text-muted">{l.title}</p>
                    </li>
                  ))}
                </ol>
              </Card>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <Card title={t.plan.adsTitle}>
                  <p className="text-xl font-semibold tabular">{fmt(t.plan.adsBudget, { usd: plan.ads.dailyUsd })}</p>
                  <dl className="mt-3 flex flex-col gap-2 text-[13px]">
                    <div>
                      <dt className="text-muted">{t.plan.adsProducts}</dt>
                      <dd>{plan.ads.productIds.map(pname).join(", ")}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">{t.plan.adsKeywords}</dt>
                      <dd className="mt-1 flex flex-wrap gap-1">
                        {plan.ads.keywords.map((k) => (
                          <Badge key={k}>{k}</Badge>
                        ))}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">{t.plan.adsCountries}</dt>
                      <dd>{plan.markets.map((m) => `${m.flag} ${m.name[lang]}`).join(", ")}</dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-[13px] text-muted">{fmt(t.plan.adsReview, { days: plan.ads.reviewAfterDays })}</p>
                </Card>

                <Card title={t.plan.roadmapTitle}>
                  <ol className="flex flex-col gap-2.5">
                    {plan.roadmap.map((w) => (
                      <li key={w.week} className="grid grid-cols-[4.5rem_1fr] gap-2 text-[13px]">
                        <span className="font-medium text-accent">{fmt(t.plan.week, { n: w.week })}</span>
                        <span>{w.task[lang]}</span>
                      </li>
                    ))}
                  </ol>
                </Card>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
