import type { Metadata } from "next";
import { SITE } from "@/lib/constants";

/** Public site address used for canonical links, the sitemap and structured data. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://safha.pk"
).replace(/\/+$/, "");

export const DEFAULT_OG_IMAGE = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  alt: `${SITE.name} — bookshop in Karachi`,
};

export function absoluteUrl(path = "/") {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

type PageSeo = {
  title: string;
  description: string;
  /** Path of the page, e.g. "/urdu". Used for the canonical URL. */
  path: string;
  /** Image path or URL; defaults to the site-wide share image. */
  image?: string;
  imageAlt?: string;
  /** Pages people should not land on from search (cart, account, …). */
  noIndex?: boolean;
  /** Extra Open Graph fields, e.g. book details. */
  openGraph?: Metadata["openGraph"];
  keywords?: string[];
};

/**
 * Builds a page's metadata with a canonical URL, Open Graph and Twitter cards.
 * Child metadata replaces the root's `openGraph` object wholesale, so every
 * page gets the full set here instead of relying on the layout.
 */
export function pageMetadata({
  title,
  description,
  path,
  image,
  imageAlt,
  noIndex,
  openGraph,
  keywords,
}: PageSeo): Metadata {
  const images = image
    ? [{ url: image, alt: imageAlt ?? title }]
    : [DEFAULT_OG_IMAGE];
  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: { canonical: path },
    openGraph: {
      siteName: SITE.name,
      locale: "en_PK",
      type: "website",
      url: path,
      title,
      description,
      images,
      ...openGraph,
    } as Metadata["openGraph"],
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: images.map((item) => item.url),
    },
    ...(noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** Metadata for private pages (cart, checkout, account): titled but not indexed. */
export function privatePage(title: string): Metadata {
  return { title, robots: { index: false, follow: false } };
}

/** Trims text to a search-snippet friendly length without cutting words. */
export function snippet(text: string, max = 155) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max).replace(/\s+\S*$/, "")}…`;
}
