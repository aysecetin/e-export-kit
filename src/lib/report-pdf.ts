/**
 * One-page monthly performance report as an A4 PDF. Loaded on demand.
 * Text comes from i18n (TR/EN); numbers come from buildMonthlyReport().
 */
import { COMPANY, getProduct } from "@/data/catalog";
import { DICTS, fmt, formatNumber, formatPct, formatUsd, type Lang } from "@/lib/i18n";
import type { MonthlyReport, Recommendation } from "@/lib/monthly-report";
import { PDF_FONT, registerPdfFont } from "@/lib/pdf-font";

type RGB = [number, number, number];
const TEAL: RGB = [13, 115, 119];
const INK: RGB = [17, 24, 39];
const MUTED: RGB = [91, 100, 114];
const LINE: RGB = [228, 231, 235];
const GOOD: RGB = [29, 122, 70];
const BAD: RGB = [180, 55, 44];
const SOFT: RGB = [230, 242, 242];

export function productName(id: string, lang: Lang): string {
  const p = getProduct(id);
  return lang === "tr" ? p.nameTr : p.nameEn;
}

const dateFmt = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

const signedPct = (c: number | null, lang: Lang) => (c === null ? "–" : `${c >= 0 ? "+" : "−"}${formatPct(Math.abs(c), lang)}`);
const usd0 = (n: number, lang: Lang) => formatUsd(n, lang).replace(/[.,]00(?=\D*$)/, "");

export function recommendationText(r: Recommendation, lang: Lang): string {
  const t = DICTS[lang].report;
  switch (r.code) {
    case "fixWeak":
      return fmt(t[`rec_fixWeak_${r.step}`], { product: productName(r.productId, lang), value: formatPct(r.value, lang) });
    case "shiftBudget":
      return fmt(t.rec_shiftBudget, {
        from: productName(r.from, lang),
        to: productName(r.to, lang),
        roasFrom: formatNumber(r.roasFrom, lang, 1),
        roasTo: formatNumber(r.roasTo, lang, 1),
      });
    case "metricDrop":
      return fmt(t[`rec_metricDrop_${r.step}`], { change: formatPct(Math.abs(r.change), lang) });
    case "growBest":
      return fmt(t.rec_growBest, { product: productName(r.productId, lang) });
  }
}

