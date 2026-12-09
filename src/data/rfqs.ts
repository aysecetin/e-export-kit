import type { Incoterm, QuoteInput } from "@/lib/pricing";

/** What the inquiry tells us about the buyer (used by the opportunity score). */
export interface BuyerSignals {
  company: boolean; // company name given
  contactName: boolean; // full name of a person
  businessType: boolean; // what kind of business they are
  website: boolean; // website or verified buyer profile
}

/** Which details the inquiry already contains (used by the opportunity score). */
export interface RfqDetails {
  quantity: boolean;
  specs: boolean;
  destination: boolean;
  incoterm: boolean;
  timeline: boolean;
  payment: boolean;
}

/** Fictional buyer inquiries. Buyer names are invented. */
export interface Rfq {
  id: string;
  flag: string;
  countryCode: string;
  countryEn: string;
  countryTr: string;
  buyerCompany: string;
  buyerContact: string;
  /** How to greet the buyer in a reply: "Ms. Vogel", "Jessica". */
  greetingName: string;
  greetingNameAr: string;
  buyerType: { en: string; tr: string };
  buyerAddress: string;
  productId: string;
  quantity: number;
  incoterm: Incoterm;
  /** Destination port (CFR / CIF named place). */
  destPort: string;
  /** Final delivery address (DAP named place). */
  destPlace: string;
  /** ISO date-time (UTC). */
  receivedAt: string;
  subject: string;
  message: string;
  buyerSignals: BuyerSignals;
  details: RfqDetails;
  /** Clarifying questions for the first reply ({questions} in templates). */
  questions: { en: string[]; ar: string[] };
  /** One line that shows we read their message (used when personalizing templates). */
  personalNote: { en: string; ar: string };
  /** Default logistics costs for the calculator (USD, sample estimates). */
  logistics: Omit<QuoteInput, "quantity" | "exwUnitPrice" | "incoterm">;
}

