/**
 * Reply template library for the RFQ Desk. Templates hold {variables}; the
 * values come from the inquiry, the catalog and the price calculator, so a
 * filled template never contains a guessed number. Pure functions.
 */
import { COMPANY, type Product } from "@/data/catalog";
import type { Rfq } from "@/data/rfqs";
import { PAYMENT_AR, PAYMENT_EN, type PaymentTerm } from "@/lib/payment";
import { cartonsNeeded, type Quote } from "@/lib/pricing";

export const TEMPLATE_IDS = ["first-reply", "sample-offer", "price-negotiation", "follow-up"] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export const OUT_LANGS = ["en", "ar"] as const;
export type OutLang = (typeof OUT_LANGS)[number];

export const TEMPLATE_VARS = [
  "buyer",
  "company",
  "subject",
  "seller",
  "product",
  "sku",
  "material",
  "gsm",
  "size",
  "qty",
  "qtyUp",
  "unit",
  "unitSingular",
  "cartons",
  "moq",
  "unitPrice",
  "total",
  "incoterm",
  "place",
  "leadTime",
  "payment",
  "validity",
  "questions",
] as const;
export type TemplateVar = (typeof TEMPLATE_VARS)[number];
export type TemplateVars = Record<TemplateVar, string>;

const EN: Record<TemplateId, string> = {
  "first-reply": `Subject: Re: {subject}

Dear {buyer},

Thank you for your inquiry and for considering {seller}. We are a towel and bathrobe manufacturer in Denizli, Turkey, and your request matches our {product} ({sku}).

Product: {product}, {material}, {gsm} GSM, {size} cm
Quantity: {qty} {unit} ({cartons} cartons)
Price: {unitPrice} per {unitSingular}, {incoterm} {place} (total {total})
MOQ: {moq} {unit}
Production lead time: {leadTime} days after sample approval and deposit
Payment: {payment}

Samples: we can send samples by express courier within 5 working days. The sample cost is refunded on your first order.

To finalize the offer, could you confirm:
{questions}

I will send the proforma invoice as soon as these points are clear. This offer is valid for {validity} days.

Best regards,
Export Department
{seller}`,

  "sample-offer": `Subject: Samples for {product} - {company}

Dear {buyer},

Thank you for your interest in our {product} ({sku}). Before you place the order of {qty} {unit}, we would be happy to send samples, so you can check the quality, the weight ({gsm} GSM) and the finish yourself.

Sample plan:
- Items: 2 pieces in the color and size you need
- Dispatch: within 5 working days by express courier
- Cost: the sample and courier cost is refunded on your first order
- Your order price stays {unitPrice} per {unitSingular}, {incoterm} {place}, for {validity} days

Please send me your full delivery address and a phone number for the courier. If you have your own courier account, we can use it.

Best regards,
Export Department
{seller}`,

  "price-negotiation": `Subject: Re: price for {product}

Dear {buyer},

Thank you for your feedback on our offer. We understand that price is important for your business.

Our price of {unitPrice} per {unitSingular} ({incoterm} {place}) is based on {material}, {gsm} GSM, made for long use. We do not want to lower the quality, but we can look at these options:
1. Larger quantity: from {qtyUp} {unit}, we can review the unit price.
2. Simpler packing or a lighter weight, if this fits your market.
3. A different Incoterm, for example FOB Izmir with your own forwarder.

Which option works best for you? If you share your target price, I will check it with our production team today.

Best regards,
Export Department
{seller}`,

  "follow-up": `Subject: Follow-up: {subject}

Dear {buyer},

I hope you are well. I am following up on our offer from 3 days ago for {qty} {unit} of {product}, {incoterm} {place}, total {total}.

Do you have any questions about the price, the samples or the lead time ({leadTime} days)? I am happy to adjust the offer if your quantity or delivery plan has changed.

The offer is valid for {validity} days. If it helps, we can schedule a short call this week.

Best regards,
Export Department
{seller}`,
};

