/**
 * Export price build-up by Incoterm (Incoterms® 2020).
 * Pure functions only: no React, no I/O. Every currency value is USD.
 *
 * Cost layers, in the order the seller adds them:
 *   goods (EXW)            → quantity × EXW unit price
 *   exportClearance        → customs declaration, export docs
 *   inlandTransport        → factory (Denizli) → port / carrier terminal
 *   originPortCharges      → THC and loading at the port of loading
 *   freight                → main carriage to the destination port
 *   insurance              → CIF only: (CFR value × 1.1) × rate
 *   destinationDelivery    → DAP only: destination port → named place
 */

export const INCOTERMS = ["EXW", "FCA", "FOB", "CFR", "CIF", "DAP"] as const;
export type Incoterm = (typeof INCOTERMS)[number];

export type CostKey =
  | "goods"
  | "exportClearance"
  | "inlandTransport"
  | "originPortCharges"
  | "freight"
  | "insurance"
  | "destinationDelivery";

export interface QuoteInput {
  quantity: number;
  exwUnitPrice: number;
  incoterm: Incoterm;
  exportClearance: number;
  inlandTransport: number;
  originPortCharges: number;
  freight: number;
  /** Insurance premium rate as a fraction, e.g. 0.003 for 0.3 %. */
  insuranceRate: number;
  destinationDelivery: number;
}

export interface QuoteLine {
  key: CostKey;
  amount: number;
}

export interface Quote {
  incoterm: Incoterm;
  quantity: number;
  lines: QuoteLine[];
  total: number;
  unitPrice: number;
}

/** Which cost layers the seller pays for under each term. */
const SELLER_COSTS: Record<Incoterm, CostKey[]> = {
  EXW: ["goods"],
  FCA: ["goods", "exportClearance", "inlandTransport"],
  FOB: ["goods", "exportClearance", "inlandTransport", "originPortCharges"],
  CFR: ["goods", "exportClearance", "inlandTransport", "originPortCharges", "freight"],
  CIF: ["goods", "exportClearance", "inlandTransport", "originPortCharges", "freight", "insurance"],
  DAP: [
    "goods",
    "exportClearance",
    "inlandTransport",
    "originPortCharges",
    "freight",
    "destinationDelivery",
  ],
};

export function sellerCostKeys(incoterm: Incoterm): CostKey[] {
  return SELLER_COSTS[incoterm];
}

/** Round to cents without floating drift (1.005 → 1.01). */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function nonNegative(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function goodsValue(quantity: number, exwUnitPrice: number): number {
  return round2(nonNegative(quantity) * nonNegative(exwUnitPrice));
}

export function cfrValue(input: QuoteInput): number {
  return round2(
    goodsValue(input.quantity, input.exwUnitPrice) +
      nonNegative(input.exportClearance) +
      nonNegative(input.inlandTransport) +
      nonNegative(input.originPortCharges) +
      nonNegative(input.freight),
  );
}

/** Standard CIF cover: 110 % of the CFR value × premium rate. */
export function insurancePremium(cfr: number, rate: number): number {
  return round2(nonNegative(cfr) * 1.1 * nonNegative(rate));
}

export function calculateQuote(input: QuoteInput): Quote {
  const amounts: Record<CostKey, number> = {
    goods: goodsValue(input.quantity, input.exwUnitPrice),
    exportClearance: round2(nonNegative(input.exportClearance)),
    inlandTransport: round2(nonNegative(input.inlandTransport)),
    originPortCharges: round2(nonNegative(input.originPortCharges)),
    freight: round2(nonNegative(input.freight)),
    insurance: insurancePremium(cfrValue(input), input.insuranceRate),
    destinationDelivery: round2(nonNegative(input.destinationDelivery)),
  };

  const lines = SELLER_COSTS[input.incoterm].map((key) => ({ key, amount: amounts[key] }));
  const total = round2(lines.reduce((sum, l) => sum + l.amount, 0));
  const qty = nonNegative(input.quantity);

  return {
    incoterm: input.incoterm,
    quantity: qty,
    lines,
    total,
    unitPrice: qty > 0 ? round2(total / qty) : 0,
  };
}

/** Number of export cartons needed (always rounds up). */
export function cartonsNeeded(quantity: number, unitsPerCarton: number): number {
  if (unitsPerCarton <= 0 || quantity <= 0) return 0;
  return Math.ceil(quantity / unitsPerCarton);
}

/** Total shipment volume in m³ for the given carton dimensions (cm). */
export function shipmentCbm(cartons: number, dimsCm: [number, number, number]): number {
  const [l, w, h] = dimsCm;
  return round2((cartons * l * w * h) / 1_000_000);
}

/* ---------- Responsibility matrix (who arranges and pays) ---------- */

export type Party = "seller" | "buyer";

export const RESPONSIBILITY_ROWS = [
  "exportClearance",
  "inlandTransport",
  "originPortCharges",
  "freight",
  "insurance",
  "destinationDelivery",
  "importClearance",
] as const;
export type ResponsibilityRow = (typeof RESPONSIBILITY_ROWS)[number];

export const RESPONSIBILITY: Record<Incoterm, Record<ResponsibilityRow, Party>> = {
  EXW: {
    exportClearance: "buyer",
    inlandTransport: "buyer",
    originPortCharges: "buyer",
    freight: "buyer",
    insurance: "buyer",
    destinationDelivery: "buyer",
    importClearance: "buyer",
  },
  FCA: {
    exportClearance: "seller",
    inlandTransport: "seller",
    originPortCharges: "buyer",
    freight: "buyer",
    insurance: "buyer",
    destinationDelivery: "buyer",
    importClearance: "buyer",
  },
  FOB: {
    exportClearance: "seller",
    inlandTransport: "seller",
    originPortCharges: "seller",
    freight: "buyer",
    insurance: "buyer",
    destinationDelivery: "buyer",
    importClearance: "buyer",
  },
  CFR: {
    exportClearance: "seller",
    inlandTransport: "seller",
    originPortCharges: "seller",
    freight: "seller",
    insurance: "buyer",
    destinationDelivery: "buyer",
    importClearance: "buyer",
  },
  CIF: {
    exportClearance: "seller",
    inlandTransport: "seller",
    originPortCharges: "seller",
    freight: "seller",
    insurance: "seller",
    destinationDelivery: "buyer",
    importClearance: "buyer",
  },
  DAP: {
    exportClearance: "seller",
    inlandTransport: "seller",
    originPortCharges: "seller",
    freight: "seller",
    // Not mandatory under DAP, but the seller carries transit risk, so the seller insures.
    insurance: "seller",
    destinationDelivery: "seller",
    importClearance: "buyer",
  },
};

/** Inputs that matter for a given term; the UI hides the rest. */
export function relevantInputs(incoterm: Incoterm): CostKey[] {
  return SELLER_COSTS[incoterm].filter((k) => k !== "goods" && k !== "insurance");
}
