import { beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/ai/route";
import { getProduct } from "@/data/catalog";
import { MARKETS } from "@/data/markets";
import { mockMarketAdvice } from "@/lib/ai/mocks";
import { checkListing } from "@/lib/listing";

const post = (body: unknown) =>
  POST(new Request("http://test/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));

const quote = {
  quantity: 2000,
  exwUnitPrice: 7.2,
  incoterm: "CIF",
  exportClearance: 150,
  inlandTransport: 420,
  originPortCharges: 280,
  freight: 1450,
  insuranceRate: 0.003,
  destinationDelivery: 0,
};

describe("/api/ai without an API key (demo mode)", () => {
  beforeEach(() => {
    delete process.env.ANTHROPIC_API_KEY;
  });

  it("returns a sample RFQ reply that uses the server-computed price", async () => {
    const res = await post({ task: "rfq-reply", rfqId: "de-hotel", namedPlace: "Hamburg port", payment: "tt", quote });
    const json = await res.json();
    expect(json.mode).toBe("demo");
    expect(json.text).toContain("$8.38"); // 16,755.11 / 2000
    expect(json.text).toContain("T/T 30% advance");
  });

  it("fills the chosen template in Arabic and adds the buyer-specific line", async () => {
    const res = await post({ task: "rfq-reply", rfqId: "de-hotel", namedPlace: "Hamburg port", payment: "tt", quote, templateId: "sample-offer", outLang: "ar", validityDays: 45 });
    const json = await res.json();
    expect(json.mode).toBe("demo");
    expect(json.text).toContain("$8.38");
    expect(json.text).toContain("45 يومًا");
    expect(json.text).toMatch(/السيدة فوغل/);
    expect(json.text).not.toMatch(/\{\w+\}/);
  });

  it("rejects an unknown template", async () => {
    const res = await post({ task: "rfq-reply", rfqId: "de-hotel", namedPlace: "x", payment: "tt", quote, templateId: "nope" });
    expect(res.status).toBe(400);
  });

  it("returns an Arabic sample listing that passes the checklist", async () => {
    const res = await post({ task: "listing", productId: "shawl-robe", brief: "...", outLang: "ar" });
    const json = await res.json();
    expect(json.listing.title.startsWith(getProduct("shawl-robe").primaryKeywordAr)).toBe(true);
    expect(checkListing(json.listing, getProduct("shawl-robe").primaryKeywordAr).every((r) => r.pass)).toBe(true);
  });

  it("returns a demo analyst note for the export plan", async () => {
    const input = { company: "Test Tekstil", productGroup: "hotel-linen", capacity: 9000, currentCountries: [], certificates: [], goal: "hotel-projects" };
    const res = await post({ task: "export-plan", lang: "tr", input });
    const json = await res.json();
    expect(json.mode).toBe("demo");
    expect(json.text).toContain("Test Tekstil");
    expect(json.text).toContain("örnek tahmin");
    const bad = await post({ task: "export-plan", lang: "tr", input: { ...input, goal: "world-domination" } });
    expect(bad.status).toBe(400);
  });

  it("returns a sample listing that passes the checklist", async () => {
    const res = await post({ task: "listing", productId: "peshtemal", brief: "..." });
    const json = await res.json();
    expect(json.mode).toBe("demo");
    expect(checkListing(json.listing, getProduct("peshtemal").primaryKeyword).every((r) => r.pass)).toBe(true);
  });

  it("returns market advice in the requested language", async () => {
    const tr = await (await post({ task: "market", productId: "hotel-set", lang: "tr" })).json();
    expect(tr.text).toMatch(/Önerilen ilk pazar/);
    const en = await (await post({ task: "market", productId: "hotel-set", lang: "en" })).json();
    expect(en.text).toMatch(/Suggested first market/);
  });

  it("rejects invalid input with 400 and unknown ids with 404", async () => {
    expect((await post({ task: "rfq-reply", rfqId: "de-hotel" })).status).toBe(400);
    expect((await post({ task: "nope" })).status).toBe(400);
    expect((await post({ task: "market", productId: "missing", lang: "en" })).status).toBe(404);
  });
});

describe("market snapshot data", () => {
  it("has 4 markets, each fitting at least one product", () => {
    expect(MARKETS).toHaveLength(4);
    for (const m of MARKETS) expect(m.fit.length).toBeGreaterThan(0);
  });

  it("suggests a market that lists the product as a fit", () => {
    for (const id of ["hotel-set", "peshtemal", "baby-hooded"]) {
      const text = mockMarketAdvice(getProduct(id), "en");
      const top = MARKETS.find((m) => m.fit.includes(id))!;
      expect(text).toContain(top.name.en);
      expect(text).toMatch(/sample notes/);
    }
  });
});
