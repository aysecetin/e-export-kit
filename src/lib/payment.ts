export type PaymentTerm = "tt" | "lc" | "ta";

/** English wording used on buyer-facing documents (reply, proforma). */
export const PAYMENT_EN: Record<PaymentTerm, string> = {
  tt: "T/T 30% advance, 70% balance before shipment",
  lc: "Irrevocable L/C at sight",
  ta: "Alibaba.com Trade Assurance",
};

/** Arabic wording for buyer replies written in Arabic. */
export const PAYMENT_AR: Record<PaymentTerm, string> = {
  tt: "تحويل بنكي (T/T): 30% مقدمًا و70% قبل الشحن",
  lc: "اعتماد مستندي (L/C) غير قابل للإلغاء عند الاطلاع",
  ta: "ضمان التجارة (Trade Assurance) عبر Alibaba.com",
};
