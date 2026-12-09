import { describe, expect, it } from "vitest";
import { getProduct } from "@/data/catalog";
import { RFQS, defaultNamedPlace } from "@/data/rfqs";
import { calculateQuote } from "@/lib/pricing";
import {
  OUT_LANGS,
  TEMPLATES,
  TEMPLATE_IDS,
  TEMPLATE_VARS,
  fillTemplate,
  personalize,
  renderTemplate,
  templateVarsUsed,
  unfilledVars,
  type OutLang,
} from "@/lib/templates";

const ctxFor = (rfqIndex: number, lang: OutLang) => {
  const rfq = RFQS[rfqIndex];
  const product = getProduct(rfq.productId);
  const quote = calculateQuote({ quantity: rfq.quantity, exwUnitPrice: product.exwUsd, incoterm: rfq.incoterm, ...rfq.logistics });
  return { rfq, product, quote, namedPlace: defaultNamedPlace(rfq.incoterm, rfq), payment: "tt" as const, validityDays: 30, lang };
};

describe("fillTemplate", () => {
  it("replaces known variables and keeps unknown ones visible", () => {
    expect(fillTemplate("Dear {buyer}, {product} x {qty}", { buyer: "Ms. Vogel", product: "Towel" })).toBe("Dear Ms. Vogel, Towel x {qty}");
    expect(unfilledVars("Dear {buyer}, see {qty}")).toEqual(["buyer", "qty"]);
    expect(unfilledVars("No variables here")).toEqual([]);
  });
});

describe("template library", () => {
  it("has all 4 templates in English and Arabic", () => {
    for (const lang of OUT_LANGS) for (const id of TEMPLATE_IDS) expect(TEMPLATES[lang][id].length).toBeGreaterThan(100);
  });

  it("uses only variables the app knows how to fill", () => {
    const known = new Set<string>(TEMPLATE_VARS);
    for (const lang of OUT_LANGS) for (const id of TEMPLATE_IDS) for (const v of templateVarsUsed(TEMPLATES[lang][id])) expect(known.has(v), `${lang}/${id}: {${v}}`).toBe(true);
  });

  it("English and Arabic versions use the same variables", () => {
    for (const id of TEMPLATE_IDS) expect(templateVarsUsed(TEMPLATES.ar[id]).sort()).toEqual(templateVarsUsed(TEMPLATES.en[id]).sort());
  });

  it("every inquiry × template × language fills completely", () => {
    RFQS.forEach((_, i) => {
      for (const lang of OUT_LANGS)
        for (const id of TEMPLATE_IDS) {
          const text = renderTemplate(id, ctxFor(i, lang));
          expect(unfilledVars(text), `${RFQS[i].id}/${id}/${lang}`).toEqual([]);
        }
    });
  });
});

describe("filled values come from the calculator", () => {
  it("first reply shows the calculated unit price, total and named place", () => {
    const ctx = ctxFor(0, "en");
    const text = renderTemplate("first-reply", ctx);
    expect(text).toContain(`$${ctx.quote.unitPrice.toFixed(2)}`);
    expect(text).toContain("CIF Hamburg port");
    expect(text).toContain("Dear Ms. Vogel,");
    expect(text).toContain("1. Do you need a specific dobby border");
  });

  it("Arabic reply keeps the same numbers and uses the Arabic greeting and payment term", () => {
    const ctx = ctxFor(1, "ar");
    const text = renderTemplate("first-reply", ctx);
    expect(text).toContain(`$${ctx.quote.unitPrice.toFixed(2)}`);
    expect(text).toContain("FOB Izmir port");
    expect(text).toContain("السيد عمر حداد");
    expect(text).toContain("تحويل بنكي");
    expect(text).toMatch(/[؀-ۿ]/);
  });
});

describe("personalize (demo mode)", () => {
  it("adds the buyer-specific line after the opening paragraph and changes no number", () => {
    const ctx = ctxFor(3, "en");
    const filled = renderTemplate("first-reply", ctx);
    const out = personalize(filled, ctx.rfq, "en");
    const paras = out.split("\n\n");
    expect(paras[3]).toBe(ctx.rfq.personalNote.en);
    expect(out.replace(`${ctx.rfq.personalNote.en}\n\n`, "")).toBe(filled);
  });
});
