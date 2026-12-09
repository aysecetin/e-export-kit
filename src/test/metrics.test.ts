import { describe, expect, it } from "vitest";
import { CATALOG } from "@/data/catalog";
import { STORE_METRICS, WEEKS, generateStoreMetrics, type MetricRow } from "@/data/storeMetrics";
import { buildWorkbookData } from "@/lib/excel";
import {
  bestAndWorst,
  consistencyErrors,
  kpis,
  periodChange,
  productTotals,
  safeDiv,
  sumRows,
  weakestStep,
  weeklyTotals,
} from "@/lib/metrics";

const row = (over: Partial<MetricRow>): MetricRow => ({
  week: 1,
  weekStart: "2026-09-14",
  productId: "x",
  impressions: 1000,
  clicks: 50,
  inquiries: 5,
  orders: 1,
  revenue: 3000,
  adSpend: 100,
  ...over,
});

describe("KPI ratios", () => {
  it("compute CTR, inquiry rate, order rate and ROAS from counts", () => {
    const k = kpis(sumRows([row({})]));
    expect(k.ctr).toBe(0.05);
    expect(k.inquiryRate).toBe(0.1);
    expect(k.orderRate).toBe(0.2);
    expect(k.roas).toBe(30);
  });

  it("are recomputed from summed counts, not averaged", () => {
    const k = kpis(sumRows([row({ impressions: 100, clicks: 10 }), row({ impressions: 900, clicks: 10 })]));
    expect(k.ctr).toBe(0.02); // 20/1000, not mean(10%, 1.1%)
  });

  it("return 0 instead of NaN/Infinity on empty data", () => {
    const k = kpis(sumRows([]));
    expect(k).toEqual({ ctr: 0, inquiryRate: 0, orderRate: 0, roas: 0 });
    expect(safeDiv(5, 0)).toBe(0);
  });
});

describe("sample store data", () => {
  it("has 12 weeks × 6 products and is deterministic", () => {
    expect(STORE_METRICS).toHaveLength(WEEKS * CATALOG.length);
    expect(generateStoreMetrics()).toEqual(STORE_METRICS);
  });

  it("is consistent: clicks ≤ impressions, inquiries ≤ clicks, orders ≤ inquiries", () => {
    expect(consistencyErrors(STORE_METRICS)).toEqual([]);
  });

  it("stays consistent for other seeds too", () => {
    for (const seed of [1, 42, 999, 123456]) expect(consistencyErrors(generateStoreMetrics(seed))).toEqual([]);
  });

  it("consistency check catches broken rows", () => {
    expect(consistencyErrors([row({ clicks: 2000 })])).toHaveLength(1);
    expect(consistencyErrors([row({ orders: 0, revenue: 10 })])).toHaveLength(1);
  });
});

describe("aggregations", () => {
  it("weekly and product totals both add up to the grand total", () => {
    const all = sumRows(STORE_METRICS);
    const w = weeklyTotals(STORE_METRICS);
    expect(w).toHaveLength(WEEKS);
    expect(w.reduce((s, x) => s + x.revenue, 0)).toBe(all.revenue);
    const p = productTotals(STORE_METRICS);
    expect(p.reduce((s, x) => s + x.inquiries, 0)).toBe(all.inquiries);
    expect(p.reduce((s, x) => s + x.revenueShare, 0)).toBeCloseTo(1, 10);
  });

  it("period change compares last 4 weeks with the 4 before", () => {
    const rows = [1, 2, 3, 4, 5, 6, 7, 8].map((week) => row({ week, revenue: week <= 4 ? 100 : 150 }));
    expect(periodChange(rows, (t) => t.revenue)).toBeCloseTo(0.5);
    expect(periodChange(rows.slice(0, 5), (t) => t.revenue)).toBeNull();
  });

  it("best and weakest product by revenue, with the weak funnel step", () => {
    const p = productTotals(STORE_METRICS);
    const bw = bestAndWorst(p)!;
    expect(bw.best.productId).toBe("hotel-set");
    expect(bw.worst.productId).toBe("baby-hooded");
    expect(weakestStep(bw.worst, kpis(sumRows(STORE_METRICS)))).toBe("inquiryRate");
  });
});

describe("Excel export data", () => {
  it("has formula cells whose cached values match the KPIs", () => {
    const { weekly, products } = buildWorkbookData(STORE_METRICS);
    expect(weekly).toHaveLength(1 + WEEKS + 1); // header + weeks + total
    const total = weekly[weekly.length - 1];
    const ctr = total[8] as { f: string; v: number };
    expect(ctr.f).toBe(`IF(C${WEEKS + 2}=0,0,D${WEEKS + 2}/C${WEEKS + 2})`);
    expect(ctr.v).toBeCloseTo(kpis(sumRows(STORE_METRICS)).ctr, 12);
    expect(products).toHaveLength(1 + CATALOG.length);
  });
});
