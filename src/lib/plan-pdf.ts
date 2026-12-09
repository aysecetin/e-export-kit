/**
 * One-page "export pre-analysis" PDF for the 48h Export Plan. Loaded on demand.
 */
import { COMPANY, getProduct } from "@/data/catalog";
import type { ExportPlan } from "@/lib/export-plan";
import { DICTS, fmt, type Lang } from "@/lib/i18n";
import { PDF_FONT, registerPdfFont } from "@/lib/pdf-font";

type RGB = [number, number, number];
const TEAL: RGB = [13, 115, 119];
const INK: RGB = [17, 24, 39];
const MUTED: RGB = [91, 100, 114];
const LINE: RGB = [228, 231, 235];
const SOFT: RGB = [230, 242, 242];

/** ISO date → "9 Dec 2026" / "9 Ara 2026". */
const longDate = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

/** Emoji flags do not exist in PDF fonts; print the country code instead. */
const countryLabel = (code: string, name: string) => `${name} (${code})`;

export async function renderExportPlanPdf(plan: ExportPlan, note: string, lang: Lang, fontBase64: string, issueDate = "2026-12-09") {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const t = DICTS[lang].plan;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  registerPdfFont(doc, fontBase64);
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 14;
  const CW = W - 2 * M;

  const text = (s: string | string[], x: number, y: number, size: number, color: RGB = INK, opts?: Parameters<typeof doc.text>[3]) => {
    doc.setFontSize(size);
    doc.setTextColor(...color);
    doc.text(s, x, y, opts);
  };
  const wrap = (s: string, width: number, size: number) => {
    doc.setFontSize(size);
    return doc.splitTextToSize(s, width) as string[];
  };
  const section = (label: string, y: number) => text(label.toUpperCase(), M, y, 7.5, TEAL, { charSpace: 0.3 });
  const tableBase = {
    margin: { left: M, right: M },
    styles: { font: PDF_FONT, fontStyle: "normal" as const, fontSize: 7.5, textColor: INK, cellPadding: 1.4, lineColor: LINE, lineWidth: 0.1, valign: "top" as const },
    headStyles: { font: PDF_FONT, fontStyle: "normal" as const, fillColor: SOFT, textColor: TEAL },
    theme: "grid" as const,
  };
  const after = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

  // Header
  doc.setFillColor(...TEAL);
  doc.rect(0, 0, W, 4, "F");
  text(t.pdfTitle, M, 16, 17);
  text(fmt(t.pdfFor, { company: plan.input.company.trim() || COMPANY.name, date: longDate(issueDate, lang) }), M, 22, 9, MUTED);

  // Analyst note
  let y = 29;
  doc.setFillColor(...SOFT);
  // Flag emoji have no glyphs in PDF fonts.
  const noteLines = wrap(note.replace(/\p{Regional_Indicator}{2}\s?/gu, ""), CW - 8, 8.5);
  const noteH = noteLines.length * 3.9 + 8;
  doc.roundedRect(M, y, CW, noteH, 2, 2, "F");
  text(t.noteTitle.toUpperCase(), M + 4, y + 4.8, 7, TEAL, { charSpace: 0.3 });
  text(noteLines, M + 4, y + 9, 8.5, INK, { lineHeightFactor: 1.3 });
  y += noteH + 6;

  // Markets
  section(`${t.marketsTitle} · ${t.sample}`, y);
  autoTable(doc, {
    ...tableBase,
    startY: y + 2,
    head: [["#", lang === "tr" ? "Pazar" : "Market", t.incoterm, t.payment, t.watchOut]],
    body: plan.markets.map((m, i) => [
      String(i + 1),
      `${countryLabel(m.code, m.name[lang])}\n${m.reasons.map((r) => `· ${r[lang]}`).join("\n")}`,
      m.incoterm,
      m.payment[lang],
      m.watchOut[lang],
    ]),
    columnStyles: { 0: { cellWidth: 6 }, 1: { cellWidth: 62 }, 2: { cellWidth: 14 }, 3: { cellWidth: 34 } },
  });
  y = after() + 3;
  if (plan.activeMarkets.length) {
    const lines = wrap(fmt(t.activeNote, { list: plan.activeMarkets.map((m) => m.name[lang]).join(", ") }), CW, 7.5);
    text(lines, M, y + 2, 7.5, MUTED);
    y += lines.length * 3.4 + 2;
  }
  y += 4;

  // Listings
  section(t.listingsTitle, y);
  autoTable(doc, {
    ...tableBase,
    startY: y + 2,
    head: [["#", lang === "tr" ? "Ürün" : "Product", t.keyword, t.suggestedTitle]],
    body: plan.listings.map((l, i) => {
      const p = getProduct(l.productId);
      // The Arabic keyword needs RTL text shaping, which jsPDF lacks: the PDF only notes it; the app shows it.
      const ar = l.keywordAr ? `\n${t.keywordAr}: ${lang === "tr" ? "uygulamada" : "see app"}` : "";
      return [String(i + 1), lang === "tr" ? p.nameTr : p.nameEn, l.keyword + ar, l.title];
    }),
    columnStyles: { 0: { cellWidth: 6 }, 1: { cellWidth: 38 }, 2: { cellWidth: 34 } },
  });
  y = after() + 7;

  // Ads + roadmap side by side
  const colW = (CW - 6) / 2;
  section(t.adsTitle, y);
  const adLines = [
    fmt(t.adsBudget, { usd: plan.ads.dailyUsd }),
    `${t.adsProducts}: ${plan.ads.productIds.map((id) => (lang === "tr" ? getProduct(id).nameTr : getProduct(id).nameEn)).join(", ")}`,
    `${t.adsKeywords}: ${plan.ads.keywords.join(", ")}`,
    `${t.adsCountries}: ${plan.ads.countries.join(", ")}`,
    fmt(t.adsReview, { days: plan.ads.reviewAfterDays }),
  ];
  let ay = y + 5;
  adLines.forEach((line, i) => {
    const lines = wrap(line, colW, i === 0 ? 11 : 8);
    text(lines, M, ay, i === 0 ? 11 : 8, i === 0 ? INK : i === adLines.length - 1 ? MUTED : INK, { lineHeightFactor: 1.3 });
    ay += lines.length * (i === 0 ? 5 : 3.7) + 1.8;
  });

  const rx = M + colW + 6;
  text(t.roadmapTitle.toUpperCase(), rx, y, 7.5, TEAL, { charSpace: 0.3 });
  let ry = y + 5;
  for (const w of plan.roadmap) {
    text(fmt(t.week, { n: w.week }), rx, ry, 7.5, TEAL);
    const lines = wrap(w.task[lang], colW - 17, 7.5);
    text(lines, rx + 17, ry, 7.5, INK, { lineHeightFactor: 1.25 });
    ry += Math.max(1, lines.length) * 3.3 + 1.6;
  }

  // Footer
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.2);
  doc.line(M, H - 12, W - M, H - 12);
  text(t.pdfFooter, M, H - 7.5, 7, MUTED);
  text("Built by Ayşe Çetin", W - M, H - 7.5, 7, MUTED, { align: "right" });

  return doc;
}

export async function downloadExportPlanPdf(plan: ExportPlan, note: string, lang: Lang, fileName: string) {
  const { loadPdfFont } = await import("@/lib/pdf-font");
  const doc = await renderExportPlanPdf(plan, note, lang, await loadPdfFont());
  doc.save(fileName);
}
