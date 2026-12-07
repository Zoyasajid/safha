import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CatalogView } from "@/components/catalog/catalog-view";
import { JsonLd } from "@/components/seo/json-ld";
import { bookListJsonLd } from "@/lib/structured-data";
import { booksByCategory } from "@/lib/books";
import { getBooks } from "@/lib/catalog";

export const metadata: Metadata = pageMetadata({
  title: "Urdu Books & Novels",
  description:
    "Buy Urdu novels, poetry and classics — Umera Ahmed, Nemrah Ahmed, Bano Qudsia, Allama Iqbal and more. اردو ناول اور شاعری — Safha bookshop, Karachi.",
  path: "/urdu",
});

export default async function UrduPage() {
  const list = booksByCategory(await getBooks(), "urdu");
  return (
    <>
      <JsonLd
        data={bookListJsonLd({
          name: "Urdu Books & Novels",
          path: "/urdu",
          description: metadata.description ?? undefined,
          books: list,
        })}
      />
      <CatalogView
        eyebrow="اردو کتب"
        title="Urdu books"
        description="Novels, poetry, and spiritual literature in authentic Pakistani printings."
        books={list}
        hideCategoryFilter
      />
    </>
  );
}
