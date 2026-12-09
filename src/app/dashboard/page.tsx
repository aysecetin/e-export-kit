import type { Metadata } from "next";
import { DashboardView } from "@/components/DashboardView";

export const metadata: Metadata = { title: "Store Dashboard · Alibaba Export Kit" };

export default function Page() {
  return <DashboardView />;
}
