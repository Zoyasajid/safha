import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Suspense } from "react";
import { SearchPageClient } from "@/components/catalog/search-page";

export const metadata: Metadata = pageMetadata({
  title: "Search Books",
  description: "Search Urdu and English books at Safha, Karachi.",
  path: "/search",
  noIndex: true,
});

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="px-6 py-20 text-center text-ink-muted">Searching the shelves…</div>}>
      <SearchPageClient />
    </Suspense>
  );
}
