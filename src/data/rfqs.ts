import type { Incoterm, QuoteInput } from "@/lib/pricing";

/** Fictional buyer inquiries. Buyer names are invented. */
export interface Rfq {
  id: string;
  flag: string;
  countryEn: string;
  countryTr: string;
  buyerCompany: string;
  buyerContact: string;
  buyerType: { en: string; tr: string };
  buyerAddress: string;
  productId: string;
  quantity: number;
  incoterm: Incoterm;
  /** Destination port (CFR / CIF named place). */
  destPort: string;
  /** Final delivery address (DAP named place). */
  destPlace: string;
  receivedAt: string;
  subject: string;
  message: string;
  /** Default logistics costs for the calculator (USD, sample estimates). */
  logistics: Omit<QuoteInput, "quantity" | "exwUnitPrice" | "incoterm">;
}

export const RFQS: Rfq[] = [
  {
    id: "de-hotel",
    flag: "🇩🇪",
    countryEn: "Germany",
    countryTr: "Almanya",
    buyerCompany: "Hotelbedarf Nord GmbH (sample)",
    buyerContact: "Ms. Katrin Vogel, Purchasing",
    buyerType: { en: "Hotel supply distributor", tr: "Otel tedarikçisi" },
    buyerAddress: "Hamburg, Germany",
    productId: "hotel-set",
    quantity: 2000,
    incoterm: "CIF",
    destPort: "Hamburg",
    destPlace: "Buyer warehouse, Hamburg",
    receivedAt: "2026-11-24",
    subject: "RFQ: 2,000 white hotel towel sets, CIF Hamburg",
    message:
      "Hello,\n\nWe supply 4-star hotels in Northern Germany and are looking for a new towel supplier. We need 2,000 sets of white towels (hand, bath, face), 500 gsm or higher, 100% cotton, suitable for industrial laundry.\n\nPlease quote CIF Hamburg and tell us your production lead time. Can you send 2 sample sets before we place the order? We also need to know your payment terms.\n\nBest regards,\nKatrin Vogel",
    logistics: {
      exportClearance: 150,
      inlandTransport: 420,
      originPortCharges: 280,
      freight: 1450,
      insuranceRate: 0.003,
      destinationDelivery: 0,
    },
  },
  {
    id: "ae-wholesale",
    flag: "🇦🇪",
    countryEn: "United Arab Emirates",
    countryTr: "Birleşik Arap Emirlikleri",
    buyerCompany: "Al Waha Home Trading LLC (sample)",
    buyerContact: "Mr. Omar Haddad",
    buyerType: { en: "Wholesaler / re-exporter", tr: "Toptancı / yeniden ihracatçı" },
    buyerAddress: "Deira, Dubai, UAE",
    productId: "shawl-robe",
    quantity: 1200,
    incoterm: "FOB",
    destPort: "Jebel Ali",
    destPlace: "Buyer warehouse, Deira, Dubai",
    receivedAt: "2026-11-27",
    subject: "Inquiry - cotton bathrobes, mixed sizes, best FOB price",
    message:
      "Dear supplier,\n\nWe are wholesaler in Dubai, we sell to hotels and spas in GCC. Need 1200 pcs shawl collar bathrobe, white and grey, sizes M/L/XL mixed. Please give best FOB price and MOQ per color. Is logo embroidery possible and how much extra?\n\nWe can pay by T/T. Waiting your fast reply.\n\nOmar",
    logistics: {
      exportClearance: 150,
      inlandTransport: 380,
      originPortCharges: 260,
      freight: 1100,
      insuranceRate: 0.003,
      destinationDelivery: 0,
    },
  },
  {
    id: "us-amazon",
    flag: "🇺🇸",
    countryEn: "United States",
    countryTr: "ABD",
    buyerCompany: "Coastline Goods LLC (sample)",
    buyerContact: "Jessica Moore, Founder",
    buyerType: { en: "Amazon FBA private-label seller", tr: "Amazon FBA özel marka satıcısı" },
    buyerAddress: "Austin, TX, USA",
    productId: "peshtemal",
    quantity: 600,
    incoterm: "DAP",
    destPort: "Houston",
    destPlace: "Amazon FBA warehouse, Dallas, TX",
    receivedAt: "2026-12-01",
    subject: "Private label Turkish towels for Amazon - DAP quote?",
    message:
      "Hi there!\n\nI run a small home brand on Amazon US and want to launch Turkish beach towels under my own label. First order would be around 600 pcs in 3 stripe colors, with my brand tag and a polybag with FNSKU labels.\n\nCould you quote DAP to an Amazon FBA warehouse in Texas? What's your lead time, and can you do a smaller test order? Also, do you have any test reports for the US market?\n\nThanks,\nJessica",
    logistics: {
      exportClearance: 120,
      inlandTransport: 180,
      originPortCharges: 140,
      freight: 950,
      insuranceRate: 0.003,
      destinationDelivery: 480,
    },
  },
];

export function getRfq(id: string): Rfq {
  const r = RFQS.find((x) => x.id === id);
  if (!r) throw new Error(`Unknown RFQ: ${id}`);
  return r;
}

/** Default Incoterm named place for an RFQ (port of loading is Izmir). */
export function defaultNamedPlace(incoterm: Incoterm, rfq: Rfq): string {
  switch (incoterm) {
    case "EXW":
      return "Denizli factory";
    case "FCA":
      return "Forwarder warehouse, Izmir";
    case "FOB":
      return "Izmir port";
    case "CFR":
    case "CIF":
      return `${rfq.destPort} port`;
    case "DAP":
      return rfq.destPlace;
  }
}
