import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ProductView } from "@/components/books/product-view";
import { JsonLd } from "@/components/seo/json-ld";
import { books } from "@/data/books";
import { categories } from "@/data/categories";
import { getAuthorName, getBookBySlug, shippingForCity } from "@/lib/books";
import {
  readFirestoreAuthorById,
  readFirestoreAuthorBySlug,
} from "@/lib/admin/firestore-authors";
import { absoluteUrl, pageMetadata, snippet } from "@/lib/seo";
import {
  breadcrumbJsonLd,
  RETURN_POLICY_JSON_LD,
  SELLER_JSON_LD,
} from "@/lib/structured-data";
import type { Book } from "@/types";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return books.map((b) => ({ slug: b.slug }));
}

/** Books reference authors by slug; some Firestore authors use generated ids. */
async function authorFor(book: Book) {
  try {
    const author =
      (await readFirestoreAuthorById(book.authorId)) ??
      (await readFirestoreAuthorBySlug(book.authorId));
    if (author) return { name: author.name, slug: author.slug };
  } catch {
    // Firestore unavailable: fall back to a readable name from the id.
  }
  return { name: getAuthorName(book.authorId, []), slug: book.authorId };
}

function coverUrl(book: Book) {
  return book.coverImage ? absoluteUrl(book.coverImage) : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const book = getBookBySlug(slug);
  if (!book) return { title: "Book not found", robots: { index: false } };
  const author = await authorFor(book);
  const title = `${book.title} by ${author.name}`;
  const description = snippet(
    `Buy ${book.title} by ${author.name} (${book.language}, ${book.format}) for Rs. ${book.price.toLocaleString("en-PK")} at Safha, Karachi. Cash on delivery across Pakistan. ${book.description}`,
  );
  return pageMetadata({
    title,
    description,
    path: `/books/${book.slug}`,
    image: book.coverImage,
    imageAlt: `${book.title} cover`,
    keywords: [
      book.title,
      `${book.title} ${author.name}`,
      `${book.title} price in Pakistan`,
      `${author.name} books`,
      `${book.language} books`,
    ],
    openGraph: {
      type: "book",
      authors: [author.name],
      ...(book.isbn ? { isbn: book.isbn } : {}),
    },
  });
}

export default async function BookPage({ params }: Props) {
  const { slug } = await params;
  // A link with capitals (e.g. shared on WhatsApp) goes to the one real URL.
  if (slug !== slug.toLowerCase()) {
    permanentRedirect(`/books/${slug.toLowerCase()}`);
  }
  const book = getBookBySlug(slug);
  if (!book) notFound();
  const author = await authorFor(book);
  const url = absoluteUrl(`/books/${book.slug}`);
  const image = coverUrl(book);
  const category = categories.find((c) =>
    book.categorySlugs.includes(c.slug),
  );

  // Ratings are left out on purpose: Google requires them to come from real,
  // visible customer reviews.
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": ["Product", "Book"],
    "@id": `${url}#book`,
    name: book.title,
    ...(book.titleUrdu ? { alternateName: book.titleUrdu } : {}),
    url,
    ...(image ? { image } : {}),
    description: book.description,
    author: {
      "@type": "Person",
      name: author.name,
      url: absoluteUrl(`/authors/${author.slug}`),
    },
    inLanguage: book.language === "Urdu" ? "ur" : "en",
    bookFormat:
      book.format === "Hardcover"
        ? "https://schema.org/Hardcover"
        : "https://schema.org/Paperback",
    ...(book.isbn ? { isbn: book.isbn } : {}),
    ...(/^\d{13}$/.test(book.isbn) ? { gtin13: book.isbn } : {}),
    ...(book.publisher
      ? { publisher: { "@type": "Organization", name: book.publisher } }
      : {}),
    ...(book.pages > 0 ? { numberOfPages: book.pages } : {}),
    sku: book.id,
    brand: { "@type": "Brand", name: book.publisher || "Safha" },
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "PKR",
      price: book.price,
      availability:
        book.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: SELLER_JSON_LD,
      // Karachi's rate for this price; other cities pay Rs. 50 more (see /shipping).
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: shippingForCity("Karachi", book.price),
          currency: "PKR",
        },
        shippingDestination: {
          "@type": "DefinedRegion",
          addressCountry: "PK",
        },
        // Same day in Karachi, 2–5 days elsewhere, as /shipping states.
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: {
            "@type": "QuantitativeValue",
            minValue: 0,
            maxValue: 1,
            unitCode: "DAY",
          },
          transitTime: {
            "@type": "QuantitativeValue",
            minValue: 0,
            maxValue: 5,
            unitCode: "DAY",
          },
        },
      },
      hasMerchantReturnPolicy: RETURN_POLICY_JSON_LD,
    },
  };

  const breadcrumb = breadcrumbJsonLd([
    ...(category ? [{ name: category.name, path: category.href }] : []),
    { name: book.title, path: `/books/${book.slug}` },
  ]);

  return (
    <>
      <JsonLd data={[productJsonLd, breadcrumb]} />
      <ProductView book={book} />
    </>
  );
}
