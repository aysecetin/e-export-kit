import type { Incoterm } from "@/lib/pricing";

type L = { en: string; tr: string };

/** Sample / estimated practice notes. Not official statistics. */
export interface Market {
  id: string;
  flag: string;
  name: L;
  demand: L;
  buyer: L;
  incoterm: Incoterm;
  incotermWhy: L;
  payment: L;
  watchOut: L;
  fit: string[]; // product ids that fit this market well
}

export const MARKETS: Market[] = [
  {
    id: "de",
    flag: "🇩🇪",
    name: { en: "Germany", tr: "Almanya" },
    demand: {
      en: "Steady demand from hotel supply and home retail; buyers pay for durability and certified materials.",
      tr: "Otel tedariki ve ev tekstili perakendesinden istikrarlı talep; alıcılar dayanıklılığa ve belgeli malzemeye para öder.",
    },
    buyer: {
      en: "Hotel supply distributors, mid-size home-textile brands, discount chains with strict specs.",
      tr: "Otel tedarikçileri, orta ölçekli ev tekstili markaları, şartnamesi sıkı indirim zincirleri.",
    },
    incoterm: "CIF",
    incotermWhy: {
      en: "Smaller importers like a landed-at-port price; larger ones often ask FOB and use their own forwarder.",
      tr: "Küçük ithalatçılar limana kadar fiyat ister; büyükler çoğu zaman FOB isteyip kendi forwarder'ını kullanır.",
    },
    payment: { en: "T/T 30/70, later open account for repeat buyers", tr: "T/T 30/70, düzenli alıcıya ileride açık hesap" },
    watchOut: {
      en: "Test reports (e.g. OEKO-TEX type), exact GSM tolerance and on-time delivery are checked closely.",
      tr: "Test raporları (OEKO-TEX benzeri), gramaj toleransı ve zamanında teslim yakından kontrol edilir.",
    },
    fit: ["hotel-set", "jacquard-bath", "shawl-robe"],
  },
  {
    id: "us",
    flag: "🇺🇸",
    name: { en: "United States", tr: "ABD" },
    demand: {
      en: "Large e-commerce demand; Turkish towels and peshtemals sell well as a 'premium natural' category.",
      tr: "Büyük e-ticaret talebi; Türk havlusu ve peştemal 'premium doğal' kategori olarak iyi satıyor.",
    },
    buyer: {
      en: "Amazon / Shopify private-label sellers, boutique brands, some hospitality distributors.",
      tr: "Amazon / Shopify özel marka satıcıları, butik markalar, bazı otel tedarikçileri.",
    },
    incoterm: "DAP",
    incotermWhy: {
      en: "Small sellers want a delivered price to a warehouse; they rarely have their own forwarder.",
      tr: "Küçük satıcılar depoya teslim fiyat ister; çoğunun kendi forwarder'ı yoktur.",
    },
    payment: { en: "Trade Assurance or T/T 50/50 for first orders", tr: "İlk siparişte Trade Assurance ya da T/T 50/50" },
    watchOut: {
      en: "Small first orders, labeling rules (country of origin, fiber content), FBA prep and import duty are on the buyer.",
      tr: "Küçük ilk siparişler, etiket kuralları (menşe, elyaf içeriği), FBA hazırlığı; gümrük vergisi alıcıda.",
    },
    fit: ["peshtemal", "baby-hooded", "waffle-robe"],
  },
  {
    id: "ae",
    flag: "🇦🇪",
    name: { en: "United Arab Emirates", tr: "Birleşik Arap Emirlikleri" },
    demand: {
      en: "Hotel growth and re-export to the Gulf and Africa; price and speed matter most.",
      tr: "Otel yatırımları ve Körfez ile Afrika'ya yeniden ihracat; en çok fiyat ve hız önemli.",
    },
    buyer: {
      en: "Dubai wholesalers and trading companies, hotel pre-opening suppliers.",
      tr: "Dubai'deki toptancılar ve dış ticaret şirketleri, otel açılış tedarikçileri.",
    },
    incoterm: "FOB",
    incotermWhy: {
      en: "Traders usually book their own freight to Jebel Ali and compare FOB prices across countries.",
      tr: "Tüccarlar genelde Jebel Ali'ye navlunu kendisi ayarlar ve ülkeler arasında FOB fiyat karşılaştırır.",
    },
    payment: { en: "T/T 30/70; L/C for large orders", tr: "T/T 30/70; büyük siparişte L/C" },
    watchOut: {
      en: "Hard price negotiation and mixed-container requests; agree on color and size split in writing.",
      tr: "Sert fiyat pazarlığı ve karışık konteyner talebi; renk ve beden dağılımını yazılı netleştir.",
    },
    fit: ["shawl-robe", "hotel-set", "jacquard-bath"],
  },
  {
    id: "uk",
    flag: "🇬🇧",
    name: { en: "United Kingdom", tr: "Birleşik Krallık" },
    demand: {
      en: "Home and gift retail; seasonal peaks before summer and Christmas.",
      tr: "Ev ve hediyelik perakendesi; yaz ve yılbaşı öncesi sezonluk zirveler.",
    },
    buyer: {
      en: "Online home brands, gift shops, spa and boutique hotel suppliers.",
      tr: "Online ev markaları, hediyelik mağazaları, spa ve butik otel tedarikçileri.",
    },
    incoterm: "FCA",
    incotermWhy: {
      en: "Mixed small shipments by road/groupage; FCA at a forwarder's warehouse keeps the handover clear.",
      tr: "Karayolu / parsiyel küçük sevkiyatlar; forwarder deposunda FCA teslim noktasını netleştirir.",
    },
    payment: { en: "T/T 30/70 or Trade Assurance", tr: "T/T 30/70 ya da Trade Assurance" },
    watchOut: {
      en: "Post-Brexit customs paperwork and the UK's own product-labeling rules; plan for seasonal deadlines.",
      tr: "Brexit sonrası gümrük evrakı ve İngiltere'ye özgü etiket kuralları; sezon teslim tarihlerini planla.",
    },
    fit: ["peshtemal", "waffle-robe", "baby-hooded", "jacquard-bath"],
  },
];
