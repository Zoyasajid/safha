import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CatalogView } from "@/components/catalog/catalog-view";
import { JsonLd } from "@/components/seo/json-ld";
import { bookListJsonLd } from "@/lib/structured-data";
import { getBooks } from "@/lib/catalog";

export const metadata: Metadata = pageMetadata({
  title: "Book Deals & Discounts",
  description:
    "Discounted Urdu and English books at Safha, Karachi. Authentic editions priced in PKR with cash on delivery across Pakistan.",
  path: "/deals",
});

export default async function DealsPage() {
  const list = (await getBooks()).filter((b) => b.originalPrice);
  return (
    <>
      <JsonLd
        data={bookListJsonLd({
          name: "Book Deals & Discounts",
          path: "/deals",
          description: metadata.description ?? undefined,
          books: list,
        })}
      />
      <CatalogView
        eyebrow="For a short while"
        title="Deals & discounts"
        description="Marked-down editions while stocks last. Combine with SAFHA10 at checkout when eligible."
        books={list}
      />
    </>
  );
}
