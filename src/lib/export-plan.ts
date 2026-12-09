/**
 * "48h Export Plan": a one-page export pre-analysis for a manufacturer,
 * built from a short form. Pure and rule-based, so the same form always gives
 * the same plan; AI only writes the short analyst note on top.
 * Market weights are sample estimates for practice, not statistics.
 */
import { CATALOG, COMPANY, getProduct } from "@/data/catalog";
import { SAMPLE_LISTINGS } from "@/data/listings";
import { MARKETS } from "@/data/markets";
import type { Incoterm } from "@/lib/pricing";

type L = { en: string; tr: string };
export type PlanLang = keyof L;

export const PRODUCT_GROUPS = ["bath-towels", "beach-towels", "bathrobes", "hotel-linen", "baby"] as const;
export type ProductGroup = (typeof PRODUCT_GROUPS)[number];
export const GOALS = ["first-orders", "new-markets", "private-label", "hotel-projects"] as const;
export type Goal = (typeof GOALS)[number];
export const CERTS = ["oeko-tex", "gots", "bsci", "iso9001"] as const;
export type Cert = (typeof CERTS)[number];

export const GROUP_LABEL: Record<ProductGroup, L> = {
  "bath-towels": { en: "bath towels", tr: "banyo havlusu" },
  "beach-towels": { en: "beach towels and peshtemals", tr: "plaj havlusu ve peştemal" },
  bathrobes: { en: "bathrobes", tr: "bornoz" },
  "hotel-linen": { en: "hotel towels", tr: "otel havlusu" },
  baby: { en: "baby towels", tr: "bebek havlusu" },
};
export const GOAL_LABEL: Record<Goal, L> = {
  "first-orders": { en: "first export orders, fast", tr: "hızlı ilk ihracat siparişi" },
  "new-markets": { en: "open new markets", tr: "yeni pazar açmak" },
  "private-label": { en: "private-label (OEM) buyers", tr: "özel marka (OEM) alıcıları" },
  "hotel-projects": { en: "hotel and project sales", tr: "otel ve proje satışı" },
};
export const CERT_LABEL: Record<Cert, string> = { "oeko-tex": "OEKO-TEX", gots: "GOTS", bsci: "BSCI", iso9001: "ISO 9001" };

export interface ExportPlanInput {
  company: string;
  productGroup: ProductGroup;
  /** Monthly production capacity, pieces. */
  capacity: number;
  /** Country codes already exported to. */
  currentCountries: string[];
  certificates: Cert[];
  goal: Goal;
}

export const DEFAULT_PLAN_INPUT: ExportPlanInput = {
  company: COMPANY.name,
  productGroup: "bath-towels",
  capacity: 12000,
  currentCountries: ["DE"],
  certificates: ["oeko-tex"],
  goal: "new-markets",
};

interface Candidate {
  code: string;
  flag: string;
  name: L;
  incoterm: Incoterm;
  payment: L;
  watchOut: L;
  fit: Record<ProductGroup, number>; // 0–3
  certBoost: Cert | null; // certificate buyers there often ask for
  goals: Goal[];
  minCapacity: number;
  gulf: boolean;
}

const fromMarket = (id: string) => {
  const m = MARKETS.find((x) => x.id === id);
  if (!m) throw new Error(`Unknown market ${id}`);
  return { flag: m.flag, name: m.name, incoterm: m.incoterm, payment: m.payment, watchOut: m.watchOut };
};

