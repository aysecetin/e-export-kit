import { describe, expect, it } from "vitest";
import { CATALOG } from "@/data/catalog";
import { RFQS } from "@/data/rfqs";
import { DICTS, fmt } from "@/lib/i18n";

function keys(o: object, prefix = ""): string[] {
  return Object.entries(o).flatMap(([k, v]) =>
    typeof v === "object" && v ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe("i18n", () => {
  it("TR and EN have the same keys", () => {
    expect(keys(DICTS.tr).sort()).toEqual(keys(DICTS.en).sort());
  });

  it("no empty strings", () => {
    for (const lang of ["en", "tr"] as const) {
      const flat = keys(DICTS[lang]).map((k) =>
        k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], DICTS[lang]),
      );
      expect(flat.every((s) => typeof s === "string" && s.trim().length > 0)).toBe(true);
    }
  });

  it("fmt fills placeholders and leaves unknown ones", () => {
    expect(fmt("{a} / {b}", { a: 1 })).toBe("1 / {b}");
  });
});

describe("sample catalog", () => {
  it("has 6 products with unique ids and sane values", () => {
    expect(CATALOG).toHaveLength(6);
    expect(new Set(CATALOG.map((p) => p.id)).size).toBe(6);
    for (const p of CATALOG) {
      expect(p.exwUsd).toBeGreaterThan(0);
      expect(p.moq).toBeGreaterThan(0);
      expect(p.unitsPerCarton).toBeGreaterThan(0);
      expect(p.cartonCm.every((d) => d > 0)).toBe(true);
    }
  });

  it("every RFQ points to a real product; only the vague boutique request is below MOQ", () => {
    expect(RFQS).toHaveLength(5);
    for (const r of RFQS) {
      const p = CATALOG.find((x) => x.id === r.productId);
      expect(p).toBeDefined();
      if (r.id !== "fr-boutique") expect(r.quantity).toBeGreaterThanOrEqual(p!.moq);
    }
  });
});
