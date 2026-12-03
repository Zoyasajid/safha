import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CatalogView } from "@/components/catalog/catalog-view";
import { booksByCategory } from "@/lib/books";

export const metadata: Metadata = pageMetadata({
  title: "Urdu & English Novels",
  description:
    "Shop Urdu and English novels at Safha, Karachi — romance, social, spiritual and literary fiction with cash on delivery across Pakistan.",
  path: "/novels",
});

export default function NovelsPage() {
  return (
    <CatalogView
      eyebrow="Stories"
      title="Novels"
      description="Long-form fiction for weekends around Shahrah-e-Faisal and commutes to Saddar."
      books={booksByCategory("novels")}
      hideCategoryFilter
    />
  );
}
