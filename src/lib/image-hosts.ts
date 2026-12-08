/**
 * Websites whose pictures Next.js resizes and re-compresses before sending
 * them to the visitor (a phone gets a small WebP, not the full-size file),
 * then keeps for a month. Covers and author photos are links to other sites,
 * so this is where most of a page's weight is saved.
 *
 * A picture from a site not listed here still shows; it just loads as-is.
 * Open Library is left out on purpose: its covers come through a slow
 * archive.org redirect and time out when fetched by the resizer.
 * Add a site's host when books start using it. The list is kept closed so the
 * resizer cannot be used by strangers to fetch any address they like.
 */
export const OPTIMIZED_IMAGE_HOSTS = [
  "cdn.shopify.com",
  "encrypted-tbn0.gstatic.com",
  "m.media-amazon.com",
  "i.dawn.com",
  "images.unsplash.com",
  "urdumom.com",
  "www.nsb.com",
  "sangemeel.shop",
  "duabookpalace.com",
  "greewaybook.com",
  "fareedbookcentre.com",
  "www.linkshop.pk",
  "myonlinebookshop.pk",
];

/** Whether Next.js can resize this picture: one of ours, or from a listed site. */
export function canOptimize(src: string) {
  if (src.startsWith("/")) return true;
  try {
    const url = new URL(src);
    return (
      url.protocol === "https:" && OPTIMIZED_IMAGE_HOSTS.includes(url.hostname)
    );
  } catch {
    return false;
  }
}
