import type { Metadata } from "next";
import { MarketsView } from "@/components/MarketsView";

export const metadata: Metadata = { title: "Market Snapshot · Alibaba Export Kit" };

export default function Page() {
  return <MarketsView />;
}
