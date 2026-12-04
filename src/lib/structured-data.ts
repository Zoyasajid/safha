import { SITE } from "@/lib/constants";
import { absoluteUrl, SITE_URL } from "@/lib/seo";
import type { Book } from "@/types";

/** The store entity declared in the root layout; other nodes point at it. */
export const STORE_ID = `${SITE_URL}/#store`;

type Crumb = { name: string; path: string };

/** BreadcrumbList starting at the home page. */
export function breadcrumbJsonLd(trail: Crumb[]) {
  const items = [{ name: "Home", path: "/" }, ...trail];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/**
 * A listing page (Urdu books, a category, an author, deals): a CollectionPage
 * whose main entity is the ordered list of book pages it links to, plus its
 * breadcrumb. Only what the page shows: the books in the order listed.
 */
export function bookListJsonLd({
  name,
  path,
  description,
  books,
  trail,
}: {
  name: string;
  path: string;
  description?: string;
  books: Book[];
  /** Breadcrumb after Home; defaults to this page alone. */
  trail?: Crumb[];
}) {
  const url = absoluteUrl(path);
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${url}#page`,
      name,
      url,
      ...(description ? { description } : {}),
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: books.length,
        itemListElement: books.map((book, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: absoluteUrl(`/books/${book.slug}`),
          name: book.title,
        })),
      },
    },
    breadcrumbJsonLd(trail ?? [{ name, path }]),
  ];
}

/** The returns policy stated on /returns, for product rich results. */
export const RETURN_POLICY_JSON_LD = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "PK",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 7,
  merchantReturnLink: absoluteUrl("/returns"),
};

/** Seller reference used inside offers. */
export const SELLER_JSON_LD = {
  "@type": "BookStore",
  "@id": STORE_ID,
  name: SITE.name,
};
