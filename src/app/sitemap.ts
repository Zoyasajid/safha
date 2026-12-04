import type { MetadataRoute } from "next";
import { books } from "@/data/books";
import { categories } from "@/data/categories";
import { readFirestoreAuthors } from "@/lib/admin/firestore-authors";
import { findAuthor } from "@/lib/books";
import { absoluteUrl } from "@/lib/seo";

/** Rebuilt at most hourly: new authors appear within the hour. */

/**
 * An image for the sitemap: only pictures hosted on this site (covers and
 * author photos in /public). Hotlinked thumbnails from other sites don't rank
 * for Safha. Next writes image URLs into the XML unescaped, so `&` and
 * friends are escaped here; a bare `&` makes the whole sitemap unreadable.
 */
function ownImage(src?: string) {
  if (!src || !src.startsWith("/")) return [];
  const xmlSafe = absoluteUrl(src)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
  return [xmlSafe];
}
export const revalidate = 3600;

/**
 * /sitemap.xml. Every page people should land on from search: the shop
 * sections, categories, every book (with its cover) and every author who has
 * books in the shop. No `lastmod`: books carry no edit date, and a sitemap
 * that stamps everything "changed now" teaches Google to ignore the field.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { path: "/", priority: 1 },
    { path: "/urdu", priority: 0.9 },
    { path: "/english", priority: 0.9 },
    { path: "/novels", priority: 0.8 },
    { path: "/self-help", priority: 0.8 },
    { path: "/deals", priority: 0.8 },
    { path: "/categories", priority: 0.7 },
    { path: "/authors", priority: 0.7 },
    { path: "/contact", priority: 0.5 },
    { path: "/shipping", priority: 0.4 },
    { path: "/returns", priority: 0.3 },
    { path: "/privacy", priority: 0.2 },
    { path: "/terms", priority: 0.2 },
    { path: "/sitemap", priority: 0.2 },
  ].map(({ path, priority }) => ({ url: absoluteUrl(path), priority }));

  // Categories with their own page (e.g. /urdu) are already listed above.
  const categoryPages: MetadataRoute.Sitemap = categories
    .filter((c) => c.href.startsWith("/categories/"))
    .map((c) => ({ url: absoluteUrl(c.href), priority: 0.7 }));

  const bookPages: MetadataRoute.Sitemap = books.map((b) => ({
    url: absoluteUrl(`/books/${b.slug}`),
    priority: 0.8,
    images: ownImage(b.coverImage),
  }));

  let authorPages: MetadataRoute.Sitemap = [];
  try {
    authorPages = (await readFirestoreAuthors())
      .filter(
        (a) =>
          a.status === "active" &&
          // Same rule as the author page's noindex: only authors with books.
          books.some((b) => findAuthor(b.authorId, [a]) !== undefined),
      )
      .map((a) => ({
        url: absoluteUrl(`/authors/${a.slug}`),
        priority: 0.6,
        images: ownImage(a.image),
      }));
  } catch {
    // Authors live in Firestore; skip them if it is unreachable.
  }

  return [...pages, ...categoryPages, ...bookPages, ...authorPages];
}
