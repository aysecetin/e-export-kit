/**
 * Monthly performance report: the last 4 weeks vs the 4 weeks before.
 * Pure: returns numbers and recommendation codes; wording lives in i18n.
 */
import type { MetricRow } from "@/data/storeMetrics";
import {
  bestAndWorst,
  kpis,
  productTotals,
  safeDiv,
  sumRows,
  weakestStep,
  weeklyTotals,
  type Kpis,
  type ProductTotals,
  type Totals,
  type WeekTotals,
} from "@/lib/metrics";

export const REPORT_WEEKS = 4;

export type FunnelStep = "ctr" | "inquiryRate" | "orderRate";

export type Recommendation =
  | { code: "fixWeak"; step: FunnelStep; productId: string; value: number }
  | { code: "shiftBudget"; from: string; to: string; roasFrom: number; roasTo: number }
  | { code: "metricDrop"; step: FunnelStep; change: number }
  | { code: "growBest"; productId: string };

export interface MonthlyReport {
  from: string; // first day of the period (ISO)
  to: string; // last day of the period (ISO)
  totals: Totals;
  kpis: Kpis;
  /** Relative change vs the previous 4 weeks; null when there is no earlier data. */
  change: Record<keyof Totals | keyof Kpis, number | null>;
  weekly: WeekTotals[];
  periodWeeks: number[];
  best: ProductTotals;
  worst: ProductTotals;
  recommendations: [Recommendation, Recommendation, Recommendation];
}

function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const rel = (a: number, b: number): number | null => (b > 0 ? a / b - 1 : null);

export function buildMonthlyReport(rows: MetricRow[], n = REPORT_WEEKS): MonthlyReport {
  const weekly = weeklyTotals(rows);
  if (weekly.length < n) throw new Error(`Need at least ${n} weeks of data`);
  const periodWeeks = weekly.slice(-n).map((w) => w.week);
  const prevWeeks = weekly.slice(-2 * n, -n).map((w) => w.week);

  const cur = rows.filter((r) => periodWeeks.includes(r.week));
  const prev = rows.filter((r) => prevWeeks.includes(r.week));
  const totals = sumRows(cur);
  const k = kpis(totals);
  const pTotals = sumRows(prev);
  const pk = kpis(pTotals);
  const hasPrev = prevWeeks.length === n;

  const change = {} as MonthlyReport["change"];
  for (const key of Object.keys(totals) as (keyof Totals)[]) change[key] = hasPrev ? rel(totals[key], pTotals[key]) : null;
  for (const key of Object.keys(k) as (keyof Kpis)[]) change[key] = hasPrev ? rel(k[key], pk[key]) : null;

  const products = productTotals(cur);
  const bw = bestAndWorst(products);
  if (!bw) throw new Error("Need at least 2 products");
  const { best, worst } = bw;

  // 1) Fix the weakest product at its weakest funnel step.
  const step = weakestStep(worst, k);
  const rec1: Recommendation = { code: "fixWeak", step, productId: worst.productId, value: worst[step] };

  // 2) Move ad budget from the lowest-ROAS product to the highest-ROAS one.
  const byRoas = [...products].filter((p) => p.adSpend > 0).sort((a, b) => b.roas - a.roas);
  const top = byRoas[0] ?? best;
  const low = byRoas[byRoas.length - 1] ?? worst;
  const rec2: Recommendation =
    top.productId !== low.productId
      ? { code: "shiftBudget", from: low.productId, to: top.productId, roasFrom: low.roas, roasTo: top.roas }
      : { code: "growBest", productId: best.productId };

  // 3) React to the store-wide funnel rate that fell most; if none fell, grow the best category.
  const steps: FunnelStep[] = ["ctr", "inquiryRate", "orderRate"];
  const drops = steps
    .map((s) => ({ s, c: change[s] }))
    .filter((x): x is { s: FunnelStep; c: number } => x.c !== null && x.c < 0)
    .sort((a, b) => a.c - b.c);
  const rec3: Recommendation = drops.length
    ? { code: "metricDrop", step: drops[0].s, change: drops[0].c }
    : { code: "growBest", productId: best.productId };

  return {
    from: weekly[weekly.length - n].weekStart,
    to: addDaysIso(weekly[weekly.length - 1].weekStart, 6),
    totals,
    kpis: k,
    change,
    weekly,
    periodWeeks,
    best,
    worst,
    recommendations: [rec1, rec2, rec3],
  };
}

/** Share of revenue the period's best product brings. */
export const bestShare = (r: MonthlyReport) => safeDiv(r.best.revenue, r.totals.revenue);
