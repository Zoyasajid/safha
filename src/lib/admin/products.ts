import { slugify } from "@/lib/admin/api";
import type { AdminProduct } from "@/lib/admin/types";
import { safeUrl } from "@/lib/security/input";

export function emptyProduct(id: string, now: string): AdminProduct {
  return {
    id,
    sku: `SF-${Date.now().toString().slice(-6)}`,
    slug: "",
    title: "",
    shortDescription: "",
    description: "",
    authorId: "",
    categoryIds: [],
    language: "English",
    bookType: "Paperback",
    publisher: "",
    isbn: "",
    edition: "Paperback",
    publicationDate: now.slice(0, 10),
    pages: 200,
    price: 0,
    costPrice: 0,
    currency: "PKR",
    stock: 0,
    lowStockThreshold: 5,
    allowBackorders: false,
    images: [],
    coverTone: "#2C2416",
    accent: "#C4A35A",
    featured: false,
    bestseller: false,
    newArrival: false,
    deal: false,
    status: "active",
    seoTitle: "",
    seoDescription: "",
    seoKeywords: "",
    weightGrams: 300,
    lengthCm: 21,
    widthCm: 14,
    heightCm: 2,
    deliveryInfo:
      "Karachi next-day on orders before 2pm. Nationwide 2–5 working days.",
    reviewsEnabled: true,
    showRating: true,
    rating: 0,
    reviewCount: 0,
    createdAt: now,
    updatedAt: now,
  };
}

export function normalizeProduct(p: AdminProduct): AdminProduct {
  const sale =
    p.salePrice && p.salePrice > 0 && p.salePrice < p.price
      ? p.salePrice
      : undefined;
  return {
    ...p,
    title: p.title.trim(),
    // Only real links are kept as cover images.
    images: (Array.isArray(p.images) ? p.images : [])
      .map((image) => ({ ...image, url: safeUrl(image?.url) }))
      .filter((image) => image.url),
    slug: p.slug.trim() || slugify(p.title),
    deal: Boolean(sale),
    salePrice: sale,
    stock: Math.max(0, Number(p.stock) || 0),
    price: Math.max(0, Number(p.price) || 0),
  };
}

/** The storefront's book shape. */
export function toBook(product: AdminProduct) {
  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    titleUrdu: product.titleUrdu,
    authorId: product.authorId,
    price: product.salePrice ?? product.price,
    originalPrice: product.salePrice ? product.price : undefined,
    rating: product.rating,
    reviewCount: product.reviewCount,
    stock: product.stock,
    language: product.language,
    categorySlugs: product.categoryIds,
    isbn: product.isbn,
    publisher: product.publisher,
    pages: product.pages,
    edition: product.edition,
    year: Number(
      product.publicationDate?.slice(0, 4) ?? new Date().getFullYear(),
    ),
    format:
      (product.bookType as "Paperback" | "Hardcover" | "2-Volume Set") ||
      "Paperback",
    description: product.description || product.shortDescription,
    featured: product.featured,
    bestseller: product.bestseller,
    newArrival: product.newArrival,
    coverImage: product.images?.[0]?.url ?? "",
    coverTone: product.coverTone,
    accent: product.accent,
  };
}
