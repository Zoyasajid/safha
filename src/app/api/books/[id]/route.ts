import { NextResponse } from "next/server";
import { guardDb, jsonError } from "@/lib/admin/api";
import {
  deleteFirestoreProduct,
  updateFirestoreProduct,
} from "@/lib/admin/firestore-catalog";
import { normalizeProduct, toBook } from "@/lib/admin/products";
import type { AdminProduct } from "@/lib/admin/types";
import { db, refresh } from "@/lib/admin/cache";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const product = (await db.products()).find((item) => item.id === id);
  if (!product) return jsonError("Book not found.", 404);
  return NextResponse.json({ book: toBook(product) });
}

export async function PATCH(request: Request, ctx: Ctx) {
  const auth = await guardDb();
  if (!auth.ok) return auth.res;
  const { id } = await ctx.params;
  const body = (await request.json()) as Partial<AdminProduct> & {
    categorySlugs?: string[];
    format?: string;
    coverImage?: string;
    year?: number;
  };

  const updated = await updateFirestoreProduct(id, (current) =>
    normalizeProduct({
      ...current,
      ...body,
      categoryIds:
        Array.isArray(body.categoryIds) && body.categoryIds.length > 0
          ? body.categoryIds
          : Array.isArray(body.categorySlugs)
            ? body.categorySlugs
            : current.categoryIds,
      bookType: body.bookType ?? body.format ?? current.bookType,
      shortDescription:
        typeof body.shortDescription === "string"
          ? body.shortDescription
          : (body.description ?? current.shortDescription),
      description:
        typeof body.description === "string"
          ? body.description
          : current.description,
      publicationDate:
        typeof body.publicationDate === "string"
          ? body.publicationDate
          : body.year
            ? `${body.year}-01-01`
            : current.publicationDate,
      images:
        Array.isArray(body.images) && body.images.length > 0
          ? body.images
          : typeof body.coverImage === "string" && body.coverImage
            ? [
                {
                  id: `img-${Date.now()}`,
                  url: body.coverImage,
                  alt: `${current.title} cover`,
                },
              ]
            : current.images,
      price: Number(body.price ?? current.price),
      salePrice:
        typeof body.salePrice === "number" && body.salePrice > 0
          ? body.salePrice
          : body.salePrice === 0
            ? undefined
            : current.salePrice,
      stock: Number(body.stock ?? current.stock),
      updatedAt: new Date().toISOString(),
    }),
  );

  if (!updated) return jsonError("Book not found.", 404);
  refresh("products");
  return NextResponse.json({ book: toBook(updated) });
}

export async function DELETE(_: Request, ctx: Ctx) {
  const auth = await guardDb();
  if (!auth.ok) return auth.res;
  const { id } = await ctx.params;
  const removed = await deleteFirestoreProduct(id);

  if (!removed) return jsonError("Book not found.", 404);
  refresh("products");
  return NextResponse.json({ ok: true });
}
