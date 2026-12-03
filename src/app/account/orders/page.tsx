import type { Metadata } from "next";
import { privatePage } from "@/lib/seo";
import { OrdersList } from "@/components/account/account-views";

export const metadata: Metadata = privatePage("Orders");

export default function OrdersPage() {
  return <OrdersList />;
}
