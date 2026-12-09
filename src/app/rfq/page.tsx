import type { Metadata } from "next";
import { RfqView } from "@/components/rfq/RfqView";

export const metadata: Metadata = { title: "RFQ Responder · Alibaba Export Kit" };

export default function Page() {
  return <RfqView />;
}
