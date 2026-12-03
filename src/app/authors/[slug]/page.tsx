import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView } from "@/components/catalog/catalog-view";
import { JsonLd } from "@/components/seo/json-ld";
import { books } from "@/data/books";
import { readFirestoreAuthorBySlug } from "@/lib/admin/firestore-authors";
import type { AdminAuthor } from "@/lib/admin/types";
import { absoluteUrl, pageMetadata, snippet } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

/** Books point at an author by slug, or by the author's Firestore id. */
function booksBy(author: AdminAuthor) {
  return books.filter(
    (b) => b.authorId === author.id || b.authorId === author.slug,
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const author = await readFirestoreAuthorBySlug(slug);
  if (!author || author.status !== "active") {
    return { title: "Author not found", robots: { index: false } };
  }
  const list = booksBy(author);
  const titles = list
    .slice(0, 3)
    .map((b) => b.title)
    .join(", ");
  return pageMetadata({
    title: `${author.name} Books`,
    description: snippet(
      `Buy ${author.name} books in Pakistan${titles ? ` — ${titles}` : ""}. ${author.bio} Cash on delivery from Safha, Karachi.`,
    ),
    path: `/authors/${author.slug}`,
    image: author.image,
    imageAlt: author.name,
  });
}

export default async function AuthorPage({ params }: Props) {
  const { slug } = await params;
  const author = await readFirestoreAuthorBySlug(slug);
  if (!author || author.status !== "active") notFound();
  const list = booksBy(author);
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: author.name,
    ...(author.nameUrdu ? { alternateName: author.nameUrdu } : {}),
    url: absoluteUrl(`/authors/${author.slug}`),
    ...(author.image ? { image: absoluteUrl(author.image) } : {}),
    ...(author.bio ? { description: author.bio } : {}),
  };
  return (
    <>
      <JsonLd data={personJsonLd} />
      <CatalogView
        eyebrow={author.location}
        title={author.name}
        description={author.bio}
        books={list}
      />
    </>
  );
}
