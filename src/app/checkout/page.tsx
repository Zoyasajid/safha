import type { Metadata } from "next";
import { privatePage } from "@/lib/seo";
import { CheckoutView } from "@/components/cart/checkout-view";

export const metadata: Metadata = privatePage("Checkout");

export default function CheckoutPage() {
  return <CheckoutView />;
}
