/**
 * Demo-mode outputs. Used when no ANTHROPIC_API_KEY is set, or when a live
 * call fails. Numbers always come from the calculator, never from the text.
 */
import type { Product } from "@/data/catalog";
import { MARKETS } from "@/data/markets";
import { SAMPLE_LISTINGS } from "@/data/listings";
import { SAMPLE_LISTINGS_AR } from "@/data/listings-ar";
import type { OutLang } from "@/lib/templates";
import type { ListingDraft } from "@/lib/listing";
import type { Lang } from "@/lib/i18n";


export function mockListing(productId: string, lang: OutLang = "en"): ListingDraft {
  const l = (lang === "ar" ? SAMPLE_LISTINGS_AR : SAMPLE_LISTINGS)[productId];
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
