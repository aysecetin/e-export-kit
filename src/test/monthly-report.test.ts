import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { STORE_METRICS, type MetricRow } from "@/data/storeMetrics";
import { kpis, sumRows } from "@/lib/metrics";
import { buildMonthlyReport } from "@/lib/monthly-report";
import { recommendationText, renderMonthlyReportPdf } from "@/lib/report-pdf";

const report = buildMonthlyReport(STORE_METRICS);

describe("monthly report numbers", () => {
  it("covers the last 4 weeks and recomputes KPIs from summed counts", () => {
    expect(report.periodWeeks).toEqual([9, 10, 11, 12]);
    expect(report.from).toBe("2026-11-09");
    expect(report.to).toBe("2026-12-06");
    const rows = STORE_METRICS.filter((r) => r.week >= 9);
    expect(report.totals).toEqual(sumRows(rows));
    expect(report.kpis).toEqual(kpis(sumRows(rows)));
  });

  it("change is relative to the previous 4 weeks", () => {
    const prev = sumRows(STORE_METRICS.filter((r) => r.week >= 5 && r.week <= 8));
    expect(report.change.revenue).toBeCloseTo(report.totals.revenue / prev.revenue - 1, 10);
  });

  it("change is null when there is no earlier period", () => {
    const short = buildMonthlyReport(STORE_METRICS.filter((r) => r.week >= 9));
    expect(short.change.revenue).toBeNull();
    expect(short.recommendations[2].code).toBe("growBest");
  });

  it("names the strongest and weakest product by revenue", () => {
    expect(report.best.productId).toBe("hotel-set");
    expect(report.worst.productId).toBe("baby-hooded");
  });
});

describe("recommendations", () => {
  it("gives exactly 3, each tied to the data", () => {
    const [r1, r2, r3] = report.recommendations;
    expect(r1).toMatchObject({ code: "fixWeak", productId: "baby-hooded", step: "inquiryRate" });
    expect(r2).toMatchObject({ code: "shiftBudget", from: "baby-hooded", to: "hotel-set" });
    expect(r3.code).toBe("metricDrop");
    if (r3.code === "metricDrop") expect(r3.change).toBeLessThan(0);
  });

  it("recommends growth when no funnel rate fell", () => {
    // Same data for both periods → no change → no drop.
    const flat: MetricRow[] = [...STORE_METRICS.filter((r) => r.week >= 9).map((r) => ({ ...r, week: r.week - 4 })), ...STORE_METRICS.filter((r) => r.week >= 9)];
    expect(buildMonthlyReport(flat).recommendations[2].code).toBe("growBest");
  });

  it("reads well in both languages with no leftover {variables}", () => {
    for (const lang of ["en", "tr"] as const)
      for (const r of report.recommendations) {
        const s = recommendationText(r, lang);
        expect(s).not.toMatch(/\{\w+\}/);
        expect(s.length).toBeGreaterThan(30);
      }
    expect(recommendationText(report.recommendations[1], "tr")).toContain("Otel Tipi Beyaz Havlu Seti");
  });
});

describe("PDF", () => {
  it("renders one A4 page in Turkish with the embedded font", async () => {
    const font = readFileSync("public/fonts/Geist-Regular.ttf").toString("base64");
    const doc = await renderMonthlyReportPdf(report, "tr", font);
    expect(doc.getNumberOfPages()).toBe(1);
    expect(doc.getFontList()).toHaveProperty("Geist");
  });
});
