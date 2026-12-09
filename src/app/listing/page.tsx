import type { Metadata } from "next";
import { ListingView } from "@/components/ListingView";

export const metadata: Metadata = { title: "Showroom & Listing · E-Export Kit" };

export default function Page() {
  return <ListingView />;
}