export const RFQS: Rfq[] = [
  {
    id: "de-hotel",
    flag: "🇩🇪",
    countryCode: "DE",
    countryEn: "Germany",
    countryTr: "Almanya",
    buyerCompany: "Hotelbedarf Nord GmbH (sample)",
    buyerContact: "Ms. Katrin Vogel, Purchasing",
    greetingName: "Ms. Vogel",
    greetingNameAr: "السيدة فوغل",
    buyerType: { en: "Hotel supply distributor", tr: "Otel tedarikçisi" },
    buyerAddress: "Hamburg, Germany",
    productId: "hotel-set",
    quantity: 2000,
    incoterm: "CIF",
    destPort: "Hamburg",
    destPlace: "Buyer warehouse, Hamburg",
    receivedAt: "2026-12-09T08:10:00Z",
    subject: "RFQ: 2,000 white hotel towel sets, CIF Hamburg",
    message:
      "Hello,\n\nWe supply 4-star hotels in Northern Germany and are looking for a new towel supplier. We need 2,000 sets of white towels (hand, bath, face), 500 gsm or higher, 100% cotton, suitable for industrial laundry.\n\nPlease quote CIF Hamburg and tell us your production lead time. Can you send 2 sample sets before we place the order? We also need to know your payment terms.\n\nBest regards,\nKatrin Vogel",
    buyerSignals: {
      company: true,
      contactName: true,
      businessType: true,
      website: false,
    },
    details: {
      quantity: true,
      specs: true,
      destination: true,
      incoterm: true,
      timeline: false,
      payment: false,
    },
    questions: {
      en: [
        "Do you need a specific dobby border or woven logo, or plain white?",
        "Which test report does your customer require (for example OEKO-TEX type)?",
        "Is one 20' container per delivery fine, or do you prefer split shipments?",
      ],
      ar: [
        "هل تحتاجون إلى حافة دوبي أو شعار منسوج معين، أم أبيض سادة؟",
        "ما تقرير الاختبار الذي يطلبه عميلكم (مثل نوع OEKO-TEX)؟",
        "هل تناسبكم حاوية 20 قدمًا لكل شحنة، أم تفضلون شحنات مقسمة؟",
      ],
    },
    personalNote: {
      en: "Our 500 GSM set with a double-stitched hem is made for the industrial laundry your 4-star hotel customers use.",
      ar: "طقمنا بوزن 500 غرام/م² وحواف مزدوجة الخياطة مصمم للغسيل الصناعي الذي تستخدمه فنادق عملائكم.",
    },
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
    countryCode: "AE",
    countryEn: "United Arab Emirates",
    countryTr: "Birleşik Arap Emirlikleri",
    buyerCompany: "Al Waha Home Trading LLC (sample)",
    buyerContact: "Mr. Omar Haddad",
    greetingName: "Mr. Haddad",
    greetingNameAr: "السيد عمر حداد",
    buyerType: {
      en: "Wholesaler / re-exporter",
      tr: "Toptancı / yeniden ihracatçı",
    },
    buyerAddress: "Deira, Dubai, UAE",
    productId: "shawl-robe",
    quantity: 1200,
    incoterm: "FOB",
    destPort: "Jebel Ali",
    destPlace: "Buyer warehouse, Deira, Dubai",
    receivedAt: "2026-12-08T16:40:00Z",
    subject: "Inquiry - cotton bathrobes, mixed sizes, best FOB price",
    message:
      "Dear supplier,\n\nWe are wholesaler in Dubai, we sell to hotels and spas in GCC. Need 1200 pcs shawl collar bathrobe, white and grey, sizes M/L/XL mixed. Please give best FOB price and MOQ per color. Is logo embroidery possible and how much extra?\n\nWe can pay by T/T. Waiting your fast reply.\n\nOmar",
    buyerSignals: {
      company: true,
      contactName: true,
      businessType: true,
      website: false,
    },
    details: {
      quantity: true,
      specs: true,
      destination: true,
      incoterm: true,
      timeline: false,
      payment: true,
    },
    questions: {
      en: [
        "What is the color and size split (white / grey, M / L / XL)?",
        "For the logo: how many colors and what size? Embroidery adds about USD 0.60-0.90 per robe depending on stitch count.",
        "Will the goods go to Jebel Ali, and do you have your own forwarder in Izmir?",
      ],
      ar: [
        "ما توزيع الألوان والمقاسات (أبيض / رمادي، M / L / XL)؟",
        "بالنسبة للشعار: كم عدد الألوان وما المقاس؟ يضيف التطريز حوالي 0.60-0.90 دولار لكل روب حسب عدد الغرز.",
        "هل ستُشحن البضاعة إلى جبل علي، وهل لديكم وكيل شحن في إزمير؟",
      ],
    },
    personalNote: {
      en: "Mixed sizes and two colors in one order are no problem, and we embroider logos in-house for hotel and spa clients across the GCC.",
      ar: "يمكننا تجهيز مقاسات مختلطة ولونين في طلب واحد، ونقوم بتطريز الشعارات داخل مصنعنا لعملاء الفنادق والمنتجعات في دول الخليج.",
    },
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
    countryCode: "US",
    countryEn: "United States",
    countryTr: "ABD",
    buyerCompany: "Coastline Goods LLC (sample)",
    buyerContact: "Jessica Moore, Founder",
    greetingName: "Jessica",
    greetingNameAr: "جيسيكا",
    buyerType: {
      en: "Amazon FBA private-label seller",
      tr: "Amazon FBA özel marka satıcısı",
    },
    buyerAddress: "Austin, TX, USA",
    productId: "peshtemal",
    quantity: 600,
    incoterm: "DAP",
    destPort: "Houston",
    destPlace: "Amazon FBA warehouse, Dallas, TX",
    receivedAt: "2026-12-07T11:00:00Z",
    subject: "Private label Turkish towels for Amazon - DAP quote?",
    message:
      "Hi there!\n\nI run a small home brand on Amazon US and want to launch Turkish beach towels under my own label. First order would be around 600 pcs in 3 stripe colors, with my brand tag and a polybag with FNSKU labels.\n\nCould you quote DAP to an Amazon FBA warehouse in Texas? What's your lead time, and can you do a smaller test order? Also, do you have any test reports for the US market?\n\nThanks,\nJessica",
    buyerSignals: {
      company: true,
      contactName: true,
      businessType: true,
      website: false,
    },
    details: {
      quantity: true,
      specs: true,
      destination: true,
      incoterm: true,
      timeline: false,
      payment: false,
    },
    questions: {
      en: [
        "Can you share your brand tag artwork and the FNSKU label file?",
        "Which 3 stripe colors would you like? I can send our color card.",
        "Our MOQ is 300 pcs, so a 300 pcs test order is possible. Would you like a quote for that as well?",
      ],
      ar: [
        "هل يمكنكم مشاركة تصميم بطاقة العلامة التجارية وملف ملصق FNSKU؟",
        "ما ألوان الخطوط الثلاثة التي تفضلونها؟ يمكنني إرسال بطاقة الألوان لدينا.",
        "الحد الأدنى للطلب لدينا 300 قطعة، لذا يمكن تنفيذ طلب تجريبي بـ 300 قطعة. هل ترغبون في عرض سعر له أيضًا؟",
      ],
    },
    personalNote: {
      en: "We already pack for Amazon sellers: brand tag, polybag and FNSKU label are applied in our factory before shipping.",
      ar: "نحن نجهز الطلبات لبائعي أمازون: نضع بطاقة العلامة والكيس وملصق FNSKU في مصنعنا قبل الشحن.",
    },
    logistics: {
      exportClearance: 120,
      inlandTransport: 180,
      originPortCharges: 140,
      freight: 950,
      insuranceRate: 0.003,
      destinationDelivery: 480,
    },
  },
  {
    id: "sa-hotel",
    flag: "🇸🇦",
    countryCode: "SA",
    countryEn: "Saudi Arabia",
    countryTr: "Suudi Arabistan",
    buyerCompany: "Rawabi Hospitality Supplies (sample)",
    buyerContact: "Mr. Faisal Al-Harbi, Procurement Manager",
    greetingName: "Mr. Al-Harbi",
    greetingNameAr: "السيد فيصل الحربي",
    buyerType: {
      en: "Hotel pre-opening supplier",
      tr: "Otel açılış tedarikçisi",
    },
    buyerAddress: "Riyadh, Saudi Arabia",
    productId: "jacquard-bath",
    quantity: 3000,
    incoterm: "CFR",
    destPort: "Jeddah",
    destPlace: "Buyer warehouse, Riyadh",
    receivedAt: "2026-12-09T11:30:00Z",
    subject: "RFQ for hotel pre-opening: 3,000 bath towels 70x140, CFR Jeddah",
    message:
      "Dear Sir/Madam,\n\nRawabi Hospitality Supplies is preparing pre-opening linen for a 220-room hotel in Riyadh that opens in April 2027. We need 3,000 white bath towels, 70x140 cm, minimum 500 gsm, 100% cotton, with a woven border.\n\nPlease quote CFR Jeddah. Goods must arrive in Jeddah before 15 March 2027. Payment by irrevocable L/C at sight. Our company profile is on our website.\n\nRegards,\nFaisal Al-Harbi\nProcurement Manager",
    buyerSignals: {
      company: true,
      contactName: true,
      businessType: true,
      website: true,
    },
    details: {
      quantity: true,
      specs: true,
      destination: true,
      incoterm: true,
      timeline: true,
      payment: true,
    },
    questions: {
      en: [
        "Should the woven border be plain, or include the hotel name or logo?",
        "Which bank will open the L/C, and can you share the draft L/C text before it is issued?",
        "Do you also need hand and face towels for the same 220 rooms?",
      ],
      ar: [
        "هل تريدون الحافة المنسوجة سادة أم مع اسم الفندق أو شعاره؟",
        "ما البنك الذي سيفتح الاعتماد المستندي، وهل يمكنكم مشاركة مسودة نص الاعتماد قبل إصداره؟",
        "هل تحتاجون أيضًا إلى مناشف يد ووجه للغرف الـ 220 نفسها؟",
      ],
    },
    personalNote: {
      en: "A 30-day production slot after sample approval keeps your Jeddah arrival well before 15 March 2027.",
      ar: "مدة إنتاج 30 يومًا بعد اعتماد العينة تضمن وصول البضاعة إلى جدة قبل 15 مارس 2027 بوقت كافٍ.",
    },
    logistics: {
      exportClearance: 150,
      inlandTransport: 420,
      originPortCharges: 280,
      freight: 1350,
      insuranceRate: 0.003,
      destinationDelivery: 0,
    },
  },
  {
    id: "fr-boutique",
    flag: "🇫🇷",
    countryCode: "FR",
    countryEn: "France",
    countryTr: "Fransa",
    buyerCompany: "Not given (small boutique)",
    buyerContact: "Marc",
    greetingName: "Marc",
    greetingNameAr: "مارك",
    buyerType: { en: "Boutique (unclear)", tr: "Butik (belirsiz)" },
    buyerAddress: "France",
    productId: "waffle-robe",
    quantity: 80,
    incoterm: "DAP",
    destPort: "Marseille",
    destPlace: "Buyer address, France",
    receivedAt: "2026-12-05T09:15:00Z",
    subject: "price list?",
    message:
      "Bonjour, pls send price list and catalog for bathrobes. we are boutique. how much for 80 pcs? thanks\nMarc",
    buyerSignals: {
      company: false,
      contactName: false,
      businessType: true,
      website: false,
    },
    details: {
      quantity: true,
      specs: false,
      destination: false,
      incoterm: false,
      timeline: false,
      payment: false,
    },
    questions: {
      en: [
        "Could you share your shop name and website, so we can suggest the right models?",
        "Our MOQ for this robe is 200 pcs. Would a mixed order of robes and peshtemals reaching that quantity work for you?",
        "Which city should we deliver to, and by when?",
      ],
      ar: [
        "هل يمكنكم مشاركة اسم متجركم وموقعه الإلكتروني لنقترح الموديلات المناسبة؟",
        "الحد الأدنى للطلب لهذا الروب 200 قطعة. هل يناسبكم طلب مختلط من الأرواب والمناشف التركية يصل إلى هذه الكمية؟",
        "إلى أي مدينة نرسل الطلب، وما الموعد المطلوب؟",
      ],
    },
    personalNote: {
      en: "For a boutique, our light waffle robe is a good start, and we can suggest a mixed first order close to our MOQ.",
      ar: "بالنسبة لمتجر بوتيك، يعد روب الوافل الخفيف بداية جيدة، ويمكننا اقتراح طلب أول مختلط قريب من الحد الأدنى للطلب.",
    },
    logistics: {
      exportClearance: 100,
      inlandTransport: 60,
      originPortCharges: 0,
      freight: 380,
      insuranceRate: 0.003,
      destinationDelivery: 90,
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