export const CANDIDATES: Candidate[] = [
  {
    code: "DE",
    ...fromMarket("de"),
    fit: { "bath-towels": 3, "beach-towels": 2, bathrobes: 3, "hotel-linen": 3, baby: 2 },
    certBoost: "oeko-tex",
    goals: ["hotel-projects", "new-markets"],
    minCapacity: 5000,
    gulf: false,
  },
  {
    code: "GB",
    ...fromMarket("uk"),
    fit: { "bath-towels": 2, "beach-towels": 2, bathrobes: 3, "hotel-linen": 2, baby: 2 },
    certBoost: "oeko-tex",
    goals: ["private-label", "new-markets"],
    minCapacity: 4000,
    gulf: false,
  },
  {
    code: "NL",
    flag: "🇳🇱",
    name: { en: "Netherlands", tr: "Hollanda" },
    incoterm: "FOB",
    payment: { en: "T/T 30/70", tr: "T/T 30/70" },
    watchOut: {
      en: "Many buyers re-sell across the EU; expect questions about sustainability and test reports.",
      tr: "Alıcıların çoğu AB içinde yeniden satar; sürdürülebilirlik ve test raporu soruları beklenir.",
    },
    fit: { "bath-towels": 2, "beach-towels": 3, bathrobes: 2, "hotel-linen": 2, baby: 2 },
    certBoost: "oeko-tex",
    goals: ["private-label", "new-markets"],
    minCapacity: 4000,
    gulf: false,
  },
  {
    code: "US",
    ...fromMarket("us"),
    fit: { "bath-towels": 2, "beach-towels": 3, bathrobes: 2, "hotel-linen": 1, baby: 3 },
    certBoost: null,
    goals: ["private-label", "new-markets"],
    minCapacity: 8000,
    gulf: false,
  },
  {
    code: "AE",
    ...fromMarket("ae"),
    fit: { "bath-towels": 2, "beach-towels": 1, bathrobes: 3, "hotel-linen": 3, baby: 1 },
    certBoost: null,
    goals: ["first-orders", "hotel-projects"],
    minCapacity: 3000,
    gulf: true,
  },
  {
    code: "SA",
    flag: "🇸🇦",
    name: { en: "Saudi Arabia", tr: "Suudi Arabistan" },
    incoterm: "CFR",
    payment: { en: "L/C at sight for first orders, then T/T", tr: "İlk siparişlerde görüldüğünde ödemeli L/C, sonra T/T" },
    watchOut: {
      en: "Hotel projects have fixed opening dates, so late delivery is the main risk. Arabic product content helps.",
      tr: "Otel projelerinin açılış tarihi sabittir; gecikme en büyük risktir. Arapça ürün içeriği fark yaratır.",
    },
    fit: { "bath-towels": 3, "beach-towels": 1, bathrobes: 2, "hotel-linen": 3, baby: 1 },
    certBoost: null,
    goals: ["first-orders", "hotel-projects"],
    minCapacity: 4000,
    gulf: true,
  },
];

export const COUNTRY_OPTIONS = CANDIDATES.map((c) => ({ code: c.code, flag: c.flag, name: c.name }));

export interface MarketPick {
  code: string;
  flag: string;
  name: L;
  score: number;
  reasons: L[];
  incoterm: Incoterm;
  payment: L;
  watchOut: L;
}

export function scoreMarket(c: Candidate, input: ExportPlanInput): MarketPick {
  const group = GROUP_LABEL[input.productGroup];
  const reasons: L[] = [];
  const fit = c.fit[input.productGroup];
  let score = fit * 10;
  reasons.push(
    fit >= 3
      ? { en: `Strong demand for ${group.en}`, tr: `${group.tr} için güçlü talep` }
      : fit === 2
        ? { en: `Good demand for ${group.en}`, tr: `${group.tr} için iyi talep` }
        : { en: `Limited demand for ${group.en}`, tr: `${group.tr} için sınırlı talep` },
  );
  if (c.certBoost) {
    const name = CERT_LABEL[c.certBoost];
    if (input.certificates.includes(c.certBoost)) {
      score += 4;
      reasons.push({ en: `Your ${name} certificate is valued here`, tr: `${name} belgen burada değer görür` });
    } else {
      score -= 3;
      reasons.push({ en: `Buyers often ask for ${name}; plan for it`, tr: `Alıcılar sık sık ${name} ister; başvuruyu planla` });
    }
  }
  if (c.goals.includes(input.goal)) {
    score += 6;
    reasons.push({ en: `Fits your goal: ${GOAL_LABEL[input.goal].en}`, tr: `Hedefinle uyumlu: ${GOAL_LABEL[input.goal].tr}` });
  }
  if (input.capacity < c.minCapacity) {
    score -= 8;
    reasons.push({ en: "Your capacity may be low for typical orders here", tr: "Kapasiten buradaki tipik siparişler için düşük kalabilir" });
  }
  return { code: c.code, flag: c.flag, name: c.name, score, reasons, incoterm: c.incoterm, payment: c.payment, watchOut: c.watchOut };
}

/** Top 3 new markets. Countries already exported to are kept apart, not re-recommended. */
export function pickMarkets(input: ExportPlanInput): { picks: MarketPick[]; active: MarketPick[] } {
  const scored = CANDIDATES.map((c) => scoreMarket(c, input));
  const isActive = (m: MarketPick) => input.currentCountries.includes(m.code);
  const fresh = scored.filter((m) => !isActive(m)).sort((a, b) => b.score - a.score);
  return { picks: fresh.slice(0, 3), active: scored.filter(isActive) };
}

