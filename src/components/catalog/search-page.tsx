"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { CatalogView } from "@/components/catalog/catalog-view";
import { useAuthors, useBooks } from "@/components/providers";
import { searchBooks } from "@/lib/books";

export function SearchPageClient() {
  const params = useSearchParams();
  const authors = useAuthors();
  const books = useBooks();
  const q = params.get("q") ?? "";
  const results = useMemo(
    () => (q ? searchBooks(books, q, authors) : books),
    [books, q, authors],
  );

  return (
    <CatalogView
      eyebrow="Search"
      title={q ? `Results for “${q}”` : "Search the shelves"}
      description="Find Urdu and English titles by name, author, ISBN, or category."
      books={results}
    />
  );
}
