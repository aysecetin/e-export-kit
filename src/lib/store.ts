"use client";

import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { DICTS, type Lang } from "./i18n";
import type { Incoterm } from "./pricing";
import type { ListingDraft } from "./listing";
import type { PaymentTerm } from "./payment";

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

interface State {
  lang: Lang;
  theme: Theme;
  selectedRfq: string;
  calc: Record<string, CalcState>;
  replies: Record<string, AiText>;
  payment: PaymentTerm;
  validityDays: number;
  listingProduct: string;
  listingBrief: Record<string, string>;
  listings: Record<string, ListingDraft & { source: "live" | "demo" }>;
  marketProduct: string;
  marketAdvice: Record<string, AiText>;

  setLang: (l: Lang) => void;
  setTheme: (t: Theme) => void;
  selectRfq: (id: string) => void;
  setCalc: (rfqId: string, patch: Partial<CalcState>) => void;
  resetCalc: (rfqId: string) => void;
  setReply: (rfqId: string, r: AiText) => void;
  setPayment: (p: PaymentTerm) => void;
  setValidity: (d: number) => void;
  setListingProduct: (id: string) => void;
  setListingBrief: (id: string, brief: string) => void;
  setListing: (id: string, l: ListingDraft & { source: "live" | "demo" }) => void;
  setMarketProduct: (id: string) => void;
  setMarketAdvice: (id: string, a: AiText) => void;
}

export const useStore = create<State>()(
  persist(
    (set) => ({
      lang: "en",
      theme: "system",
      selectedRfq: "de-hotel",
      calc: {},
      replies: {},
      payment: "tt",
      validityDays: 30,
      listingProduct: "jacquard-bath",
      listingBrief: {},
      listings: {},
      marketProduct: "peshtemal",
      marketAdvice: {},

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
      setReply: (rfqId, r) => set((s) => ({ replies: { ...s.replies, [rfqId]: r } })),
      setPayment: (payment) => set({ payment }),
      setValidity: (validityDays) => set({ validityDays }),
      setListingProduct: (listingProduct) => set({ listingProduct }),
      setListingBrief: (id, brief) => set((s) => ({ listingBrief: { ...s.listingBrief, [id]: brief } })),
      setListing: (id, l) => set((s) => ({ listings: { ...s.listings, [id]: l } })),
      setMarketProduct: (marketProduct) => set({ marketProduct }),
      setMarketAdvice: (id, a) => set((s) => ({ marketAdvice: { ...s.marketAdvice, [id]: a } })),
    }),
    {
      name: "export-kit-v1",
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