const PRODUCT_ORDER: Record<ProductGroup, string[]> = {
  "bath-towels": ["jacquard-bath", "hotel-set", "peshtemal", "baby-hooded", "shawl-robe"],
  "beach-towels": ["peshtemal", "jacquard-bath", "waffle-robe", "baby-hooded", "hotel-set"],
  bathrobes: ["shawl-robe", "waffle-robe", "jacquard-bath", "peshtemal", "hotel-set"],
  "hotel-linen": ["hotel-set", "jacquard-bath", "shawl-robe", "waffle-robe", "peshtemal"],
  baby: ["baby-hooded", "jacquard-bath", "peshtemal", "waffle-robe", "shawl-robe"],
};

export interface ListingPick {
  productId: string;
  keyword: string;
  keywordAr: string | null;
  title: string;
}

export interface AdPlan {
  dailyUsd: number;
  productIds: string[];
  keywords: string[];
  countries: string[];
  reviewAfterDays: number;
}

export interface RoadmapWeek {
  week: number;
  task: L;
}

export interface ExportPlan {
  input: ExportPlanInput;
  markets: MarketPick[];
  activeMarkets: MarketPick[];
  listings: ListingPick[];
  ads: AdPlan;
  roadmap: RoadmapWeek[];
  needsArabic: boolean;
  missingEuCert: boolean;
}

export function dailyAdBudget(capacity: number): number {
  if (capacity < 5000) return 10;
  if (capacity < 15000) return 20;
  return 30;
}

export function buildExportPlan(input: ExportPlanInput): ExportPlan {
  const { picks, active } = pickMarkets(input);
  const needsArabic = picks.some((m) => CANDIDATES.find((c) => c.code === m.code)?.gulf);
  const missingEuCert =
    !input.certificates.includes("oeko-tex") && picks.some((m) => CANDIDATES.find((c) => c.code === m.code)?.certBoost === "oeko-tex");

  const productIds = PRODUCT_ORDER[input.productGroup].filter((id) => CATALOG.some((p) => p.id === id)).slice(0, 5);
  const listings: ListingPick[] = productIds.map((id) => {
    const p = getProduct(id);
    return { productId: id, keyword: p.primaryKeyword, keywordAr: needsArabic ? p.primaryKeywordAr : null, title: SAMPLE_LISTINGS[id].title };
  });

  const adProducts = productIds.slice(0, 2);
  const ads: AdPlan = {
    dailyUsd: dailyAdBudget(input.capacity),
    productIds: adProducts,
    keywords: adProducts.flatMap((id) => SAMPLE_LISTINGS[id].keywords.slice(0, 3)),
    countries: picks.map((m) => m.code),
    reviewAfterDays: 14,
  };

  const lead = getProduct(productIds[0]);
  const m1 = picks[0];
  const goalExtra: Record<Goal, L> = {
    "first-orders": { en: "Offer a mixed trial order at MOQ to the best two leads.", tr: "En iyi iki alıcıya MOQ seviyesinde karma deneme siparişi öner." },
    "new-markets": {
      en: `Answer every RFQ from the target markets within 24 hours, ${m1?.name.en ?? "the first market"} first.`,
      tr: `Hedef pazarlardan gelen her RFQ'yu 24 saat içinde yanıtla; öncelik: ${m1?.name.tr ?? "ilk pazar"}.`,
    },
    "private-label": { en: "Add private-label packing and logo options to the top 5 listings.", tr: "İlk 5 listelemeye özel marka ambalaj ve logo seçeneklerini ekle." },
    "hotel-projects": { en: "Prepare a hotel project catalogue with set prices and lead times.", tr: "Set fiyatları ve üretim süreleriyle bir otel proje kataloğu hazırla." },
  };

  const roadmap: RoadmapWeek[] = [
    {
      week: 1,
      task: {
        en: "Store setup: Gold Supplier membership, company profile, verification documents.",
        tr: "Mağaza kurulumu: Gold Supplier üyeliği, firma profili, doğrulama belgeleri.",
      },
    },
    {
      week: 2,
      task: {
        en: `Showroom: banner, categories and the first 5 listings in English, led by ${lead.nameEn}.`,
        tr: `Showroom: banner, kategoriler ve ${lead.nameTr} başta olmak üzere ilk 5 İngilizce listeleme.`,
      },
    },
    {
      week: 3,
      task: needsArabic
        ? { en: "Arabic versions of the top 5 listings for Gulf buyers.", tr: "Körfez alıcıları için ilk 5 listelemenin Arapça versiyonu." }
        : { en: "5 more listings built on long-tail keywords.", tr: "Uzun kuyruk anahtar kelimelerle 5 yeni listeleme." },
    },
    {
      week: 4,
      task: {
        en: `Start KWA ads at USD ${ads.dailyUsd}/day on the top 2 products; set up RFQ reply templates.`,
        tr: `İlk 2 üründe günlük ${ads.dailyUsd} USD ile KWA reklamını başlat; RFQ yanıt şablonlarını kur.`,
      },
    },
    {
      week: 5,
      task: missingEuCert
        ? { en: "Turn on Trade Assurance; start the OEKO-TEX application for EU buyers.", tr: "Trade Assurance'ı aç; AB alıcıları için OEKO-TEX başvurusunu başlat." }
        : { en: "Turn on Trade Assurance on all listings; publish a clear sample policy.", tr: "Tüm listelemelerde Trade Assurance'ı aç; net bir numune politikası yayınla." },
    },
    {
      week: 6,
      task: {
        en: `Review ads: pause keywords without clicks, raise bids on those bringing inquiries. ${goalExtra[input.goal].en}`,
        tr: `Reklamı gözden geçir: tıklama almayan kelimeleri durdur, inquiry getirenlerde teklifi artır. ${goalExtra[input.goal].tr}`,
      },
    },
    {
      week: 7,
      task: {
        en: "Buyer follow-up: day-3 follow-up on open inquiries, samples to the best leads.",
        tr: "Alıcı takibi: açık inquiry'lere 3. gün takibi, en iyi adaylara numune.",
      },
    },
    {
      week: 8,
      task: {
        en: "Monthly report: KPIs, strongest and weakest product, next month's plan.",
        tr: "Aylık rapor: KPI'lar, en güçlü ve en zayıf ürün, gelecek ayın planı.",
      },
    },
  ];

  return { input, markets: picks, activeMarkets: active, listings, ads, roadmap, needsArabic, missingEuCert };
}

