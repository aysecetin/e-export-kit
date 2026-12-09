/**
 * Proforma invoice model. Pure: turns a quote + RFQ into the rows printed on
 * the PDF, so the document always adds up to the calculator total.
 */
import { COMPANY, type Product } from "@/data/catalog";
import type { Rfq } from "@/data/rfqs";
import { PAYMENT_EN, type PaymentTerm } from "./payment";
import { cartonsNeeded, round2, shipmentCbm, type Quote } from "./pricing";

export interface ProformaRow {
  description: string;
  quantity: string;
  unitPrice: number | null;
  amount: number;
}

export interface Proforma {
  number: string;
  date: string;
  validUntil: string;
  seller: { name: string; address: string; contact: string };
  buyer: { name: string; address: string; contact: string };
  rows: ProformaRow[];
  total: number;
  incotermLine: string;
  payment: string;
  packing: string;
  leadTime: string;
  portOfLoading: string;
  origin: string;
  bank: string;
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function proformaNumber(rfq: Rfq, isoDate: string): string {
  const country = rfq.id.split("-")[0].toUpperCase();
  return `PI-${isoDate.replace(/-/g, "")}-${country}`;
}

export function buildProforma(args: {
  rfq: Rfq;
  product: Product;
  quote: Quote;
  namedPlace: string;
  payment: PaymentTerm;
  validityDays: number;
  issueDate: string; // YYYY-MM-DD
}): Proforma {
  const { rfq, product, quote, namedPlace, payment, validityDays, issueDate } = args;
  const amount = (k: string) => quote.lines.find((l) => l.key === k)?.amount ?? 0;

  const rows: ProformaRow[] = [
    {
      description: `${product.nameEn} (${product.sku}), ${product.materialEn}, ${product.gsm} GSM, ${product.sizeCm} cm`,
      quantity: `${quote.quantity} ${product.unitEn}`,
      unitPrice: product.exwUsd,
      amount: amount("goods"),
    },
  ];

  const local = round2(amount("exportClearance") + amount("inlandTransport") + amount("originPortCharges"));
  if (local > 0) rows.push({ description: "Export clearance, inland transport and origin port charges", quantity: "1 lot", unitPrice: null, amount: local });
  if (amount("freight") > 0) rows.push({ description: `Main freight Izmir to ${rfq.destPort}`, quantity: "1 lot", unitPrice: null, amount: amount("freight") });
  if (amount("insurance") > 0) rows.push({ description: "Cargo insurance (110% of CFR value)", quantity: "1 lot", unitPrice: null, amount: amount("insurance") });
  if (amount("destinationDelivery") > 0)
    rows.push({ description: `Delivery to ${namedPlace}`, quantity: "1 lot", unitPrice: null, amount: amount("destinationDelivery") });

  const cartons = cartonsNeeded(quote.quantity, product.unitsPerCarton);
  const cbm = shipmentCbm(cartons, product.cartonCm);
  const kg = cartons * product.cartonKg;

  return {
    number: proformaNumber(rfq, issueDate),
    date: issueDate,
    validUntil: addDays(issueDate, validityDays),
    seller: { name: COMPANY.legalName, address: COMPANY.addressAscii, contact: `${COMPANY.email} · ${COMPANY.phone}` },
    buyer: { name: rfq.buyerCompany, address: rfq.buyerAddress, contact: rfq.buyerContact },
    rows,
    total: quote.total,
    incotermLine: `${quote.incoterm} ${namedPlace} (Incoterms 2020)`,
    payment: PAYMENT_EN[payment],
    packing: `${cartons} cartons, ${product.unitsPerCarton} ${product.unitEn}/carton, approx. ${cbm} m3, ${kg} kg gross`,
    leadTime: `${product.leadTimeDays} days after deposit and sample approval`,
    portOfLoading: COMPANY.port,
    origin: "Turkiye",
    bank: "Bank: [Bank name] · IBAN: [TR00 0000 0000 0000 0000 0000 00] · SWIFT: [XXXXTRIS]",
  };
}

/** Sum of the printed rows. Should always equal `total`. */
export function rowsTotal(p: Proforma): number {
  return round2(p.rows.reduce((s, r) => s + r.amount, 0));
}

/** jsPDF core fonts are Latin-1 only: map Turkish letters so nothing prints as garbage. */
export function toPdfText(s: string): string {
  const map: Record<string, string> = { ş: "s", Ş: "S", ğ: "g", Ğ: "G", ı: "i", İ: "I", "·": "-", "–": "-", "—": "-", "→": "->" };
  return s.replace(/[şŞğĞıİ·–—→]/g, (c) => map[c] ?? c);
}
