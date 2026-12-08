"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { BookGrid } from "@/components/books/book-grid";
import { useAuthors } from "@/components/providers";
import { Container } from "@/components/ui/container";
import { categories } from "@/data/categories";
import {
  getAuthorName,
  inCategory,
  sortBooks,
  type SortValue,
  sortOptions,
} from "@/lib/books";
import type { Book, CategorySlug } from "@/types";

export function CatalogView({
  title,
  eyebrow,
  description,
  books,
  hideCategoryFilter = false,
}: {
  title: string;
  eyebrow?: string;
  description?: string;
  books: Book[];
  hideCategoryFilter?: boolean;
}) {
  const authors = useAuthors();
  const [category, setCategory] = useState<string>("all");
  const [author, setAuthor] = useState("all");
  const [language, setLanguage] = useState("all");
  const priceCeiling = useMemo(
    () =>
      Math.max(
        500,
        Math.ceil(Math.max(0, ...books.map((b) => b.price)) / 100) * 100,
      ),
    [books],
  );
  const [maxPrice, setMaxPrice] = useState(priceCeiling);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState<SortValue>("featured");
  const [inStock, setInStock] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    const list = books.filter((b) => {
      if (words.length) {
        const text = [b.title, b.titleUrdu, getAuthorName(b.authorId, authors)]
          .join(" ")
          .toLowerCase();
        if (!words.every((word) => text.includes(word))) return false;
      }
      if (category !== "all" && !inCategory(b, category as CategorySlug))
        return false;
      if (author !== "all" && b.authorId !== author) return false;
      if (language !== "all" && b.language !== language) return false;
      if (b.price > maxPrice) return false;
      if (inStock && b.stock <= 0) return false;
      return true;
    });
    return sortBooks(list, sort);
  }, [books, authors, search, category, author, language, maxPrice, sort, inStock]);

  const authorIds = [...new Set(books.map((b) => b.authorId))];
  const authorName = (id: string) =>
    getAuthorName(id, authors);

  const activeFilters = [
    search.trim() && {
      key: "search",
      label: `“${search.trim()}”`,
      clear: () => setSearch(""),
    },
    category !== "all" && {
      key: "category",
      label: categories.find((c) => c.slug === category)?.name ?? category,
      clear: () => setCategory("all"),
    },
    author !== "all" && {
      key: "author",
      label: authorName(author),
      clear: () => setAuthor("all"),
    },
    language !== "all" && {
      key: "language",
      label: language,
      clear: () => setLanguage("all"),
    },
    maxPrice < priceCeiling && {
      key: "price",
      label: `Up to Rs. ${maxPrice.toLocaleString("en-PK")}`,
      clear: () => setMaxPrice(priceCeiling),
    },
    inStock && {
      key: "stock",
      label: "In stock",
      clear: () => setInStock(false),
    },
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];

  function clearAll() {
    setSearch("");
    setCategory("all");
    setAuthor("all");
    setLanguage("all");
    setMaxPrice(priceCeiling);
    setInStock(false);
  }

  return (
    <div className="pb-20">
      <div className="border-b border-line bg-white/40">
        <Container className="py-12 sm:py-16">
          {eyebrow ? (
            <p className="text-[11px] uppercase tracking-[0.28em] text-gold">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="mt-2 font-serif text-4xl text-ink sm:text-5xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-3 max-w-2xl text-ink-muted">{description}</p>
          ) : null}
        </Container>
      </div>
      <Container className="grid gap-10 pt-10 lg:grid-cols-[240px_1fr]">
        <aside
          className={`h-fit rounded-2xl border border-line bg-white/70 p-5 lg:sticky lg:top-24 lg:block ${
            filtersOpen ? "block" : "hidden"
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xs uppercase tracking-[0.2em] text-ink-muted">
              Filters
            </h2>
            {activeFilters.length ? (
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-medium text-gold hover:text-ink"
              >
                Clear all
              </button>
            ) : null}
          </div>
          {!hideCategoryFilter ? (
            <Field label="Category">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="select"
              >
                <option value="all">All categories</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
          <Field label="Author">
            <select
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="select "
            >
              <option value="all">All authors</option>
              {authorIds
                .map((id) => ({ id, name: getAuthorName(id, authors) }))
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Language">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="select"
            >
              <option value="all">Urdu & English</option>
              <option value="Urdu">Urdu</option>
              <option value="English">English</option>
            </select>
          </Field>
          <Field label={`Price up to Rs. ${maxPrice.toLocaleString("en-PK")}`}>
            <input
              type="range"
              min={0}
              max={priceCeiling}
              step={50}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#C4A35A]"
            />
          </Field>
          <label className="mt-4 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => setInStock(e.target.checked)}
              className="accent-[#C4A35A]"
            />
            In stock only
          </label>
        </aside>
        <div>
          <div className="relative mb-4">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search in ${title}`}
              aria-label={`Search books in ${title}`}
              className="w-full rounded-full border border-line bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-gold"
            />
          </div>
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm text-ink-muted">
              {filtered.length === books.length
                ? `${books.length} ${books.length === 1 ? "book" : "books"}`
                : `Showing ${filtered.length} of ${books.length} books`}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                aria-expanded={filtersOpen}
                className="btn-ghost !px-4 !py-2.5 lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
                {activeFilters.length ? (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-semibold text-ink">
                    {activeFilters.length}
                  </span>
                ) : null}
              </button>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortValue)}
                className="select !w-auto"
                aria-label="Sort books"
              >
                {sortOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {activeFilters.length ? (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              {activeFilters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={f.clear}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs transition hover:border-gold"
                  aria-label={`Remove filter ${f.label}`}
                >
                  {f.label}
                  <X className="h-3 w-3" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-medium text-ink-muted underline-offset-2 hover:text-ink hover:underline"
              >
                Clear all
              </button>
            </div>
          ) : null}
          {filtered.length === 0 && activeFilters.length ? (
            <div className="rounded-2xl border border-line bg-white/60 px-6 py-16 text-center">
              <p className="font-serif text-2xl">
                No books match these filters
              </p>
              <p className="mt-2 text-sm text-ink-muted">
                Try another word, remove a filter or widen the price range.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="btn-primary mx-auto mt-6"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <BookGrid books={filtered} />
          )}
        </div>
      </Container>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="mt-5 block text-sm">
      <span className="mb-1.5 block text-ink">{label}</span>
      {children}
    </label>
  );
}
