import type { Metadata } from "next";
import { ListingView } from "@/components/ListingView";

export const metadata: Metadata = { title: "Showroom & Listing · Alibaba Export Kit" };

export default function Page() {
  return <ListingView />;
}
