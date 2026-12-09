/**
 * Alibaba listing rules as pure checks. Used live while the user edits.
 */

export interface ListingDraft {
  title: string;
  keywords: string[];
  bullets: string[];
  description: string;
}

export const TITLE_MAX = 128;
/** The main keyword should appear within this many characters of the title start. */
export const KEYWORD_EARLY_CHARS = 60;

export type RuleId =
  | "titleLength"
  | "keywordInTitle"
  | "keywordCount"
  | "noDuplicateKeywords"
  | "noTitleStuffing"
  | "unitAndMoq"
  | "bullets";

export interface RuleResult {
  id: RuleId;
  pass: boolean;
}

const STOPWORDS = new Set([
  "and", "for", "with", "the", "of", "in", "to", "a", "an", "&", "x", "cm", "gsm",
  // Arabic: and / with / from / in / on / for
  "و", "مع", "من", "في", "على", "لل",
]);

/** Same word for the stuffing check: towel/towels, منشفة/المنشفة. */
function stem(word: string): string {
  if (/^\p{Script=Arabic}+$/u.test(word)) return word.length > 4 ? word.replace(/^ال/, "") : word;
  return word.replace(/s$/, "");
}

export function normalize(s: string): string {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

export function cleanList(items: string[]): string[] {
  return items.map((s) => s.trim()).filter(Boolean);
}

export function titleLengthOk(title: string): boolean {
  const len = title.trim().length;
  return len > 0 && len <= TITLE_MAX;
}

export function keywordInTitle(title: string, keyword: string): boolean {
  const k = normalize(keyword);
  if (!k) return false;
  const idx = normalize(title).indexOf(k);
  return idx >= 0 && idx < KEYWORD_EARLY_CHARS;
}

export function duplicateKeywords(keywords: string[]): string[] {
  const seen = new Set<string>();
  const dups = new Set<string>();
  for (const k of cleanList(keywords).map(normalize)) {
    if (seen.has(k)) dups.add(k);
    seen.add(k);
  }
  return [...dups];
}

/** Content words that appear more than once in the title (keyword stuffing). */
export function repeatedTitleWords(title: string): string[] {
  const counts = new Map<string, number>();
  for (const raw of normalize(title).split(/[^\p{L}\p{N}%]+/u)) {
    const w = stem(raw);
    if (w.length < 3 || STOPWORDS.has(w) || /^\d+$/.test(w)) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return [...counts].filter(([, n]) => n > 1).map(([w]) => w);
}

const MOQ_RE = /\b(moq|minimum order)\b/i;
const QTY_UNIT_RE = /\d[\d,.]*\s*(pcs|pieces|sets|units)\b/i;

export function statesUnitAndMoq(draft: ListingDraft): boolean {
  const text = [...draft.bullets, draft.description].join("\n");
  return MOQ_RE.test(text) && QTY_UNIT_RE.test(text);
}

export function checkListing(draft: ListingDraft, primaryKeyword?: string): RuleResult[] {
  const keywords = cleanList(draft.keywords);
  const main = primaryKeyword ?? keywords[0] ?? "";
  return [
    { id: "titleLength", pass: titleLengthOk(draft.title) },
    { id: "keywordInTitle", pass: keywordInTitle(draft.title, main) },
    { id: "keywordCount", pass: keywords.length === 10 },
    { id: "noDuplicateKeywords", pass: keywords.length > 0 && duplicateKeywords(keywords).length === 0 },
    { id: "noTitleStuffing", pass: draft.title.trim().length > 0 && repeatedTitleWords(draft.title).length === 0 },
    { id: "unitAndMoq", pass: statesUnitAndMoq(draft) },
    { id: "bullets", pass: cleanList(draft.bullets).length >= 5 },
  ];
}

export function listingToText(d: ListingDraft, lang: "en" | "ar" = "en"): string {
  return [
    d.title,
    "",
    (lang === "ar" ? "الكلمات المفتاحية: " : "Keywords: ") + cleanList(d.keywords).join(lang === "ar" ? "، " : ", "),
    "",
    ...cleanList(d.bullets).map((b) => `• ${b}`),
    "",
    d.description.trim(),
  ].join("\n");
}
