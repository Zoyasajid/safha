import type { Metadata } from "next";
import { privatePage } from "@/lib/seo";
import { CartView } from "@/components/cart/cart-view";

export const metadata: Metadata = privatePage("Cart");

export default function CartPage() {
  return <CartView />;
}
