import { describe, expect, it } from "vitest";
import { CATALOG } from "@/data/catalog";
import { SAMPLE_LISTINGS } from "@/data/listings";
import { SAMPLE_LISTINGS_AR } from "@/data/listings-ar";
import {
  checkListing,
  duplicateKeywords,
  keywordInTitle,
  repeatedTitleWords,
  statesUnitAndMoq,
  titleLengthOk,
  type ListingDraft,
} from "@/lib/listing";

const good: ListingDraft = {
  title: "Cotton Bath Towel 70x140 cm 550 GSM, Custom Logo, Made in Turkey",
  keywords: ["cotton bath towel", "a", "b", "c", "d", "e", "f", "g", "h", "i"],
  bullets: ["one", "two", "three", "four", "MOQ 500 pcs per design"],
  description: "Short description.",
};
const rule = (d: ListingDraft, id: string, kw?: string) => checkListing(d, kw).find((r) => r.id === id)!.pass;

describe("title length", () => {
  it("passes at 128 and fails at 129 or empty", () => {
    expect(titleLengthOk("x".repeat(128))).toBe(true);
    expect(titleLengthOk("x".repeat(129))).toBe(false);
    expect(titleLengthOk("   ")).toBe(false);
  });
});

describe("main keyword in title", () => {
  it("is case-insensitive and must be near the start", () => {
    expect(keywordInTitle("COTTON BATH TOWEL white", "cotton bath towel")).toBe(true);
    expect(keywordInTitle(`${"Premium luxury soft heavy absorbent quick dry hotel quality "}cotton bath towel`, "cotton bath towel")).toBe(false);
    expect(keywordInTitle("Bath towel", "")).toBe(false);
  });
});

describe("keywords", () => {
  it("needs exactly 10", () => {
    expect(rule(good, "keywordCount")).toBe(true);
    expect(rule({ ...good, keywords: good.keywords.slice(0, 9) }, "keywordCount")).toBe(false);
  });

  it("ignores blank lines when counting", () => {
    expect(rule({ ...good, keywords: [...good.keywords, "", "  "] }, "keywordCount")).toBe(true);
  });

  it("detects duplicates regardless of case and spacing", () => {
    expect(duplicateKeywords(["Hotel Towel", "hotel  towel", "spa robe"])).toEqual(["hotel towel"]);
    expect(rule({ ...good, keywords: [...good.keywords.slice(0, 9), "COTTON bath towel"] }, "noDuplicateKeywords")).toBe(false);
  });
});

describe("title stuffing", () => {
  it("flags a word used twice (singular and plural count as one)", () => {
    expect(repeatedTitleWords("Bath Towel Set, Towels for Hotel")).toEqual(["towel"]);
    expect(repeatedTitleWords("Cotton Bath Towel 70x140 cm for Hotels and Spa")).toEqual([]);
  });
});

describe("unit and MOQ", () => {
  it("needs both an MOQ mention and a quantity with a unit", () => {
    expect(statesUnitAndMoq(good)).toBe(true);
    expect(statesUnitAndMoq({ ...good, bullets: ["MOQ available"] })).toBe(false);
    expect(statesUnitAndMoq({ ...good, bullets: ["500 pcs"], description: "" })).toBe(false);
    expect(statesUnitAndMoq({ ...good, bullets: [], description: "Minimum order 300 sets." })).toBe(true);
  });
});

describe("bullets", () => {
  it("needs at least 5 non-empty bullets", () => {
    expect(rule(good, "bullets")).toBe(true);
    expect(rule({ ...good, bullets: ["a", "b", "", "c", "MOQ 5 pcs"] }, "bullets")).toBe(false);
  });
});

describe("prepared sample listings", () => {
  it("every product has a sample that passes all rules", () => {
    for (const p of CATALOG) {
      const failed = checkListing(SAMPLE_LISTINGS[p.id], p.primaryKeyword).filter((r) => !r.pass);
      expect(failed, `${p.id}: ${failed.map((f) => f.id).join(", ")}`).toEqual([]);
    }
  });
});

describe("Arabic listings", () => {
  it("every Arabic sample listing passes all rules with its Arabic main keyword", () => {
    for (const p of CATALOG) {
      const failed = checkListing(SAMPLE_LISTINGS_AR[p.id], p.primaryKeywordAr).filter((r) => !r.pass);
      expect(failed, p.id).toEqual([]);
    }
  });

  it("stuffing check treats منشفة and المنشفة as the same word", () => {
    expect(repeatedTitleWords("منشفة حمام قطنية، المنشفة الفاخرة")).toEqual(["منشفة"]);
    expect(repeatedTitleWords("منشفة حمام قطنية 550 غرام")).toEqual([]);
  });
});
