export type PaymentTerm = "tt" | "lc" | "ta";

/** English wording used on buyer-facing documents (reply, proforma). */
export const PAYMENT_EN: Record<PaymentTerm, string> = {
  tt: "T/T 30% advance, 70% balance before shipment",
  lc: "Irrevocable L/C at sight",
  ta: "Alibaba.com Trade Assurance",
};
