import { coupons } from "@/data/coupons";
import { scoreMatch } from "@/lib/search";
import type { AdminAuthor } from "@/lib/admin/types";
import type { Book, CategorySlug, Coupon } from "@/types";

export function formatPKR(value: number) {
  return `Rs. ${value.toLocaleString("en-PK")}`;
}

export function discountPercent(book: Book) {
  if (!book.originalPrice || book.originalPrice <= book.price) return 0;
  return Math.round(
    ((book.originalPrice - book.price) / book.originalPrice) * 100,
  );
}

export function getBookBySlug(books: Book[], slug: string) {
  return books.find((b) => b.slug === slug);
}

/**
 * Ids six books had before a book's id became its slug. Carts and wishlists
 * saved in a browser may still hold them.
 */
const FORMER_IDS: Record<string, string> = {
  "mus'haf": "mushaf",
  "kite-runner": "the-kite-runner",
  "psychology-of-money": "the-psychology-of-money",
  "rich-dad": "rich-dad-poor-dad",
  "1984": "nineteen-eighty-four",
  "how-to-win-friends": "how-to-win-friends-and-influence-people",
};

export function getBookById(books: Book[], id: string) {
  const current = FORMER_IDS[id] ?? id;
  return books.find((b) => b.id === current);
}

/** Books reference authors by slug, but some Firestore authors use generated document ids. */
export function findAuthor(authorId: string, authors: AdminAuthor[]) {
  return authors.find(
    (author) => author.id === authorId || author.slug === authorId,
  );
}

function nameFromSlug(slug: string) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function getAuthorName(authorId: string, authors: AdminAuthor[]) {
  return (
    findAuthor(authorId, authors)?.name ?? (nameFromSlug(authorId) || "Unknown")
  );
}

/**
 * Whether a book belongs on a category's shelf. The Urdu and English shelves
 * go by the book's language, so a book appears there even when that category
 * was not ticked for it.
 */
export function inCategory(book: Book, slug: CategorySlug) {
  if (slug === "urdu" && book.language === "Urdu") return true;
  if (slug === "english" && book.language === "English") return true;
  return book.categorySlugs.includes(slug);
}

export function booksByCategory(books: Book[], slug: CategorySlug) {
  return books.filter((b) => inCategory(b, slug));
}

export function relatedBooks(books: Book[], book: Book, limit = 8) {
  return books
    .filter((b) => b.id !== book.id)
    .map((b) => ({
      b,
      score:
        b.authorId === book.authorId
          ? 5
          : b.categorySlugs.filter((c) => book.categorySlugs.includes(c))
              .length,
    }))
    .sort((a, c) => c.score - a.score)
    .slice(0, limit)
    .map((x) => x.b);
}

/**
 * Shop search: forgiving about case, hyphens, word order, half-typed words
 * and Roman Urdu spellings (see `lib/search.ts`). Best matches first. When
 * some books match every word exactly, spelling guesses are left out, so
 * "peer" finds Peer-e-Kamil and not Rich Dad Poor Dad.
 */
export function searchBooks(
  books: Book[],
  query: string,
  authors: AdminAuthor[],
) {
  if (!query.trim()) return [];
  const matches = books
    .map((b, index) => ({
      b,
      index,
      ...scoreMatch(query, [
        { text: b.title, weight: 3 },
        { text: b.titleUrdu ?? "", weight: 3 },
        { text: getAuthorName(b.authorId, authors), weight: 2 },
        { text: b.categorySlugs.join(" "), weight: 1 },
        { text: `${b.language} ${b.publisher} ${b.isbn}`, weight: 1 },
      ]),
    }))
    .filter((x) => x.score > 0);
  const strict = matches.filter((x) => x.strict);
  return (strict.length ? strict : matches)
    .sort((a, c) => c.score - a.score || a.index - c.index)
    .map((x) => x.b);
}

export function applyCoupon(
  code: string,
  subtotal: number,
): { coupon: Coupon; discount: number } | { error: string } {
  const coupon = coupons.find(
    (c) => c.code.toUpperCase() === code.trim().toUpperCase(),
  );
  if (!coupon) return { error: "This code isn’t valid." };
  if (coupon.minSubtotal && subtotal < coupon.minSubtotal) {
    return {
      error: `Add ${formatPKR(coupon.minSubtotal - subtotal)} more to use ${coupon.code}.`,
    };
  }
  const discount =
    coupon.type === "percent"
      ? Math.round((subtotal * coupon.value) / 100)
      : coupon.value;
  return { coupon, discount: Math.min(discount, subtotal) };
}

/**
 * Delivery is charged in slabs of Rs. 1,000 of books:
 *   Karachi:      Rs. 250 under Rs. 1,000, Rs. 300 up to Rs. 2,000, …
 *   Other cities: Rs. 300 under Rs. 1,000, Rs. 350 up to Rs. 2,000, Rs. 400 up to Rs. 3,000, …
 * Each extra Rs. 1,000 (or part of it) adds Rs. 50.
 */
export const DELIVERY_RATES = {
  karachiBase: 250,
  otherCitiesBase: 300,
  stepAmount: 1000,
  stepFee: 50,
} as const;

export function isKarachi(city: string) {
  return city.trim().toLowerCase() === "karachi";
}

export function shippingForCity(city: string, subtotal: number) {
  const base = isKarachi(city)
    ? DELIVERY_RATES.karachiBase
    : DELIVERY_RATES.otherCitiesBase;
  const steps = Math.floor(Math.max(0, subtotal) / DELIVERY_RATES.stepAmount);
  return base + steps * DELIVERY_RATES.stepFee;
}

export const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "New arrivals" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Highest rated" },
  { value: "title", label: "Title A–Z" },
] as const;

export type SortValue = (typeof sortOptions)[number]["value"];

export function sortBooks(list: Book[], sort: SortValue) {
  const copy = [...list];
  switch (sort) {
    case "newest":
      return copy.sort((a, b) => b.year - a.year);
    case "price-asc":
      return copy.sort((a, b) => a.price - b.price);
    case "price-desc":
      return copy.sort((a, b) => b.price - a.price);
    case "rating":
      return copy.sort((a, b) => b.rating - a.rating);
    case "title":
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    default:
      return copy.sort(
        (a, b) =>
          Number(b.featured) - Number(a.featured) || b.rating - a.rating,
      );
  }
}
