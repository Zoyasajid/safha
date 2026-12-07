import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CatalogView } from "@/components/catalog/catalog-view";
import { JsonLd } from "@/components/seo/json-ld";
import { bookListJsonLd } from "@/lib/structured-data";
import { booksByCategory } from "@/lib/books";
import { getBooks } from "@/lib/catalog";

export const metadata: Metadata = pageMetadata({
  title: "English Books",
  description:
    "Buy English fiction, romance, thrillers and self-help books in Pakistan — Colleen Hoover, Elif Shafak, Khaled Hosseini and more at Safha, Karachi.",
  path: "/english",
});

export default async function EnglishPage() {
  const list = booksByCategory(await getBooks(), "english");
  return (
    <>
      <JsonLd
        data={bookListJsonLd({
          name: "English Books",
          path: "/english",
          description: metadata.description ?? undefined,
          books: list,
        })}
      />
      <CatalogView
        eyebrow="English"
        title="English books"
        description="International ideas and stories, sourced for Pakistani readers."
        books={list}
        hideCategoryFilter
      />
    </>
  );
}
