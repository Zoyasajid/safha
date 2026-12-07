import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CatalogView } from "@/components/catalog/catalog-view";
import { JsonLd } from "@/components/seo/json-ld";
import { bookListJsonLd } from "@/lib/structured-data";
import { booksByCategory } from "@/lib/books";
import { getBooks } from "@/lib/catalog";

export const metadata: Metadata = pageMetadata({
  title: "Self-Help Books",
  description:
    "Self-help books on habits, money and mindset — Atomic Habits, The Psychology of Money and more at Safha, Karachi. Delivered across Pakistan.",
  path: "/self-help",
});

export default async function SelfHelpPage() {
  const list = booksByCategory(await getBooks(), "self-help");
  return (
    <>
      <JsonLd
        data={bookListJsonLd({
          name: "Self-Help Books",
          path: "/self-help",
          description: metadata.description ?? undefined,
          books: list,
        })}
      />
      <CatalogView
        eyebrow="Growth"
        title="Self-help"
        description="Practical books on habits, money, and a quieter kind of ambition."
        books={list}
        hideCategoryFilter
      />
    </>
  );
}
