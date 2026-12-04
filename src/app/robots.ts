import type { MetadataRoute } from "next";
import { absoluteUrl, isSiteIndexingEnabled } from "@/lib/seo";

/**
 * /robots.txt. On the live site: crawl the shop, skip private and
 * transactional pages, find everything else through the sitemap. On any other
 * deployment (preview, `next dev`, staging): crawl nothing.
 */
export default function robots(): MetadataRoute.Robots {
  if (!isSiteIndexingEnabled()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api/",
        "/account",
        "/cart",
        "/checkout",
        "/wishlist",
        "/login",
        "/register",
        // Internal search results: endless near-copies of the category pages.
        "/search",
      ],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
