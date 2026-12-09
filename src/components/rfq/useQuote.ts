"use client";

import { useMemo } from "react";
import { getProduct } from "@/data/catalog";
import { defaultNamedPlace, type Rfq } from "@/data/rfqs";
import { calculateQuote, type QuoteInput } from "@/lib/pricing";
import { useStore, type CalcState } from "@/lib/store";

export function defaultCalc(rfq: Rfq): CalcState {
  const p = getProduct(rfq.productId);
  return {
    quantity: rfq.quantity,
    exwUnitPrice: p.exwUsd,
    incoterm: rfq.incoterm,
    exportClearance: rfq.logistics.exportClearance,
    inlandTransport: rfq.logistics.inlandTransport,
    originPortCharges: rfq.logistics.originPortCharges,
    freight: rfq.logistics.freight,
    insuranceRatePct: rfq.logistics.insuranceRate * 100,
    destinationDelivery: rfq.logistics.destinationDelivery,
  };
}

export function toQuoteInput(c: CalcState): QuoteInput {
  return {
    quantity: c.quantity,
    exwUnitPrice: c.exwUnitPrice,
    incoterm: c.incoterm,
    exportClearance: c.exportClearance,
    inlandTransport: c.inlandTransport,
    originPortCharges: c.originPortCharges,
    freight: c.freight,
    insuranceRate: c.insuranceRatePct / 100,
    destinationDelivery: c.destinationDelivery,
  };
}

export function useQuote(rfq: Rfq) {
  const override = useStore((s) => s.calc[rfq.id]);
  return useMemo(() => {
    const calc: CalcState = { ...defaultCalc(rfq), ...override };
    const namedPlace = calc.namedPlace?.trim() || defaultNamedPlace(calc.incoterm, rfq);
    const input = toQuoteInput(calc);
    return { calc, input, namedPlace, quote: calculateQuote(input), product: getProduct(rfq.productId) };
  }, [rfq, override]);
}
