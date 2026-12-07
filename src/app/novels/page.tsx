import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CatalogView } from "@/components/catalog/catalog-view";
import { JsonLd } from "@/components/seo/json-ld";
import { bookListJsonLd } from "@/lib/structured-data";
import { booksByCategory } from "@/lib/books";
import { getBooks } from "@/lib/catalog";

export const metadata: Metadata = pageMetadata({
  title: "Urdu & English Novels",
  description:
    "Shop Urdu and English novels at Safha, Karachi — romance, social, spiritual and literary fiction with cash on delivery across Pakistan.",
  path: "/novels",
});

export default async function NovelsPage() {
  const list = booksByCategory(await getBooks(), "novels");
  return (
    <>
      <JsonLd
        data={bookListJsonLd({
          name: "Urdu & English Novels",
          path: "/novels",
          description: metadata.description ?? undefined,
          books: list,
        })}
      />
      <CatalogView
        eyebrow="Stories"
        title="Novels"
        description="Long-form fiction for weekends around Shahrah-e-Faisal and commutes to Saddar."
        books={list}
        hideCategoryFilter
      />
    </>
  );
}
