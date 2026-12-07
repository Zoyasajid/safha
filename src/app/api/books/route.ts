import { NextResponse } from "next/server";
import { guardDb, jsonError, slugify } from "@/lib/admin/api";
import { createFirestoreProduct } from "@/lib/admin/firestore-catalog";
import { emptyProduct, normalizeProduct, toBook } from "@/lib/admin/products";
import type { AdminProduct } from "@/lib/admin/types";
import { db, refresh } from "@/lib/admin/cache";

export type BookApiPayload = Partial<AdminProduct> & {
  id?: string;
  categorySlugs?: string[];
  format?: string;
  coverImage?: string;
  year?: number;
  titleUrdu?: string;
};

function normalizeBookPayload(body: BookApiPayload): Partial<AdminProduct> {
  const year = Number(body.year ?? new Date().getFullYear());
  const categoryIds = Array.isArray(body.categoryIds)
    ? body.categoryIds
    : Array.isArray(body.categorySlugs)
      ? body.categorySlugs
      : [];
  const coverImage = typeof body.coverImage === "string" ? body.coverImage : "";
  const images =
    Array.isArray(body.images) && body.images.length > 0
      ? body.images
      : coverImage
        ? [
            {
              id: `img-${Date.now()}`,
              url: coverImage,
              alt: `${body.title ?? "Book"} cover`,
            },
          ]
        : [];

  return {
    ...body,
    title: typeof body.title === "string" ? body.title : "",
    slug:
      typeof body.slug === "string" && body.slug.trim()
        ? body.slug
        : slugify(body.title ?? ""),
    shortDescription:
      typeof body.shortDescription === "string"
        ? body.shortDescription
        : typeof body.description === "string"
          ? body.description
          : "",
    description: typeof body.description === "string" ? body.description : "",
    authorId: typeof body.authorId === "string" ? body.authorId : "",
    categoryIds:
      categoryIds.length > 0 ? categoryIds.map((value) => String(value)) : [],
    language:
      body.language === "English" || body.language === "Urdu"
        ? body.language
        : "English",
    bookType: body.bookType ?? body.format ?? "Paperback",
    publisher: typeof body.publisher === "string" ? body.publisher : "",
    isbn: typeof body.isbn === "string" ? body.isbn : "",
    edition: typeof body.edition === "string" ? body.edition : "Paperback",
    publicationDate:
      typeof body.publicationDate === "string"
        ? body.publicationDate
        : `${year}-01-01`,
    pages: Number(body.pages ?? 200),
    price: Number(body.price ?? 0),
    salePrice:
      typeof body.salePrice === "number" && body.salePrice > 0
        ? body.salePrice
        : undefined,
    stock: Number(body.stock ?? 0),
    lowStockThreshold: Number(body.lowStockThreshold ?? 5),
    allowBackorders: Boolean(body.allowBackorders),
    images,
    coverTone: typeof body.coverTone === "string" ? body.coverTone : "#2C2416",
    accent: typeof body.accent === "string" ? body.accent : "#C4A35A",
    featured: Boolean(body.featured),
    bestseller: Boolean(body.bestseller),
    newArrival: Boolean(body.newArrival),
    deal: Boolean(body.deal || body.salePrice),
    status:
      body.status === "inactive" || body.status === "draft"
        ? body.status
        : "active",
    seoTitle: typeof body.seoTitle === "string" ? body.seoTitle : "",
    seoDescription:
      typeof body.seoDescription === "string" ? body.seoDescription : "",
    seoKeywords: typeof body.seoKeywords === "string" ? body.seoKeywords : "",
    weightGrams: Number(body.weightGrams ?? 300),
    lengthCm: Number(body.lengthCm ?? 21),
    widthCm: Number(body.widthCm ?? 14),
    heightCm: Number(body.heightCm ?? 2),
    deliveryInfo:
      typeof body.deliveryInfo === "string"
        ? body.deliveryInfo
        : "Karachi next-day on orders before 2pm. Nationwide 2–5 working days.",
    reviewsEnabled: body.reviewsEnabled !== false,
    showRating: body.showRating !== false,
    rating: Number(body.rating ?? 0),
    reviewCount: Number(body.reviewCount ?? 0),
  };
}

export async function GET() {
  const products = await db.products();
  return NextResponse.json({ books: products.map(toBook) });
}

export async function POST(request: Request) {
  const auth = await guardDb();
  if (!auth.ok) return auth.res;
  const body = (await request.json()) as BookApiPayload;
  if (!body.title?.trim()) return jsonError("Book title is required.");

  const now = new Date().toISOString();
  try {
    const created = await createFirestoreProduct(
      normalizeProduct({
        ...emptyProduct("", now),
        ...normalizeBookPayload(body),
        slug: (body.slug ?? slugify(body.title)).trim() || slugify(body.title),
        createdAt: now,
        updatedAt: now,
      }),
    );
    refresh("products");
    return NextResponse.json({ book: toBook(created) }, { status: 201 });
  } catch (error) {
    console.error("Failed to create book:", error);
    return jsonError("Unable to save book to Firebase.", 500);
  }
}
