import type { Metadata } from "next";
import { ExportPlanView } from "@/components/ExportPlanView";

export const metadata: Metadata = { title: "48h Export Plan · Alibaba Export Kit" };

export default function Page() {
  return <ExportPlanView />;
}
