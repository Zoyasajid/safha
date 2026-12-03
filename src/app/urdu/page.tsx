import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CatalogView } from "@/components/catalog/catalog-view";
import { booksByCategory } from "@/lib/books";

export const metadata: Metadata = pageMetadata({
  title: "Urdu Books & Novels",
  description:
    "Buy Urdu novels, poetry and classics — Umera Ahmed, Nemrah Ahmed, Bano Qudsia, Allama Iqbal and more. اردو ناول اور شاعری — Safha bookshop, Karachi.",
  path: "/urdu",
});

export default function UrduPage() {
  return (
    <CatalogView
      eyebrow="اردو کتب"
      title="Urdu books"
      description="Novels, poetry, and spiritual literature in authentic Pakistani printings."
      books={booksByCategory("urdu")}
      hideCategoryFilter
    />
  );
}
