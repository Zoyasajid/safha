import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CatalogView } from "@/components/catalog/catalog-view";
import { booksByCategory } from "@/lib/books";

export const metadata: Metadata = pageMetadata({
  title: "English Books",
  description:
    "Buy English fiction, romance, thrillers and self-help books in Pakistan — Colleen Hoover, Elif Shafak, Khaled Hosseini and more at Safha, Karachi.",
  path: "/english",
});

export default function EnglishPage() {
  return (
    <CatalogView
      eyebrow="English"
      title="English books"
      description="International ideas and stories, sourced for Pakistani readers."
      books={booksByCategory("english")}
      hideCategoryFilter
    />
  );
}