export async function renderMonthlyReportPdf(report: MonthlyReport, lang: Lang, fontBase64: string) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const t = DICTS[lang];
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  registerPdfFont(doc, fontBase64);
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 16;
  const CW = W - 2 * M;

  const text = (s: string, x: number, y: number, size: number, color: RGB = INK, opts?: Parameters<typeof doc.text>[3]) => {
    doc.setFontSize(size);
    doc.setTextColor(...color);
    doc.text(s, x, y, opts);
  };
  const section = (label: string, y: number) => {
    text(label.toUpperCase(), M, y, 8, TEAL, { charSpace: 0.3 });
  };

  // Header
  doc.setFillColor(...TEAL);
  doc.rect(0, 0, W, 4, "F");
  text(t.report.title, M, 19, 18);
  text(fmt(t.report.store, { company: COMPANY.name }), M, 26, 9.5, MUTED);
  text(fmt(t.report.period, { from: dateFmt(report.from, lang), to: dateFmt(report.to, lang) }), M, 31, 9.5, MUTED);

  // KPI tiles
  let y = 41;
  section(t.report.kpiTitle, y);
  y += 3;
  const tiles = [
    { label: t.dashboard.ctr, value: formatPct(report.kpis.ctr, lang), change: report.change.ctr },
    { label: t.dashboard.inquiryRate, value: formatPct(report.kpis.inquiryRate, lang), change: report.change.inquiryRate },
    { label: t.dashboard.orderRate, value: formatPct(report.kpis.orderRate, lang), change: report.change.orderRate },
    { label: t.dashboard.roas, value: `${formatNumber(report.kpis.roas, lang, 1)}×`, change: report.change.roas },
  ];
  const gap = 4;
  const tw = (CW - gap * 3) / 4;
  tiles.forEach((tile, i) => {
    const x = M + i * (tw + gap);
    doc.setDrawColor(...LINE);
    doc.roundedRect(x, y, tw, 22, 2, 2, "S");
    text(tile.label, x + 4, y + 6, 8.5, MUTED);
    text(tile.value, x + 4, y + 14.5, 15);
    const c = tile.change;
    text(`${signedPct(c, lang)} ${t.dashboard.vsPrev}`, x + 4, y + 19.5, 7.5, c === null ? MUTED : c >= 0 ? GOOD : BAD);
  });
  y += 27;

  // Counts table
  const countKeys = ["impressions", "clicks", "inquiries", "orders", "revenue", "adSpend"] as const;
  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M },
    head: [[t.report.metric, ...countKeys.map((k) => t.dashboard[k])]],
    body: [
      [
        t.report.value,
        ...countKeys.map((k) => (k === "revenue" || k === "adSpend" ? usd0(report.totals[k], lang) : formatNumber(report.totals[k], lang))),
      ],
      [t.report.change, ...countKeys.map((k) => signedPct(report.change[k], lang))],
    ],
    styles: { font: PDF_FONT, fontStyle: "normal", fontSize: 8, textColor: INK, cellPadding: 1.8, lineColor: LINE, lineWidth: 0.1 },
    headStyles: { font: PDF_FONT, fontStyle: "normal", fillColor: SOFT, textColor: TEAL },
    columnStyles: { 0: { textColor: MUTED } },
    didParseCell: (data) => {
      if (data.column.index >= 1) data.cell.styles.halign = "right";
    },
    theme: "grid",
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;

  // Trend chart: weekly revenue, one series, report period shaded
  section(t.report.trendTitle, y);
  y += 3;
  const chartH = 42;
  const left = M + 14;
  const right = M + CW;
  const top = y + 2;
  const bottom = top + chartH;
  const vals = report.weekly.map((w) => w.revenue);
  const maxRaw = Math.max(...vals, 1);
  const step = 10 ** Math.floor(Math.log10(maxRaw));
  const max = Math.ceil(maxRaw / step) * step;
  const xAt = (i: number) => left + (i / Math.max(1, vals.length - 1)) * (right - left);
  const yAt = (v: number) => bottom - (v / max) * chartH;

  const firstPeriod = report.weekly.findIndex((w) => report.periodWeeks.includes(w.week));
  doc.setFillColor(...SOFT);
  doc.rect(xAt(firstPeriod) - 2, top, right - xAt(firstPeriod) + 2, chartH, "F");
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.2);
  for (const v of [0, max / 2, max]) {
    doc.line(left, yAt(v), right, yAt(v));
    text(usd0(v, lang), left - 2, yAt(v) + 1, 7, MUTED, { align: "right" });
  }
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(0.7);
  for (let i = 1; i < vals.length; i++) doc.line(xAt(i - 1), yAt(vals[i - 1]), xAt(i), yAt(vals[i]));
  doc.setFillColor(...TEAL);
  vals.forEach((v, i) => doc.circle(xAt(i), yAt(v), 0.7, "F"));
  const shortDate = (iso: string) =>
    new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-US", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
  [0, Math.floor((vals.length - 1) / 2), vals.length - 1].forEach((i) =>
    text(shortDate(report.weekly[i].weekStart), xAt(i), bottom + 4.5, 7, MUTED, { align: i === 0 ? "left" : i === vals.length - 1 ? "right" : "center" }),
  );
  text(t.report.trendNote, right, top - 1.5, 7, MUTED, { align: "right" });
  y = bottom + 13;

  // Best & weakest product
  section(t.report.productsTitle, y);
  y += 3;
  const pw = (CW - gap) / 2;
  (
    [
      [t.report.strongest, report.best, GOOD],
      [t.report.weakest, report.worst, BAD],
    ] as const
  ).forEach(([label, p, color], i) => {
    const x = M + i * (pw + gap);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.2);
    doc.roundedRect(x, y, pw, 24, 2, 2, "S");
    doc.setFillColor(...color);
    doc.rect(x, y + 2, 1.2, 20, "F");
    text(label, x + 5, y + 6, 8, color);
    text(productName(p.productId, lang), x + 5, y + 12, 11);
    const line = fmt(t.report.productLine, {
      revenue: usd0(p.revenue, lang),
      share: formatPct(p.revenue / Math.max(1, report.totals.revenue), lang, 0),
      roas: formatNumber(p.roas, lang, 1),
      inquiries: formatNumber(p.inquiries, lang),
      orders: formatNumber(p.orders, lang),
    });
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(doc.splitTextToSize(line, pw - 9), x + 5, y + 17);
  });
  y += 32;

  // Recommendations
  section(t.report.recTitle, y);
  y += 4;
  report.recommendations.forEach((r, i) => {
    doc.setFillColor(...TEAL);
    doc.circle(M + 2.6, y + 2.2, 2.6, "F");
    text(String(i + 1), M + 2.6, y + 3.3, 8, [255, 255, 255], { align: "center" });
    doc.setFontSize(9.5);
    doc.setTextColor(...INK);
    const lines = doc.splitTextToSize(recommendationText(r, lang), CW - 9);
    doc.text(lines, M + 8, y + 3.3, { lineHeightFactor: 1.35 });
    y += Math.max(8, lines.length * 4.6 + 3.5);
  });

  // Footer
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.2);
  doc.line(M, H - 14, W - M, H - 14);
  text(t.report.footer, M, H - 9, 7.5, MUTED);
  text("Built by Ayşe Çetin", W - M, H - 9, 7.5, MUTED, { align: "right" });

  return doc;
}

export async function downloadMonthlyReportPdf(report: MonthlyReport, lang: Lang, fileName: string) {
  const { loadPdfFont } = await import("@/lib/pdf-font");
  const doc = await renderMonthlyReportPdf(report, lang, await loadPdfFont());
  doc.save(fileName);
}
