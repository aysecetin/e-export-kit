import { describe, expect, it } from "vitest";
import { getProduct } from "@/data/catalog";
import { RFQS, defaultNamedPlace } from "@/data/rfqs";
import { mockRfqReply } from "@/lib/ai/mocks";
import { PAYMENT_EN } from "@/lib/payment";
import { calculateQuote, INCOTERMS } from "@/lib/pricing";
import { addDays, buildProforma, rowsTotal, toPdfText } from "@/lib/proforma";

describe("proforma", () => {
  for (const rfq of RFQS) {
    for (const incoterm of INCOTERMS) {
      it(`${rfq.id} ${incoterm}: rows add up to the quote total`, () => {
        const product = getProduct(rfq.productId);
        const quote = calculateQuote({ quantity: rfq.quantity, exwUnitPrice: product.exwUsd, incoterm, ...rfq.logistics });
        const pi = buildProforma({
          rfq,
          product,
          quote,
          namedPlace: defaultNamedPlace(incoterm, rfq),
          payment: "tt",
          validityDays: 30,
          issueDate: "2026-12-09",
        });
        expect(rowsTotal(pi)).toBe(quote.total);
        expect(pi.incotermLine.startsWith(incoterm)).toBe(true);
      });
    }
  }

  it("validity date crosses month and year", () => {
    expect(addDays("2026-12-09", 30)).toBe("2027-01-08");
  });

  it("PDF text has no Turkish-only letters", () => {
    expect(toPdfText("Şal yaka, İzmir, Denizli · ğ ı")).toBe("Sal yaka, Izmir, Denizli - g i");
  });

  it("demo reply quotes the calculator's price", () => {
    const rfq = RFQS[0];
    const product = getProduct(rfq.productId);
    const quote = calculateQuote({ quantity: rfq.quantity, exwUnitPrice: product.exwUsd, incoterm: "CIF", ...rfq.logistics });
    const text = mockRfqReply(rfq, product, quote, "Hamburg port", PAYMENT_EN.tt);
    expect(text).toContain(`$${quote.unitPrice.toFixed(2)}`);
    expect(text).toContain("CIF Hamburg port");
    expect(text).toContain("MOQ");
  });
});
