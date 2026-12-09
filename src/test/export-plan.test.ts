import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  CANDIDATES,
  DEFAULT_PLAN_INPUT,
  GOALS,
  PRODUCT_GROUPS,
  buildExportPlan,
  dailyAdBudget,
  pickMarkets,
  planSummary,
  scoreMarket,
  type ExportPlanInput,
} from "@/lib/export-plan";
import { renderExportPlanPdf } from "@/lib/plan-pdf";

const input = (over: Partial<ExportPlanInput> = {}): ExportPlanInput => ({ ...DEFAULT_PLAN_INPUT, ...over });

describe("market picks", () => {
  it("returns 3 markets and never re-recommends a country already exported to", () => {
    const { picks, active } = pickMarkets(input({ currentCountries: ["DE", "AE"] }));
    expect(picks).toHaveLength(3);
    expect(picks.map((m) => m.code)).not.toContain("DE");
    expect(picks.map((m) => m.code)).not.toContain("AE");
    expect(active.map((m) => m.code).sort()).toEqual(["AE", "DE"]);
  });

  it("is sorted by score", () => {
    const { picks } = pickMarkets(input({ currentCountries: [] }));
    for (let i = 1; i < picks.length; i++) expect(picks[i - 1].score).toBeGreaterThanOrEqual(picks[i].score);
  });

  it("hotel projects lead to Gulf and German hotel buyers", () => {
    const { picks } = pickMarkets(input({ productGroup: "hotel-linen", goal: "hotel-projects", currentCountries: [] }));
    expect(picks.map((m) => m.code).sort()).toEqual(["AE", "DE", "SA"]);
  });

  it("a missing OEKO-TEX certificate lowers EU markets and says why", () => {
    const de = CANDIDATES.find((c) => c.code === "DE")!;
    const withCert = scoreMarket(de, input({ certificates: ["oeko-tex"] }));
    const without = scoreMarket(de, input({ certificates: [] }));
    expect(withCert.score - without.score).toBe(7);
    expect(without.reasons.some((r) => r.en.includes("OEKO-TEX"))).toBe(true);
  });

  it("low capacity is penalised", () => {
    const us = CANDIDATES.find((c) => c.code === "US")!;
    expect(scoreMarket(us, input({ capacity: 2000 })).score).toBeLessThan(scoreMarket(us, input({ capacity: 20000 })).score);
  });
});

describe("plan", () => {
  it("works for every product group and goal", () => {
    for (const productGroup of PRODUCT_GROUPS)
      for (const goal of GOALS) {
        const p = buildExportPlan(input({ productGroup, goal }));
        expect(p.markets).toHaveLength(3);
        expect(p.listings).toHaveLength(5);
        expect(new Set(p.listings.map((l) => l.productId)).size).toBe(5);
        expect(p.roadmap.map((w) => w.week)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
        expect(p.ads.keywords).toHaveLength(6);
      }
  });

  it("leads with the product that matches the group", () => {
    expect(buildExportPlan(input({ productGroup: "bathrobes" })).listings[0].productId).toBe("shawl-robe");
    expect(buildExportPlan(input({ productGroup: "baby" })).listings[0].productId).toBe("baby-hooded");
  });

  it("adds Arabic keywords and an Arabic week only when a Gulf market is picked", () => {
    const gulf = buildExportPlan(input({ productGroup: "hotel-linen", goal: "hotel-projects", currentCountries: [] }));
    expect(gulf.needsArabic).toBe(true);
    expect(gulf.listings[0].keywordAr).toBeTruthy();
    expect(gulf.roadmap[2].task.en).toContain("Arabic");
    const eu = buildExportPlan(input({ productGroup: "beach-towels", goal: "private-label", currentCountries: ["AE", "SA"] }));
    expect(eu.needsArabic).toBe(false);
    expect(eu.listings[0].keywordAr).toBeNull();
  });

  it("puts the OEKO-TEX application on the roadmap when EU markets are picked without it", () => {
    const p = buildExportPlan(input({ certificates: [], currentCountries: ["AE", "SA", "US"] }));
    expect(p.missingEuCert).toBe(true);
    expect(p.roadmap[4].task.en).toContain("OEKO-TEX");
  });

  it("ad budget grows with capacity", () => {
    expect(dailyAdBudget(3000)).toBe(10);
    expect(dailyAdBudget(12000)).toBe(20);
    expect(dailyAdBudget(40000)).toBe(30);
  });

  it("summary names the first market in both languages and flags sample data", () => {
    const p = buildExportPlan(input());
    expect(planSummary(p, "en")).toContain(p.markets[0].name.en);
    expect(planSummary(p, "tr")).toContain(p.markets[0].name.tr);
    expect(planSummary(p, "en")).toMatch(/sample estimates/);
  });
});

describe("PDF", () => {
  it("renders the plan on one A4 page in both languages", async () => {
    const font = readFileSync("public/fonts/Geist-Regular.ttf").toString("base64");
    const plan = buildExportPlan(input());
    for (const lang of ["tr", "en"] as const) {
      const doc = await renderExportPlanPdf(plan, planSummary(plan, lang), lang, font);
      expect(doc.getNumberOfPages()).toBe(1);
    }
  });
});