const AR: Record<TemplateId, string> = {
  "first-reply": `الموضوع: رد: {subject}

{buyer}، تحية طيبة وبعد،

نشكركم على استفساركم واهتمامكم بشركة {seller}. نحن مصنع مناشف وأرواب حمام في دنيزلي، تركيا، وطلبكم يتوافق مع منتجنا {product} ({sku}).

المنتج: {product}، {material}، {gsm} غرام/م²، {size} سم
الكمية: {qty} {unit} ({cartons} كرتونة)
السعر: {unitPrice} لكل {unitSingular}، {incoterm} {place} (الإجمالي {total})
الحد الأدنى للطلب: {moq} {unit}
مدة الإنتاج: {leadTime} يومًا بعد اعتماد العينة واستلام الدفعة المقدمة
الدفع: {payment}

العينات: يمكننا إرسال عينات بالبريد السريع خلال 5 أيام عمل، وتُسترد تكلفة العينة عند أول طلب.

لإتمام العرض، نرجو تأكيد ما يلي:
{questions}

سنرسل الفاتورة المبدئية فور توضيح هذه النقاط. هذا العرض صالح لمدة {validity} يومًا.

مع أطيب التحيات،
قسم التصدير
{seller}`,

  "sample-offer": `الموضوع: عينات {product} - {company}

{buyer}، تحية طيبة وبعد،

نشكركم على اهتمامكم بمنتجنا {product} ({sku}). قبل طلب {qty} {unit}، يسعدنا إرسال عينات لتتحققوا بأنفسكم من الجودة والوزن ({gsm} غرام/م²) والتشطيب.

خطة العينات:
- القطع: قطعتان باللون والمقاس المطلوبين
- الإرسال: خلال 5 أيام عمل بالبريد السريع
- التكلفة: تُسترد تكلفة العينة والشحن عند أول طلب
- يبقى سعر طلبكم {unitPrice} لكل {unitSingular}، {incoterm} {place}، لمدة {validity} يومًا

نرجو إرسال عنوان التسليم الكامل ورقم هاتف لشركة الشحن. وإذا كان لديكم حساب لدى شركة بريد سريع، يمكننا استخدامه.

مع أطيب التحيات،
قسم التصدير
{seller}`,

  "price-negotiation": `الموضوع: رد: سعر {product}

{buyer}، تحية طيبة وبعد،

نشكركم على ملاحظاتكم حول عرضنا، ونتفهم أهمية السعر لأعمالكم.

سعرنا {unitPrice} لكل {unitSingular} ({incoterm} {place}) مبني على {material} بوزن {gsm} غرام/م² للاستخدام الطويل. لا نرغب في خفض الجودة، لكن يمكننا دراسة الخيارات التالية:
1. كمية أكبر: من {qtyUp} {unit} يمكننا مراجعة سعر الوحدة.
2. تغليف أبسط أو وزن أخف إذا كان يناسب سوقكم.
3. شرط تسليم مختلف، مثل FOB إزمير مع وكيل الشحن الخاص بكم.

أي خيار يناسبكم أكثر؟ إذا شاركتمونا السعر المستهدف، سأراجعه مع فريق الإنتاج اليوم.

مع أطيب التحيات،
قسم التصدير
{seller}`,

  "follow-up": `الموضوع: متابعة: {subject}

{buyer}، تحية طيبة وبعد،

أتمنى أن تكونوا بخير. أتابع معكم عرضنا المرسل قبل 3 أيام لـ {qty} {unit} من {product}، {incoterm} {place}، بإجمالي {total}.

هل لديكم أي أسئلة حول السعر أو العينات أو مدة الإنتاج ({leadTime} يومًا)؟ يسعدنا تعديل العرض إذا تغيرت الكمية أو خطة التسليم.

العرض صالح لمدة {validity} يومًا، ويمكننا ترتيب مكالمة قصيرة هذا الأسبوع إذا كان ذلك مفيدًا.

مع أطيب التحيات،
قسم التصدير
{seller}`,
};

export const TEMPLATES: Record<OutLang, Record<TemplateId, string>> = { en: EN, ar: AR };

const VAR_RE = /\{(\w+)\}/g;

/** Variables a template uses, in order of first appearance. */
export function templateVarsUsed(template: string): string[] {
  return [...new Set([...template.matchAll(VAR_RE)].map((m) => m[1]))];
}

/** Replaces {variables}. Unknown variables are left as they are, so they stay visible. */
export function fillTemplate(template: string, vars: Partial<Record<string, string>>): string {
  return template.replace(VAR_RE, (whole, k: string) => vars[k] ?? whole);
}

/** {variables} still left in a text (should be empty before sending). */
export function unfilledVars(text: string): string[] {
  return templateVarsUsed(text);
}

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
const int = (n: number) => new Intl.NumberFormat("en-US").format(n);

export interface TemplateContext {
  rfq: Rfq;
  product: Product;
  quote: Quote;
  namedPlace: string;
  payment: PaymentTerm;
  validityDays: number;
  lang: OutLang;
}

export function templateVars({ rfq, product, quote, namedPlace, payment, validityDays, lang }: TemplateContext): TemplateVars {
  const sets = product.unitEn === "sets";
  const ar = lang === "ar";
  return {
    buyer: ar ? rfq.greetingNameAr : rfq.greetingName,
    company: rfq.buyerCompany.replace(" (sample)", ""),
    subject: rfq.subject,
    seller: COMPANY.name,
    product: product.nameEn,
    sku: product.sku,
    material: product.materialEn,
    gsm: String(product.gsm),
    size: product.sizeCm,
    qty: int(quote.quantity),
    qtyUp: int(Math.max(quote.quantity * 2, product.moq * 2)),
    unit: ar ? (sets ? "طقم" : "قطعة") : product.unitEn,
    unitSingular: ar ? (sets ? "طقم" : "قطعة") : sets ? "set" : "pc",
    cartons: int(cartonsNeeded(quote.quantity, product.unitsPerCarton)),
    moq: int(product.moq),
    unitPrice: usd(quote.unitPrice),
    total: usd(quote.total),
    incoterm: quote.incoterm,
    place: namedPlace,
    leadTime: String(product.leadTimeDays),
    payment: (ar ? PAYMENT_AR : PAYMENT_EN)[payment],
    validity: String(validityDays),
    questions: rfq.questions[lang].map((q, i) => `${i + 1}. ${q}`).join("\n"),
  };
}

export function renderTemplate(id: TemplateId, ctx: TemplateContext): string {
  return fillTemplate(TEMPLATES[ctx.lang][id], templateVars(ctx));
}

/**
 * Demo-mode personalisation: adds the line that shows we read this buyer's
 * message right after the opening paragraph. Numbers are untouched.
 */
export function personalize(filled: string, rfq: Rfq, lang: OutLang): string {
  const paras = filled.split("\n\n");
  // [0] subject, [1] greeting, [2] opening paragraph
  if (paras.length < 3) return filled;
  return [...paras.slice(0, 3), rfq.personalNote[lang], ...paras.slice(3)].join("\n\n");
}
