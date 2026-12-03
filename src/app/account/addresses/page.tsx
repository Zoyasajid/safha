import type { Metadata } from "next";
import { privatePage } from "@/lib/seo";
import { AddressManager } from "@/components/account/account-views";

export const metadata: Metadata = privatePage("Addresses");

export default function AddressesPage() {
  return <AddressManager />;
}
