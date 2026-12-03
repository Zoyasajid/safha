import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CatalogView } from "@/components/catalog/catalog-view";
import { booksByCategory } from "@/lib/books";

export const metadata: Metadata = pageMetadata({
  title: "Self-Help Books",
  description:
    "Self-help books on habits, money and mindset — Atomic Habits, The Psychology of Money and more at Safha, Karachi. Delivered across Pakistan.",
  path: "/self-help",
});

export default function SelfHelpPage() {
  return (
    <CatalogView
      eyebrow="Growth"
      title="Self-help"
      description="Practical books on habits, money, and a quieter kind of ambition."
      books={booksByCategory("self-help")}
      hideCategoryFilter
    />
  );
}
