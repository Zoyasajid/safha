import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CatalogView } from "@/components/catalog/catalog-view";
import { books } from "@/data/books";

export const metadata: Metadata = pageMetadata({
  title: "Book Deals & Discounts",
  description:
    "Discounted Urdu and English books at Safha, Karachi. Authentic editions priced in PKR with cash on delivery across Pakistan.",
  path: "/deals",
});

export default function DealsPage() {
  return (
    <CatalogView
      eyebrow="For a short while"
      title="Deals & discounts"
      description="Marked-down editions while stocks last. Combine with SAFHA10 at checkout when eligible."
      books={books.filter((b) => b.originalPrice)}
    />
  );
}
