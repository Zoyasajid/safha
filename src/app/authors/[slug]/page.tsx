import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { CatalogView } from "@/components/catalog/catalog-view";
import { JsonLd } from "@/components/seo/json-ld";
import type { AdminAuthor } from "@/lib/admin/types";
import { getAuthors, getBooks } from "@/lib/catalog";
import { absoluteUrl, pageMetadata, snippet } from "@/lib/seo";
import { bookListJsonLd } from "@/lib/structured-data";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

/** Books point at an author by slug, or by the author's Firestore id. */
/** Only active authors have a page. */
async function authorBySlug(slug: string) {
  return (await getAuthors()).find((author) => author.slug === slug);
}

async function booksBy(author: AdminAuthor) {
  return (await getBooks()).filter(
    (b) => b.authorId === author.id || b.authorId === author.slug,
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const author = await authorBySlug(slug.toLowerCase());
  if (!author) {
    return { title: "Author not found", robots: { index: false } };
  }
  const list = await booksBy(author);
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
    // An author with nothing in stock is a thin page: reachable, not indexed.
    noIndex: list.length === 0,
  });
}

export default async function AuthorPage({ params }: Props) {
  const { slug } = await params;
  if (slug !== slug.toLowerCase()) {
    permanentRedirect(`/authors/${slug.toLowerCase()}`);
  }
  const author = await authorBySlug(slug);
  if (!author) notFound();
  const list = await booksBy(author);
  const path = `/authors/${author.slug}`;
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${absoluteUrl(path)}#person`,
    name: author.name,
    ...(author.nameUrdu ? { alternateName: author.nameUrdu } : {}),
    url: absoluteUrl(path),
    ...(author.image ? { image: absoluteUrl(author.image) } : {}),
    ...(author.bio ? { description: author.bio } : {}),
  };
  return (
    <>
      <JsonLd
        data={[
          personJsonLd,
          ...(list.length
            ? bookListJsonLd({
                name: `${author.name} Books`,
                path,
                description: author.bio,
                books: list,
                trail: [
                  { name: "Authors", path: "/authors" },
                  { name: author.name, path },
                ],
              })
            : []),
        ]}
      />
      <CatalogView
        eyebrow={author.location}
        title={author.name}
        description={author.bio}
        books={list}
      />
    </>
  );
}
