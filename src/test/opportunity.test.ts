import { describe, expect, it } from "vitest";
import { getProduct } from "@/data/catalog";
import { RFQS, type BuyerSignals, type RfqDetails } from "@/data/rfqs";
import {
  DEFAULT_MARKET_FIT,
  WEIGHTS,
  buyerPoints,
  detailPoints,
  freshnessPoints,
  hoursBetween,
  quantityPoints,
  rankByScore,
  scoreRfq,
  scoreTier,
  type ScoreInput,
} from "@/lib/opportunity";

const allBuyer: BuyerSignals = { company: true, contactName: true, businessType: true, website: true };
const noBuyer: BuyerSignals = { company: false, contactName: false, businessType: false, website: false };
const allDetails: RfqDetails = { quantity: true, specs: true, destination: true, incoterm: true, timeline: true, payment: true };
const noDetails: RfqDetails = { quantity: false, specs: false, destination: false, incoterm: false, timeline: false, payment: false };

const input = (over: Partial<ScoreInput> = {}): ScoreInput => ({
  quantity: 1000,
  moq: 500,
  countryCode: "DE",
  buyerSignals: allBuyer,
  details: allDetails,
  receivedAt: "2026-12-09T10:00:00Z",
  ...over,
});
const NOW = "2026-12-09T14:00:00Z";

describe("weights", () => {
  it("add up to 100 and a perfect inquiry scores exactly 100", () => {
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100);
    expect(scoreRfq(input({ quantity: 4000 }), NOW).total).toBe(100);
  });

  it("an empty, old, off-market inquiry scores low", () => {
    const s = scoreRfq(input({ quantity: 10, countryCode: "ZZ", buyerSignals: noBuyer, details: noDetails, receivedAt: "2026-11-01T00:00:00Z" }), NOW);
    expect(s.total).toBeLessThan(15);
    expect(s.parts.market).toBe(DEFAULT_MARKET_FIT);
  });
});

describe("quantity vs MOQ", () => {
  it("gives half the points at MOQ and full at 8× MOQ", () => {
    expect(quantityPoints(500, 500)).toBe(15);
    expect(quantityPoints(4000, 500)).toBe(30);
    expect(quantityPoints(40000, 500)).toBe(30);
  });

  it("penalises orders below MOQ and never goes negative", () => {
    expect(quantityPoints(250, 500)).toBe(8);
    expect(quantityPoints(0, 500)).toBe(0);
    expect(quantityPoints(100, 0)).toBe(0);
  });

  it("never decreases as quantity grows", () => {
    let prev = -1;
    for (let q = 0; q <= 5000; q += 50) {
      const p = quantityPoints(q, 500);
      expect(p).toBeGreaterThanOrEqual(prev);
      prev = p;
    }
  });
});

describe("buyer, details, freshness", () => {
  it("count each signal once", () => {
    expect(buyerPoints(allBuyer)).toBe(WEIGHTS.buyer);
    expect(buyerPoints(noBuyer)).toBe(0);
    expect(detailPoints(allDetails)).toBe(WEIGHTS.details);
    expect(detailPoints({ ...noDetails, quantity: true, specs: true })).toBe(8);
  });

  it("freshness drops by tier", () => {
    expect(freshnessPoints(0)).toBe(15);
    expect(freshnessPoints(24)).toBe(15);
    expect(freshnessPoints(30)).toBe(11);
    expect(freshnessPoints(60)).toBe(7);
    expect(freshnessPoints(100)).toBe(3);
    expect(freshnessPoints(200)).toBe(0);
  });

  it("hoursBetween is never negative and handles bad dates", () => {
    expect(hoursBetween("2026-12-09T10:00:00Z", NOW)).toBe(4);
    expect(hoursBetween(NOW, "2026-12-09T10:00:00Z")).toBe(0);
    expect(hoursBetween("not a date", NOW)).toBe(0);
  });
});

describe("sample inbox", () => {
  const scored = (id: string) => {
    const r = RFQS.find((x) => x.id === id)!;
    return scoreRfq({ ...r, moq: getProduct(r.productId).moq });
  };

  it("ranks the complete Saudi hotel RFQ first and the vague boutique request last", () => {
    const ranked = rankByScore(RFQS, (r) => scoreRfq({ ...r, moq: getProduct(r.productId).moq }));
    expect(ranked[0].id).toBe("sa-hotel");
    expect(ranked[ranked.length - 1].id).toBe("fr-boutique");
    expect(scoreTier(scored("fr-boutique").total)).toBe("low");
  });

  it("every part stays within its weight", () => {
    for (const r of RFQS) {
      const s = scored(r.id);
      for (const [k, v] of Object.entries(s.parts)) expect(v).toBeLessThanOrEqual(WEIGHTS[k as keyof typeof WEIGHTS]);
      expect(s.total).toBeGreaterThanOrEqual(0);
      expect(s.total).toBeLessThanOrEqual(100);
    }
  });
});
