"use client";

import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getProduct } from "@/data/catalog";
import { STORE_METRICS } from "@/data/storeMetrics";
import { fmt, formatNumber, formatPct, formatUsd, type Lang } from "@/lib/i18n";
import {
  bestAndWorst,
  kpis,
  periodChange,
  productTotals,
  sumRows,
  weakestStep,
  weeklyTotals,
  type CountKey,
  type RatioKey,
} from "@/lib/metrics";
import { useT } from "@/lib/store";
import { Badge, Button, Card, Download, ErrorNote, PageHeader, Spinner, cx } from "./ui";

const KPI_CARDS: { key: RatioKey; num: (t: ReturnType<typeof sumRows>) => number }[] = [
  { key: "ctr", num: (t) => kpis(t).ctr },
  { key: "inquiryRate", num: (t) => kpis(t).inquiryRate },
  { key: "orderRate", num: (t) => kpis(t).orderRate },
  { key: "roas", num: (t) => kpis(t).roas },
];

const CHART_METRICS: CountKey[] = ["impressions", "clicks", "inquiries", "orders", "revenue", "adSpend"];

function fmtRatio(key: RatioKey, v: number, lang: Lang) {
  return key === "roas" ? `${formatNumber(v, lang, 1)}×` : formatPct(v, lang);
}

function fmtCount(key: CountKey, v: number, lang: Lang) {
  return key === "revenue" || key === "adSpend" ? formatUsd(v, lang).replace(/[.,]00(?=\D*$)/, "") : formatNumber(v, lang);
}

