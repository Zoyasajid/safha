import type { Metadata } from "next";
import { privatePage } from "@/lib/seo";
import { WishlistView } from "@/components/account/wishlist-view";

export const metadata: Metadata = privatePage("Wishlist");

export default function WishlistPage() {
  return <WishlistView />;
}
