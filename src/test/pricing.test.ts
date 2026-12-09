import { describe, expect, it } from "vitest";
import {
  INCOTERMS,
  RESPONSIBILITY,
  calculateQuote,
  cartonsNeeded,
  cfrValue,
  insurancePremium,
  round2,
  sellerCostKeys,
  shipmentCbm,
  type Incoterm,
  type QuoteInput,
  type ResponsibilityRow,
} from "@/lib/pricing";

const base: Omit<QuoteInput, "incoterm"> = {
  quantity: 1000,
  exwUnitPrice: 5,
  exportClearance: 150,
  inlandTransport: 400,
  originPortCharges: 250,
  freight: 1500,
  insuranceRate: 0.003,
  destinationDelivery: 500,
};
const q = (incoterm: Incoterm, over: Partial<QuoteInput> = {}) => calculateQuote({ ...base, incoterm, ...over });

describe("calculateQuote by Incoterm", () => {
  it("EXW = goods only", () => {
    const r = q("EXW");
    expect(r.total).toBe(5000);
    expect(r.unitPrice).toBe(5);
    expect(r.lines.map((l) => l.key)).toEqual(["goods"]);
  });

  it("FCA adds export clearance and inland transport", () => {
    const r = q("FCA");
    expect(r.total).toBe(5550);
    expect(r.unitPrice).toBe(5.55);
  });

  it("FOB adds origin port charges", () => {
    const r = q("FOB");
    expect(r.total).toBe(5800);
    expect(r.unitPrice).toBe(5.8);
  });

  it("CFR adds main freight", () => {
    const r = q("CFR");
    expect(r.total).toBe(7300);
    expect(r.unitPrice).toBe(7.3);
  });

  it("CIF adds insurance = (CFR × 1.1) × rate", () => {
    const r = q("CIF");
    const ins = r.lines.find((l) => l.key === "insurance")!.amount;
    expect(ins).toBe(24.09); // 7300 × 1.1 × 0.003
    expect(r.total).toBe(7324.09);
    expect(r.unitPrice).toBe(7.32);
  });

  it("DAP adds destination delivery but no insurance line", () => {
    const r = q("DAP");
    expect(r.total).toBe(7800);
    expect(r.unitPrice).toBe(7.8);
    expect(r.lines.some((l) => l.key === "insurance")).toBe(false);
  });

  it("each term costs at least as much as the one before (EXW ≤ FCA ≤ FOB ≤ CFR ≤ CIF)", () => {
    const totals = (["EXW", "FCA", "FOB", "CFR", "CIF"] as const).map((t) => q(t).total);
    for (let i = 1; i < totals.length; i++) expect(totals[i]).toBeGreaterThanOrEqual(totals[i - 1]);
  });

  it("ignores costs the term does not include", () => {
    expect(q("FOB", { freight: 99999, destinationDelivery: 99999 }).total).toBe(5800);
    expect(q("CIF", { destinationDelivery: 99999 }).total).toBe(7324.09);
  });

  it("line items always add up to the total", () => {
    for (const term of INCOTERMS) {
      const r = q(term, { quantity: 1234, exwUnitPrice: 3.37, freight: 1111.11 });
      expect(round2(r.lines.reduce((s, l) => s + l.amount, 0))).toBe(r.total);
    }
  });

  it("treats negative, NaN and zero inputs safely", () => {
    expect(q("CIF", { quantity: 0 }).unitPrice).toBe(0);
    expect(q("FOB", { exportClearance: -100, inlandTransport: Number.NaN }).total).toBe(5250);
  });
});

describe("pricing helpers", () => {
  it("cfrValue and insurancePremium", () => {
    expect(cfrValue({ ...base, incoterm: "CIF" })).toBe(7300);
    expect(insurancePremium(10000, 0.005)).toBe(55);
    expect(insurancePremium(10000, -1)).toBe(0);
  });

  it("round2 avoids float drift", () => {
    expect(round2(1.005)).toBe(1.01);
    expect(round2(0.1 + 0.2)).toBe(0.3);
  });

  it("cartons round up, volume in m³", () => {
    expect(cartonsNeeded(2000, 12)).toBe(167);
    expect(cartonsNeeded(0, 12)).toBe(0);
    expect(shipmentCbm(167, [60, 40, 40])).toBe(16.03);
  });

  it("seller-paid cost layers match the responsibility matrix", () => {
    for (const term of INCOTERMS) {
      for (const key of sellerCostKeys(term)) {
        if (key === "goods") continue;
        expect(RESPONSIBILITY[term][key as ResponsibilityRow]).toBe("seller");
      }
      expect(RESPONSIBILITY[term].importClearance).toBe("buyer");
    }
  });
});
