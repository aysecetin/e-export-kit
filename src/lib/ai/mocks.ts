/**
 * Demo-mode outputs. Used when no ANTHROPIC_API_KEY is set, or when a live
 * call fails. Numbers always come from the calculator, never from the text.
 */
import type { Product } from "@/data/catalog";
import { MARKETS } from "@/data/markets";
import type { Rfq } from "@/data/rfqs";
import { SAMPLE_LISTINGS } from "@/data/listings";
import type { ListingDraft } from "@/lib/listing";
import type { Lang } from "@/lib/i18n";
import { cartonsNeeded, type Quote } from "@/lib/pricing";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
const int = (n: number) => new Intl.NumberFormat("en-US").format(n);

function firstName(contact: string): string {
  // "Ms. Katrin Vogel, Purchasing" → "Ms. Vogel"; "Jessica Moore, Founder" → "Jessica"
  const name = contact.split(",")[0].trim();
  const parts = name.split(/\s+/);
  if (/^(mr|ms|mrs|dr)\.?$/i.test(parts[0])) return `${parts[0]} ${parts[parts.length - 1]}`;
  return parts[0];
}

const EXTRA_QUESTIONS: Record<string, string[]> = {
  "de-hotel": [
    "Do you need a specific dobby border or woven logo, or plain white?",
    "Which test report does your customer require (for example OEKO-TEX type)?",
    "Is one 20' container per delivery fine, or do you prefer split shipments?",
  ],
  "ae-wholesale": [
    "What is the color and size split (white / grey, M / L / XL)?",
    "For the logo: how many colors and what size? Embroidery adds about USD 0.60-0.90 per robe depending on stitch count.",
    "Will the goods go to Jebel Ali, and do you have your own forwarder in Izmir?",
  ],
  "us-amazon": [
    "Can you share your brand tag artwork and the FNSKU label file?",
    "Which 3 stripe colors would you like? I can send our color card.",
    "Our MOQ is 300 pcs, so a 300 pcs test order is possible. Would you like a quote for that as well?",
  ],
};

export function mockRfqReply(
  rfq: Rfq,
  product: Product,
  quote: Quote,
  namedPlace: string,
  paymentText: string,
): string {
  const qs = EXTRA_QUESTIONS[rfq.id] ?? [];
  const cartons = cartonsNeeded(quote.quantity, product.unitsPerCarton);
  return [
    `Subject: Re: ${rfq.subject}`,
    "",
    `Dear ${firstName(rfq.buyerContact)},`,
    "",
    `Thank you for your inquiry and for considering Pamukkale Home Textiles. We are a towel and bathrobe manufacturer in Denizli, Turkey, and your request matches our ${product.nameEn} (${product.sku}).`,
    "",
    "Product: " +
      `${product.nameEn}, ${product.materialEn}, ${product.gsm} GSM, ${product.sizeCm} cm`,
    `Quantity: ${int(quote.quantity)} ${product.unitEn} (${int(cartons)} cartons, ${product.unitsPerCarton} ${product.unitEn} per carton)`,
    `Price: ${money(quote.unitPrice)} per ${product.unitEn === "sets" ? "set" : "pc"}, ${quote.incoterm} ${namedPlace} (total ${money(quote.total)})`,
    `MOQ: ${int(product.moq)} ${product.unitEn}`,
    `Production lead time: ${product.leadTimeDays} days after sample approval and deposit`,
    `Payment: ${paymentText}.`,
    "",
    `Samples: we can send ${rfq.id === "de-hotel" ? "2 sample sets" : "samples"} by express courier within 5 working days. The sample cost is refunded on your first order.`,
    "",
    "To finalize the offer, could you confirm:",
    ...qs.map((q, i) => `${i + 1}. ${q}`),
    "",
    "I will send the proforma invoice as soon as these points are clear. This offer is valid for 30 days.",
    "",
    "Best regards,",
    "Export Department",
    "Pamukkale Home Textiles",
  ].join("\n");
}

export function mockListing(productId: string): ListingDraft {
  const l = SAMPLE_LISTINGS[productId];
  return { ...l, keywords: [...l.keywords], bullets: [...l.bullets] };
}

export function mockMarketAdvice(product: Product, lang: Lang): string {
  const ranked = [...MARKETS].sort(
    (a, b) => Number(b.fit.includes(product.id)) - Number(a.fit.includes(product.id)),
  );
  const top = ranked[0];
  const second = ranked[1];
  if (lang === "tr") {
    return [
      `Önerilen ilk pazar: ${top.flag} ${top.name.tr}`,
      "",
      `Neden: ${product.nameTr} (${product.gsm} gr/m², MOQ ${product.moq} ${product.unitTr}), ${top.name.tr} pazarındaki alıcı profiline uyuyor. Tipik alıcı: ${top.buyer.tr}`,
      `Teklif şekli: ${top.incoterm} ile başla. ${top.incotermWhy.tr}`,
      `Ödeme: ${top.payment.tr}.`,
      `Dikkat: ${top.watchOut.tr}`,
      "",
      `İkinci seçenek: ${second.flag} ${second.name.tr} (${second.incoterm}).`,
      "",
      "Not: Bu öneri örnek notlara dayanır; kesin karar için güncel ihracat verisine bakılmalı.",
    ].join("\n");
  }
  return [
    `Suggested first market: ${top.flag} ${top.name.en}`,
    "",
    `Why: ${product.nameEn} (${product.gsm} GSM, MOQ ${product.moq} ${product.unitEn}) fits the typical buyer there. Typical buyers: ${top.buyer.en}`,
    `How to quote: start with ${top.incoterm}. ${top.incotermWhy.en}`,
    `Payment: ${top.payment.en}.`,
    `Watch out: ${top.watchOut.en}`,
    "",
    `Second option: ${second.flag} ${second.name.en} (${second.incoterm}).`,
    "",
    "Note: based on sample notes; check current export data before deciding.",
  ].join("\n");
}
