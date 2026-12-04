import type { Metadata } from "next";
import { absoluteUrl, pageMetadata, SITE_URL } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import { Container } from "@/components/ui/container";
import { breadcrumbJsonLd } from "@/lib/structured-data";
import { books } from "@/data/books";
import { readFirestoreAuthors } from "@/lib/admin/firestore-authors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "Authors",
  description:
    "Shop books by Umera Ahmed, Nemrah Ahmed, Bano Qudsia, Elif Shafak, Khaled Hosseini, Colleen Hoover and more at Safha, Karachi.",
  path: "/authors",
});

export default async function AuthorsPage() {
  const authors = (await readFirestoreAuthors()).filter(
    (author) => author.status === "active",
  );

  const listJsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${absoluteUrl("/authors")}#page`,
      name: "Authors",
      url: absoluteUrl("/authors"),
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: authors.length,
        itemListElement: authors.map((a, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: absoluteUrl(`/authors/${a.slug}`),
          name: a.name,
        })),
      },
    },
    breadcrumbJsonLd([{ name: "Authors", path: "/authors" }]),
  ];

  return (
    <Container className="py-14">
      <JsonLd data={listJsonLd} />
      <p className="text-[11px] uppercase tracking-[0.28em] text-gold">
        The names on the spine
      </p>
      <h1 className="mt-2 font-serif text-4xl sm:text-5xl">Authors</h1>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {authors.map((a) => {
          const count = books.filter(
            (b) => b.authorId === a.id || b.authorId === a.slug,
          ).length;
          return (
            <Link
              key={a.id}
              href={`/authors/${a.slug}`}
              className="rounded-2xl border border-line bg-white/70 p-6 transition hover:-translate-y-0.5 hover:border-gold/50"
            >
              <div className="flex items-center gap-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-line">
                  {a.image ? (
                    <Image
                      src={a.image}
                      alt={a.name}
                      fill
                      sizes="64px"
                      unoptimized={!a.image.startsWith("/")}
                      className="object-cover object-top"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full items-center justify-center font-serif text-2xl text-[#F7F1E8]"
                      style={{ background: a.coverTone }}
                      aria-hidden
                    >
                      {a.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-2xl leading-tight">{a.name}</p>
                  {a.nameUrdu ? (
                    <p
                      className="mt-1 text-right font-urdu text-lg text-ink-muted"
                      dir="rtl"
                    >
                      {a.nameUrdu}
                    </p>
                  ) : null}
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {a.bio}
              </p>
              <p className="mt-4 text-xs uppercase tracking-widest text-gold">
                {count} title{count === 1 ? "" : "s"} · {a.location}
              </p>
            </Link>
          );
        })}
      </div>
      {authors.length === 0 ? (
        <p className="mt-10 text-sm text-ink-muted">
          No authors are available right now.
        </p>
      ) : null}
    </Container>
  );
}
