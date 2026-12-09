/**
 * Excel export (SheetJS). Ratios are written as live Excel formulas,
 * so the file keeps working if someone edits the raw counts.
 */
import { CATALOG } from "@/data/catalog";
import type { MetricRow } from "@/data/storeMetrics";
import { kpis, productTotals, sumRows, weeklyTotals, type Totals } from "./metrics";

const nameOf = (id: string) => CATALOG.find((p) => p.id === id)?.nameEn ?? id;

type Cell = string | number | { t: "n"; v: number; f: string; z?: string };
type Cols = { imp: string; clk: string; inq: string; ord: string; rev: string; ad: string };

/**
 * Ratio columns as formulas (CTR, inquiry rate, order rate, ROAS) with cached
 * values, so the numbers show even in viewers that do not recalculate.
 */
function ratioCells(row: number, c: Cols, t: Totals): Cell[] {
  const k = kpis(t);
  const div = (a: string, b: string, v: number, z: string): Cell => ({ t: "n", v, f: `IF(${b}${row}=0,0,${a}${row}/${b}${row})`, z });
  return [div(c.clk, c.imp, k.ctr, "0.0%"), div(c.inq, c.clk, k.inquiryRate, "0.0%"), div(c.ord, c.inq, k.orderRate, "0.0%"), div(c.rev, c.ad, k.roas, "0.0")];
}

const W_COLS: Cols = { imp: "C", clk: "D", inq: "E", ord: "F", rev: "G", ad: "H" };
const P_COLS: Cols = { imp: "B", clk: "C", inq: "D", ord: "E", rev: "F", ad: "G" };

export function buildWorkbookData(rows: MetricRow[]) {
  const head = ["Impressions", "Clicks", "Inquiries", "Orders", "Revenue (USD)", "KWA spend (USD)", "CTR", "Inquiry rate", "Order rate", "ROAS"];

  const weekly: Cell[][] = [["Week", "Week start", ...head]];
  weeklyTotals(rows).forEach((w, i) => {
    weekly.push([w.week, w.weekStart, w.impressions, w.clicks, w.inquiries, w.orders, w.revenue, w.adSpend, ...ratioCells(i + 2, W_COLS, w)]);
  });
  const lastW = weekly.length;
  const all = sumRows(rows);
  const sums = (["impressions", "clicks", "inquiries", "orders", "revenue", "adSpend"] as const).map(
    (key, i): Cell => ({ t: "n", v: all[key], f: `SUM(${"CDEFGH"[i]}2:${"CDEFGH"[i]}${lastW})` }),
  );
  weekly.push(["Total", "", ...sums, ...ratioCells(lastW + 1, W_COLS, all)]);

  const products: Cell[][] = [["Product", ...head]];
  productTotals(rows).forEach((p, i) => {
    products.push([nameOf(p.productId), p.impressions, p.clicks, p.inquiries, p.orders, p.revenue, p.adSpend, ...ratioCells(i + 2, P_COLS, p)]);
  });

  const raw: Cell[][] = [["Week", "Week start", "Product", "Impressions", "Clicks", "Inquiries", "Orders", "Revenue (USD)", "KWA spend (USD)"]];
  for (const r of rows) raw.push([r.week, r.weekStart, nameOf(r.productId), r.impressions, r.clicks, r.inquiries, r.orders, r.revenue, r.adSpend]);

  const notes: Cell[][] = [
    ["Alibaba Export Kit · Store report"],
    ["Fictional sample data for a demo. Not real store figures."],
    ["CTR = clicks / impressions · Inquiry rate = inquiries / clicks · Order rate = orders / inquiries · ROAS = revenue / KWA spend"],
  ];

  return { weekly, products, raw, notes };
}

export async function buildStoreWorkbook(rows: MetricRow[]) {
  const XLSX = await import("xlsx");
  const data = buildWorkbookData(rows);
  const wb = XLSX.utils.book_new();
  const sheet = (aoa: Cell[][], widths: number[]) => {
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!cols"] = widths.map((wch) => ({ wch }));
    return ws;
  };
  XLSX.utils.book_append_sheet(wb, sheet(data.weekly, [8, 12, 12, 9, 10, 8, 14, 15, 8, 12, 11, 8]), "Weekly");
  XLSX.utils.book_append_sheet(wb, sheet(data.products, [26, 12, 9, 10, 8, 14, 15, 8, 12, 11, 8]), "By product");
  XLSX.utils.book_append_sheet(wb, sheet(data.raw, [8, 12, 26, 12, 9, 10, 8, 14, 15]), "Raw data");
  XLSX.utils.book_append_sheet(wb, sheet(data.notes, [100]), "Notes");
  return { XLSX, wb };
}

export async function downloadStoreExcel(rows: MetricRow[], fileName = "store-report.xlsx") {
  const { XLSX, wb } = await buildStoreWorkbook(rows);
  XLSX.writeFile(wb, fileName);
}
