/**
 * Store KPIs. Pure functions over raw weekly rows; ratios are always
 * recomputed from summed counts (never averaged), and divide-by-zero gives 0.
 */
import type { MetricRow } from "@/data/storeMetrics";

export type CountKey = "impressions" | "clicks" | "inquiries" | "orders" | "revenue" | "adSpend";
export const COUNT_KEYS: CountKey[] = ["impressions", "clicks", "inquiries", "orders", "revenue", "adSpend"];

export type Totals = Record<CountKey, number>;

export interface Kpis {
  ctr: number; // clicks / impressions
  inquiryRate: number; // inquiries / clicks
  orderRate: number; // orders / inquiries
  roas: number; // revenue / ad spend
}
export type RatioKey = keyof Kpis;

export function safeDiv(a: number, b: number): number {
  return b > 0 && Number.isFinite(a) ? a / b : 0;
}

export function sumRows(rows: MetricRow[]): Totals {
  const t: Totals = { impressions: 0, clicks: 0, inquiries: 0, orders: 0, revenue: 0, adSpend: 0 };
  for (const r of rows) for (const k of COUNT_KEYS) t[k] += r[k];
  return t;
}

export function kpis(t: Totals): Kpis {
  return {
    ctr: safeDiv(t.clicks, t.impressions),
    inquiryRate: safeDiv(t.inquiries, t.clicks),
    orderRate: safeDiv(t.orders, t.inquiries),
    roas: safeDiv(t.revenue, t.adSpend),
  };
}

export interface WeekTotals extends Totals {
  week: number;
  weekStart: string;
}

export function weeklyTotals(rows: MetricRow[]): WeekTotals[] {
  const byWeek = new Map<number, MetricRow[]>();
  for (const r of rows) byWeek.set(r.week, [...(byWeek.get(r.week) ?? []), r]);
  return [...byWeek.entries()]
    .sort(([a], [b]) => a - b)
    .map(([week, rs]) => ({ week, weekStart: rs[0].weekStart, ...sumRows(rs) }));
}

export interface ProductTotals extends Totals, Kpis {
  productId: string;
  revenueShare: number;
}

export function productTotals(rows: MetricRow[]): ProductTotals[] {
  const ids = [...new Set(rows.map((r) => r.productId))];
  const all = sumRows(rows);
  return ids.map((productId) => {
    const t = sumRows(rows.filter((r) => r.productId === productId));
    return { productId, ...t, ...kpis(t), revenueShare: safeDiv(t.revenue, all.revenue) };
  });
}

/** Relative change of the last `n` weeks vs the `n` weeks before. */
export function periodChange(rows: MetricRow[], pick: (t: Totals) => number, n = 4): number | null {
  const weeks = [...new Set(rows.map((r) => r.week))].sort((a, b) => a - b);
  if (weeks.length < 2 * n) return null;
  const last = new Set(weeks.slice(-n));
  const prev = new Set(weeks.slice(-2 * n, -n));
  const a = pick(sumRows(rows.filter((r) => last.has(r.week))));
  const b = pick(sumRows(rows.filter((r) => prev.has(r.week))));
  return b > 0 ? a / b - 1 : null;
}

/** Best = highest revenue; weakest = lowest revenue. */
export function bestAndWorst(products: ProductTotals[]): { best: ProductTotals; worst: ProductTotals } | null {
  if (products.length < 2) return null;
  const sorted = [...products].sort((a, b) => b.revenue - a.revenue);
  return { best: sorted[0], worst: sorted[sorted.length - 1] };
}

/** The funnel step where a product falls furthest below the store average. */
export function weakestStep(p: Kpis, store: Kpis): "ctr" | "inquiryRate" | "orderRate" {
  const steps = ["ctr", "inquiryRate", "orderRate"] as const;
  return steps.reduce((worst, s) => (safeDiv(p[s], store[s]) < safeDiv(p[worst], store[worst]) ? s : worst), steps[0] as (typeof steps)[number]);
}

/** Rows that break funnel logic. Empty array = data is consistent. */
export function consistencyErrors(rows: MetricRow[]): string[] {
  const errs: string[] = [];
  for (const r of rows) {
    const id = `w${r.week}/${r.productId}`;
    if (r.clicks > r.impressions) errs.push(`${id}: clicks > impressions`);
    if (r.inquiries > r.clicks) errs.push(`${id}: inquiries > clicks`);
    if (r.orders > r.inquiries) errs.push(`${id}: orders > inquiries`);
    if (r.orders === 0 && r.revenue > 0) errs.push(`${id}: revenue without orders`);
    for (const k of COUNT_KEYS) if (r[k] < 0 || !Number.isFinite(r[k])) errs.push(`${id}: bad ${k}`);
  }
  return errs;
}
