import type { MetadataRoute } from "next";
import { books } from "@/data/books";
import { categories } from "@/data/categories";
import { readFirestoreAuthors } from "@/lib/admin/firestore-authors";
import { absoluteUrl } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const pages: MetadataRoute.Sitemap = [
    { path: "/", priority: 1, changeFrequency: "daily" as const },
    { path: "/urdu", priority: 0.9, changeFrequency: "daily" as const },
    { path: "/english", priority: 0.9, changeFrequency: "daily" as const },
    { path: "/novels", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/self-help", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/deals", priority: 0.8, changeFrequency: "daily" as const },
    { path: "/categories", priority: 0.7, changeFrequency: "weekly" as const },
    { path: "/authors", priority: 0.7, changeFrequency: "weekly" as const },
    { path: "/contact", priority: 0.5, changeFrequency: "monthly" as const },
    { path: "/shipping", priority: 0.4, changeFrequency: "monthly" as const },
    { path: "/returns", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/privacy", priority: 0.2, changeFrequency: "yearly" as const },
    { path: "/terms", priority: 0.2, changeFrequency: "yearly" as const },
  ].map(({ path, priority, changeFrequency }) => ({
    url: absoluteUrl(path),
    lastModified: now,
    changeFrequency,
    priority,
  }));

  // Categories that have their own page (e.g. /urdu) are already listed above.
  const categoryPages: MetadataRoute.Sitemap = categories
    .filter((c) => c.href.startsWith("/categories/"))
    .map((c) => ({
      url: absoluteUrl(c.href),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  const bookPages: MetadataRoute.Sitemap = books.map((b) => ({
    url: absoluteUrl(`/books/${b.slug}`),
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
    ...(b.coverImage ? { images: [absoluteUrl(b.coverImage)] } : {}),
  }));

  let authorPages: MetadataRoute.Sitemap = [];
  try {
    authorPages = (await readFirestoreAuthors())
      .filter((a) => a.status === "active")
      .map((a) => ({
        url: absoluteUrl(`/authors/${a.slug}`),
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.6,
      }));
  } catch {
    // Authors live in Firestore; skip them if it is unreachable.
  }

  return [...pages, ...categoryPages, ...bookPages, ...authorPages];
}
