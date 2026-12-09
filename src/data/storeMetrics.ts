/**
 * 12 weeks of fictional Alibaba store data, generated deterministically
 * (same numbers on every load) and consistent by construction:
 * clicks ≤ impressions, inquiries ≤ clicks, orders ≤ inquiries.
 */
import { CATALOG } from "./catalog";

export interface MetricRow {
  week: number; // 1..12
  weekStart: string; // YYYY-MM-DD (Monday)
  productId: string;
  impressions: number;
  clicks: number;
  inquiries: number;
  orders: number;
  revenue: number; // USD
  adSpend: number; // USD, KWA (keyword advertising)
}

interface Profile {
  impressions: number;
  ctr: number;
  inquiryRate: number;
  orderRate: number;
  avgOrderUsd: number;
  adSpend: number;
  growth: number; // weekly trend
}

const PROFILES: Record<string, Profile> = {
  "jacquard-bath": { impressions: 6000, ctr: 0.03, inquiryRate: 0.085, orderRate: 0.1, avgOrderUsd: 4200, adSpend: 420, growth: 0.015 },
  peshtemal: { impressions: 7500, ctr: 0.036, inquiryRate: 0.07, orderRate: 0.09, avgOrderUsd: 2600, adSpend: 460, growth: 0.03 },
  "shawl-robe": { impressions: 4200, ctr: 0.028, inquiryRate: 0.09, orderRate: 0.12, avgOrderUsd: 7400, adSpend: 380, growth: 0.01 },
  "hotel-set": { impressions: 5200, ctr: 0.034, inquiryRate: 0.11, orderRate: 0.13, avgOrderUsd: 7600, adSpend: 400, growth: 0.025 },
  "waffle-robe": { impressions: 3000, ctr: 0.025, inquiryRate: 0.065, orderRate: 0.1, avgOrderUsd: 4100, adSpend: 260, growth: 0.005 },
  "baby-hooded": { impressions: 4800, ctr: 0.031, inquiryRate: 0.03, orderRate: 0.12, avgOrderUsd: 1800, adSpend: 380, growth: -0.005 },
};

/** Small seeded PRNG (mulberry32) so the demo data never changes. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const FIRST_WEEK = "2026-09-14";
export const WEEKS = 12;

function weekStart(i: number): string {
  const d = new Date(`${FIRST_WEEK}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 7 * i);
  return d.toISOString().slice(0, 10);
}

export function generateStoreMetrics(seed = 20260914): MetricRow[] {
  const rand = rng(seed);
  const noise = (spread: number) => 1 + (rand() * 2 - 1) * spread;
  // Probabilistic rounding: 0.3 expected orders becomes 1 order 30% of the time,
  // so small funnels do not always round down to zero.
  const sround = (x: number) => Math.floor(x) + (rand() < x - Math.floor(x) ? 1 : 0);
  const rows: MetricRow[] = [];
  for (let w = 0; w < WEEKS; w++) {
    for (const p of CATALOG) {
      const pr = PROFILES[p.id];
      const trend = 1 + pr.growth * w;
      const impressions = Math.round(pr.impressions * trend * noise(0.12));
      const clicks = Math.min(impressions, Math.round(impressions * pr.ctr * noise(0.15)));
      const inquiries = Math.min(clicks, sround(clicks * pr.inquiryRate * noise(0.25)));
      const orders = Math.min(inquiries, sround(inquiries * pr.orderRate * noise(0.3)));
      const revenue = Math.round(orders * pr.avgOrderUsd * noise(0.2));
      const adSpend = Math.round(pr.adSpend * noise(0.15));
      rows.push({ week: w + 1, weekStart: weekStart(w), productId: p.id, impressions, clicks, inquiries, orders, revenue, adSpend });
    }
  }
  return rows;
}

export const STORE_METRICS: MetricRow[] = generateStoreMetrics();
