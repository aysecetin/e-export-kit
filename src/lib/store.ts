"use client";

import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { DICTS, type Lang } from "./i18n";
import type { Incoterm } from "./pricing";
import type { ListingDraft } from "./listing";
import type { PaymentTerm } from "./payment";
import type { OutLang, TemplateId } from "./templates";
import { DEFAULT_PLAN_INPUT, type ExportPlanInput } from "./export-plan";

/** localStorage that never throws (private mode, blocked storage, SSR). */
const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      /* storage unavailable: keep state in memory only */
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      /* ignore */
    }
  },
};

export type Theme = "light" | "dark" | "system";

export interface CalcState {
  quantity: number;
  exwUnitPrice: number;
  incoterm: Incoterm;
  /** User override; empty means "use the default for the Incoterm". */
  namedPlace?: string;
  exportClearance: number;
  inlandTransport: number;
  originPortCharges: number;
  freight: number;
  insuranceRatePct: number;
  destinationDelivery: number;
}

export interface AiText {
  text: string;
  source: "live" | "demo";
}

/** A reply the user edited or the AI personalised. "template" = edited by hand. */
export interface ReplyText {
  text: string;
  source: "live" | "demo" | "template";
  fallback?: boolean;
}

export interface PlanResult {
  input: ExportPlanInput;
  lang: Lang;
  note: string;
  source: "live" | "demo";
  fallback?: boolean;
}

export const replyKey = (rfqId: string, template: TemplateId, lang: OutLang) => `${rfqId}:${template}:${lang}`;

interface State {
  lang: Lang;
  theme: Theme;
  selectedRfq: string;
  calc: Record<string, CalcState>;
  replies: Record<string, ReplyText>;
  replyTemplate: TemplateId;
  replyLang: OutLang;
  listingLang: OutLang;
  payment: PaymentTerm;
  validityDays: number;
  listingProduct: string;
  listingBrief: Record<string, string>;
  listings: Record<string, ListingDraft & { source: "live" | "demo" }>;
  marketProduct: string;
  marketAdvice: Record<string, AiText>;
  planInput: ExportPlanInput;
  planResult: PlanResult | null;

  setLang: (l: Lang) => void;
  setTheme: (t: Theme) => void;
  selectRfq: (id: string) => void;
  setCalc: (rfqId: string, patch: Partial<CalcState>) => void;
  resetCalc: (rfqId: string) => void;
  setReply: (key: string, r: ReplyText | null) => void;
  setReplyTemplate: (t: TemplateId) => void;
  setReplyLang: (l: OutLang) => void;
  setListingLang: (l: OutLang) => void;
  setPayment: (p: PaymentTerm) => void;
  setValidity: (d: number) => void;
  setListingProduct: (id: string) => void;
  setListingBrief: (id: string, brief: string) => void;
  setListing: (id: string, l: ListingDraft & { source: "live" | "demo" }) => void;
  setMarketProduct: (id: string) => void;
  setMarketAdvice: (id: string, a: AiText) => void;
  setPlanInput: (patch: Partial<ExportPlanInput>) => void;
  setPlanResult: (r: PlanResult | null) => void;
}

export const useStore = create<State>()(
  persist(
    (set) => ({
      lang: "en",
      theme: "light",
      selectedRfq: "sa-hotel",
      calc: {},
      replies: {},
      replyTemplate: "first-reply",
      replyLang: "en",
      listingLang: "en",
      payment: "tt",
      validityDays: 30,
      listingProduct: "jacquard-bath",
      listingBrief: {},
      listings: {},
      marketProduct: "peshtemal",
      marketAdvice: {},
      planInput: DEFAULT_PLAN_INPUT,
      planResult: null,

      setLang: (lang) => set({ lang }),
      setTheme: (theme) => set({ theme }),
      selectRfq: (selectedRfq) => set({ selectedRfq }),
      setCalc: (rfqId, patch) =>
        set((s) => ({ calc: { ...s.calc, [rfqId]: { ...(s.calc[rfqId] ?? ({} as CalcState)), ...patch } } })),
      resetCalc: (rfqId) =>
        set((s) => {
          const next = { ...s.calc };
          delete next[rfqId];
          return { calc: next };
        }),
      setReply: (key, r) =>
        set((s) => {
          const next = { ...s.replies };
          if (r) next[key] = r;
          else delete next[key];
          return { replies: next };
        }),
      setReplyTemplate: (replyTemplate) => set({ replyTemplate }),
      setReplyLang: (replyLang) => set({ replyLang }),
      setListingLang: (listingLang) => set({ listingLang }),
      setPayment: (payment) => set({ payment }),
      setValidity: (validityDays) => set({ validityDays }),
      setListingProduct: (listingProduct) => set({ listingProduct }),
      setListingBrief: (id, brief) => set((s) => ({ listingBrief: { ...s.listingBrief, [id]: brief } })),
      setListing: (id, l) => set((s) => ({ listings: { ...s.listings, [id]: l } })),
      setMarketProduct: (marketProduct) => set({ marketProduct }),
      setMarketAdvice: (id, a) => set((s) => ({ marketAdvice: { ...s.marketAdvice, [id]: a } })),
      setPlanInput: (patch) => set((s) => ({ planInput: { ...s.planInput, ...patch } })),
      setPlanResult: (planResult) => set({ planResult }),
    }),
    {
      name: "export-kit-v2",
      storage: createJSONStorage(() => safeStorage),
      // Rehydrated manually after mount so server and client HTML match.
      skipHydration: true,
    },
  ),
);

export function useT() {
  const lang = useStore((s) => s.lang);
  return { t: DICTS[lang], lang };
}
