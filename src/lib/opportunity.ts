/**
 * Opportunity score (0–100) for an incoming inquiry, so the team answers the
 * most promising buyers first. Pure: same inquiry + same clock → same score.
 *
 *   quantity   30  order size vs. MOQ (below MOQ is penalised)
 *   market     20  how well the buyer's country fits this maker (sample weights)
 *   buyer      15  how clearly the buyer identifies themselves
 *   details    20  how complete the request is
 *   freshness  15  hours waiting; fast first replies win more deals
 */
import type { BuyerSignals, RfqDetails } from "@/data/rfqs";

export const WEIGHTS = { quantity: 30, market: 20, buyer: 15, details: 20, freshness: 15 } as const;
export type ScorePart = keyof typeof WEIGHTS;

/** Sample market weights for a Denizli towel maker (not statistics). */
export const MARKET_FIT: Record<string, number> = { DE: 20, AE: 20, SA: 20, US: 17, GB: 16, NL: 15, FR: 12 };
export const DEFAULT_MARKET_FIT = 10;

const BUYER_POINTS: Record<keyof BuyerSignals, number> = { company: 5, contactName: 4, businessType: 4, website: 2 };
const DETAIL_POINTS: Record<keyof RfqDetails, number> = { quantity: 4, specs: 4, destination: 4, incoterm: 3, timeline: 3, payment: 2 };

/** The demo's "now", so scores do not drift with the real clock. */
export const DEMO_NOW = "2026-12-09T14:00:00Z";

export interface ScoreInput {
  quantity: number;
  moq: number;
  countryCode: string;
  buyerSignals: BuyerSignals;
  details: RfqDetails;
  receivedAt: string;
}

export interface Score {
  total: number;
  parts: Record<ScorePart, number>;
  hoursWaiting: number;
}

export function quantityPoints(quantity: number, moq: number): number {
  if (moq <= 0 || quantity <= 0) return 0;
  const ratio = quantity / moq;
  // Below MOQ: at most half the points. At MOQ: half. 8× MOQ or more: full.
  if (ratio < 1) return Math.round(WEIGHTS.quantity * 0.5 * ratio);
  const growth = Math.min(1, Math.log2(ratio) / 3);
  return Math.round(WEIGHTS.quantity * (0.5 + 0.5 * growth));
}

export function marketPoints(countryCode: string): number {
  return MARKET_FIT[countryCode] ?? DEFAULT_MARKET_FIT;
}

export function buyerPoints(s: BuyerSignals): number {
  return (Object.keys(BUYER_POINTS) as (keyof BuyerSignals)[]).reduce((sum, k) => sum + (s[k] ? BUYER_POINTS[k] : 0), 0);
}

export function detailPoints(d: RfqDetails): number {
  return (Object.keys(DETAIL_POINTS) as (keyof RfqDetails)[]).reduce((sum, k) => sum + (d[k] ? DETAIL_POINTS[k] : 0), 0);
}

export function hoursBetween(fromIso: string, toIso: string): number {
  const ms = Date.parse(toIso) - Date.parse(fromIso);
  return Number.isFinite(ms) ? Math.max(0, ms / 3_600_000) : 0;
}

export function freshnessPoints(hoursWaiting: number): number {
  if (hoursWaiting <= 24) return 15;
  if (hoursWaiting <= 48) return 11;
  if (hoursWaiting <= 72) return 7;
  if (hoursWaiting <= 168) return 3;
  return 0;
}

export function scoreRfq(input: ScoreInput, now: string = DEMO_NOW): Score {
  const hoursWaiting = hoursBetween(input.receivedAt, now);
  const parts: Record<ScorePart, number> = {
    quantity: quantityPoints(input.quantity, input.moq),
    market: marketPoints(input.countryCode),
    buyer: buyerPoints(input.buyerSignals),
    details: detailPoints(input.details),
    freshness: freshnessPoints(hoursWaiting),
  };
  const total = Math.min(100, Object.values(parts).reduce((a, b) => a + b, 0));
  return { total, parts, hoursWaiting };
}

/** Highest score first; ties go to the inquiry that has waited longer. */
export function rankByScore<T>(items: T[], score: (t: T) => Score): T[] {
  return items
    .map((item) => ({ item, s: score(item) }))
    .sort((a, b) => b.s.total - a.s.total || b.s.hoursWaiting - a.s.hoursWaiting)
    .map((x) => x.item);
}

export type Tier = "high" | "medium" | "low";
export function scoreTier(total: number): Tier {
  return total >= 75 ? "high" : total >= 50 ? "medium" : "low";
}
