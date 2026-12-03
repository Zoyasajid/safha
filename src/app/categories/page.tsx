import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CatalogView } from "@/components/catalog/catalog-view";
import { books } from "@/data/books";

export const metadata: Metadata = pageMetadata({
  title: "Book Categories",
  description:
    "Browse Urdu novels, English fiction, poetry, self-help, Islamic and history books at Safha, a bookshop in Karachi. Cash on delivery across Pakistan.",
  path: "/categories",
});

export default function CategoriesPage() {
  return (
    <CatalogView
      eyebrow="The shelves"
      title="All categories"
      description="Filter by language, author, and price. Everything is priced in PKR."
      books={books}
    />
  );
}