export function DashboardView() {
  const { t, lang } = useT();
  const [metric, setMetric] = useState<CountKey>("inquiries");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [reportBusy, setReportBusy] = useState(false);
  const [reportError, setReportError] = useState(false);

  const rows = STORE_METRICS;
  const totals = useMemo(() => sumRows(rows), [rows]);
  const storeKpis = useMemo(() => kpis(totals), [totals]);
  const weekly = useMemo(() => weeklyTotals(rows), [rows]);
  const products = useMemo(() => productTotals(rows).sort((a, b) => b.revenue - a.revenue), [rows]);
  const bw = bestAndWorst(products);

  const pname = (id: string) => (lang === "tr" ? getProduct(id).nameTr : getProduct(id).nameEn);
  const weekLabel = (iso: string) =>
    new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-US", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

  async function exportExcel() {
    setBusy(true);
    setError(false);
    try {
      const { downloadStoreExcel } = await import("@/lib/excel");
      await downloadStoreExcel(rows, "pamukkale-home-store-report.xlsx");
    } catch (e) {
      console.error(e);
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  async function exportReport() {
    setReportBusy(true);
    setReportError(false);
    try {
      const [{ buildMonthlyReport }, { downloadMonthlyReportPdf }] = await Promise.all([import("@/lib/monthly-report"), import("@/lib/report-pdf")]);
      const report = buildMonthlyReport(rows);
      await downloadMonthlyReportPdf(report, lang, `pamukkale-home-monthly-report-${report.to}-${lang}.pdf`);
    } catch (e) {
      console.error(e);
      setReportError(true);
    } finally {
      setReportBusy(false);
    }
  }

  return (
    <>
      <PageHeader title={t.dashboard.title} intro={t.dashboard.intro}>
        <Badge>{t.dashboard.range} · {t.common.sampleData}</Badge>
        <Button onClick={exportExcel} disabled={busy}>
          {busy ? <Spinner /> : <Download />}
          {t.dashboard.exportExcel}
        </Button>
        <Button variant="primary" onClick={exportReport} disabled={reportBusy}>
          {reportBusy ? <Spinner /> : <Download />}
          {t.report.button}
        </Button>
      </PageHeader>
      {error && <div className="mb-4"><ErrorNote>{t.dashboard.exportError}</ErrorNote></div>}
      {reportError && <div className="mb-4"><ErrorNote>{t.report.error}</ErrorNote></div>}

      {/* KPI tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {KPI_CARDS.map(({ key, num }) => {
          const change = periodChange(rows, num);
          return (
            <div key={key} className="rounded-xl border border-line bg-surface p-4">
              <div className="text-[13px] font-medium text-muted">{t.dashboard[key]}</div>
              <div className="mt-1 text-2xl font-semibold tabular sm:text-[28px]">{fmtRatio(key, storeKpis[key], lang)}</div>
              <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
                {change !== null && (
                  <span className={cx("font-semibold tabular", change >= 0 ? "text-good" : "text-bad")}>
                    {change >= 0 ? "▲" : "▼"} {formatPct(Math.abs(change), lang)}
                  </span>
                )}
                <span>{t.dashboard.vsPrev}</span>
              </div>
              <div className="mt-2 text-[11px] text-muted">{t.dashboard[`${key}Hint`]}</div>
            </div>
          );
        })}
      </div>

      {/* Totals strip */}
      <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3 lg:grid-cols-6">
        {CHART_METRICS.map((k) => (
          <div key={k} className="bg-surface px-4 py-3">
            <dt className="text-xs text-muted">{t.dashboard[k]}</dt>
            <dd className="text-[15px] font-semibold tabular">{fmtCount(k, totals[k], lang)}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card
          title={t.dashboard.trend}
          hint={t.dashboard[metric]}
          actions={
            <div role="tablist" aria-label={t.dashboard.metric} className="no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-lg bg-surface-2 p-1">
              {CHART_METRICS.map((k) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={metric === k}
                  onClick={() => setMetric(k)}
                  className={cx("shrink-0 rounded-md px-2.5 py-1 text-xs font-medium", metric === k ? "bg-surface text-accent shadow-sm" : "text-muted hover:text-ink")}
                >
                  {t.dashboard[k]}
                </button>
              ))}
            </div>
          }
        >
          <div className="h-[260px]" role="img" aria-label={`${t.dashboard.trend}: ${t.dashboard[metric]}`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weekly} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--line)" strokeDasharray="0" vertical={false} />
                <XAxis dataKey="weekStart" tickFormatter={weekLabel} tick={{ fill: "var(--muted)", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "var(--line)" }} interval="preserveStartEnd" minTickGap={16} />
                <YAxis
                  width={56}
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => (metric === "revenue" || metric === "adSpend" ? `$${formatNumber(v / 1000, lang, v >= 10000 ? 0 : 1)}k` : formatNumber(v, lang))}
                />
                <Tooltip
                  cursor={{ stroke: "var(--muted)", strokeDasharray: "3 3" }}
                  contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8, fontSize: 12, color: "var(--ink)" }}
                  labelStyle={{ color: "var(--muted)" }}
                  labelFormatter={(v) => `${t.dashboard.week} · ${weekLabel(String(v))}`}
                  formatter={(v) => [fmtCount(metric, Number(v), lang), t.dashboard[metric]]}
                />
                <Line type="monotone" dataKey={metric} stroke="var(--chart-1)" strokeWidth={2} dot={{ r: 3, fill: "var(--chart-1)", strokeWidth: 0 }} activeDot={{ r: 5, stroke: "var(--surface)", strokeWidth: 2 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {bw && (
          <Card title={t.dashboard.insights}>
            <div className="flex flex-col gap-4 text-sm leading-relaxed">
              <div>
                <Badge tone="good">▲ {t.dashboard.best}</Badge>
                <p className="mt-1.5">
                  {fmt(t.dashboard.bestText, {
                    product: pname(bw.best.productId),
                    share: formatPct(bw.best.revenueShare, lang, 0),
                    roas: formatNumber(bw.best.roas, lang, 1),
                    orderRate: formatPct(bw.best.orderRate, lang),
                  })}
                </p>
              </div>
              <div>
                <Badge tone="warn">▼ {t.dashboard.weakest}</Badge>
                <p className="mt-1.5">
                  {fmt(t.dashboard[`weakText_${weakestStep(bw.worst, storeKpis)}`], {
                    product: pname(bw.worst.productId),
                    ctr: formatPct(bw.worst.ctr, lang),
                    inquiryRate: formatPct(bw.worst.inquiryRate, lang),
                    orderRate: formatPct(bw.worst.orderRate, lang),
                    best: pname(bw.best.productId),
                  })}
                </p>
              </div>
            </div>
          </Card>
        )}
      </div>

      <Card title={t.dashboard.byProduct} className="mt-5" bodyClass="p-0 sm:p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-surface-2 text-xs text-muted">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">{t.dashboard.product}</th>
                {(["impressions", "clicks", "inquiries", "orders", "revenue"] as const).map((k) => (
                  <th key={k} className="px-3 py-2.5 text-right font-medium">{t.dashboard[k]}</th>
                ))}
                {(["ctr", "inquiryRate", "orderRate", "roas"] as const).map((k) => (
                  <th key={k} className="px-3 py-2.5 text-right font-medium">{t.dashboard[k]}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.map((p) => (
                <tr key={p.productId} className={cx(bw?.best.productId === p.productId && "bg-good-soft/40", bw?.worst.productId === p.productId && "bg-warn-soft/40")}>
                  <td className="px-4 py-2.5 font-medium">{pname(p.productId)}</td>
                  {(["impressions", "clicks", "inquiries", "orders", "revenue"] as const).map((k) => (
                    <td key={k} className="px-3 py-2.5 text-right tabular">{fmtCount(k, p[k], lang)}</td>
                  ))}
                  {(["ctr", "inquiryRate", "orderRate", "roas"] as const).map((k) => (
                    <td key={k} className="px-3 py-2.5 text-right text-muted tabular">{fmtRatio(k, p[k], lang)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