/** Demo-mode analyst note. Live mode asks Claude to write it from the same plan. */
export function planSummary(plan: ExportPlan, lang: PlanLang): string {
  const [a, b, c] = plan.markets;
  const lead = getProduct(plan.listings[0].productId);
  const name = plan.input.company.trim() || COMPANY.name;
  const gap = plan.missingEuCert
    ? { en: "the missing OEKO-TEX certificate for EU buyers", tr: "AB alıcıları için eksik OEKO-TEX belgesi" }
    : plan.needsArabic
      ? { en: "Arabic product content for Gulf buyers", tr: "Körfez alıcıları için Arapça ürün içeriği" }
      : { en: "reply speed: answer every inquiry within 24 hours", tr: "yanıt hızı: her inquiry'yi 24 saat içinde yanıtlamak" };
  const others = [b, c].filter(Boolean);
  if (lang === "tr") {
    return [
      `${name} için ilk hedef pazar ${a ? `${a.flag} ${a.name.tr}` : "-"}${others.length ? `, ardından ${others.map((m) => `${m.flag} ${m.name.tr}`).join(" ve ")}` : ""}.`,
      `Mağazanın vitrin ürünü ${lead.nameTr} olmalı; reklam bütçesi ilk iki ürüne günlük ${plan.ads.dailyUsd} USD ile başlar ve ${plan.ads.reviewAfterDays} gün sonra gözden geçirilir.`,
      `En büyük açık: ${gap.tr}.`,
      "Not: Pazar ağırlıkları örnek tahminlerdir; karar öncesi güncel ihracat verisine bakılmalı.",
    ].join(" ");
  }
  return [
    `${name} should start with ${a ? `${a.flag} ${a.name.en}` : "-"}${others.length ? `, then ${others.map((m) => `${m.flag} ${m.name.en}`).join(" and ")}` : ""}.`,
    `Lead the store with ${lead.nameEn}; ads start at USD ${plan.ads.dailyUsd}/day on the top two products and are reviewed after ${plan.ads.reviewAfterDays} days.`,
    `Biggest gap: ${gap.en}.`,
    "Note: market weights are sample estimates; check current export data before deciding.",
  ].join(" ");
}
