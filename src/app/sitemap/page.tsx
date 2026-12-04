import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { books } from "@/data/books";
import { categories } from "@/data/categories";
import { readFirestoreAuthors } from "@/lib/admin/firestore-authors";
import { findAuthor } from "@/lib/books";
import { pageMetadata } from "@/lib/seo";

/** Rebuilt at most hourly, like /sitemap.xml. */
export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "Sitemap",
  description:
    "Every section, category, author and book at Safha, a bookshop in Karachi, on one page.",
  path: "/sitemap",
});

const SECTIONS = [
  { href: "/urdu", label: "Urdu books" },
  { href: "/english", label: "English books" },
  { href: "/novels", label: "Novels" },
  { href: "/self-help", label: "Self-help" },
  { href: "/deals", label: "Deals" },
  { href: "/categories", label: "All categories" },
  { href: "/authors", label: "Authors" },
];

const HELP = [
  { href: "/shipping", label: "Delivery charges" },
  { href: "/returns", label: "Returns" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms" },
];

function LinkList({
  title,
  items,
}: {
  title: string;
  items: { href: string; label: string }[];
}) {
  if (!items.length) return null;
  return (
    <section>
      <h2 className="font-serif text-2xl text-ink">{title}</h2>
      <ul className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="text-ink-muted hover:text-gold">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A plain page of links, so every book and author is one click from the footer. */
export default async function SitemapPage() {
  const authors = await readFirestoreAuthors().catch(() => []);
  const authorLinks = authors
    .filter(
      (a) =>
        a.status === "active" &&
        books.some((b) => findAuthor(b.authorId, [a]) !== undefined),
    )
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((a) => ({ href: `/authors/${a.slug}`, label: a.name }));

  const bookLinks = (language: "Urdu" | "other") =>
    books
      .filter((b) =>
        language === "Urdu" ? b.language === "Urdu" : b.language !== "Urdu",
      )
      .sort((a, b) => a.title.localeCompare(b.title))
      .map((b) => ({ href: `/books/${b.slug}`, label: b.title }));

  return (
    <Container className="py-14">
      <p className="text-[11px] uppercase tracking-[0.28em] text-gold">
        Find your way
      </p>
      <h1 className="mt-2 font-serif text-4xl sm:text-5xl">Sitemap</h1>
      <div className="mt-10 space-y-12">
        <LinkList title="Shop" items={SECTIONS} />
        <LinkList
          title="Categories"
          items={categories
            .filter((c) => c.href.startsWith("/categories/"))
            .map((c) => ({ href: c.href, label: c.name }))}
        />
        <LinkList title="Authors" items={authorLinks} />
        <LinkList title="Urdu books" items={bookLinks("Urdu")} />
        <LinkList title="English books" items={bookLinks("other")} />
        <LinkList title="Help" items={HELP} />
      </div>
    </Container>
  );
}
