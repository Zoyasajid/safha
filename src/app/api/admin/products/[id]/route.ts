import { NextResponse } from "next/server";
import { guard, guardDb, jsonError } from "@/lib/admin/api";
import {
  createFirestoreProduct,
  deleteFirestoreProduct,
  readFirestoreProductById,
  updateFirestoreProduct,
} from "@/lib/admin/firestore-catalog";
import { normalizeProduct } from "@/lib/admin/products";
import type { AdminProduct } from "@/lib/admin/types";
import { db, refresh } from "@/lib/admin/cache";
import { ensureAuthor } from "@/lib/admin/ensure-author";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, ctx: Ctx) {
  const auth = await guard();
  if (!auth.ok) return auth.res;
  const { id } = await ctx.params;
  const [products, authors, categories] = await Promise.all([
    db.products(),
    db.authors(),
    db.categories(),
  ]);
  const product = products.find((item) => item.id === id);
  if (!product) return jsonError("Product not found.", 404);
  return NextResponse.json({ product, authors, categories });
}

export async function PATCH(request: Request, ctx: Ctx) {
  const auth = await guardDb();
  if (!auth.ok) return auth.res;
  const { id } = await ctx.params;
  const { action, newAuthorName, ...patch } =
    (await request.json()) as Partial<AdminProduct> & {
      action?: string;
      newAuthorName?: string;
    };
  const now = new Date().toISOString();
  try {
    if (action === "duplicate") {
      const current = await readFirestoreProductById(id);
      if (!current) return jsonError("Product not found.", 404);
      const copy = await createFirestoreProduct(
        normalizeProduct({
          ...current,
          sku: `${current.sku}-COPY`,
          slug: `${current.slug}-copy`,
          title: `${current.title} (Copy)`,
          createdAt: now,
          updatedAt: now,
          status: "draft",
        }),
      );
      refresh("products");
      return NextResponse.json({ product: copy });
    }
    // Only when the save says who the author is; a stock or price change
    // carries no author and leaves it alone.
    const author =
      newAuthorName?.trim() || patch.authorId
        ? await ensureAuthor(patch.authorId, newAuthorName)
        : null;
    if (author) patch.authorId = author.authorId;
    const updated = await updateFirestoreProduct(id, (current) =>
      normalizeProduct({
        ...current,
        ...patch,
        createdAt: current.createdAt,
        updatedAt: now,
      }),
    );
    if (!updated) return jsonError("Product not found.", 404);
    refresh("products");
    return NextResponse.json({ product: updated, author: author?.created });
  } catch (error) {
    console.error("Failed to update product:", error);
    return jsonError("Unable to update product in Firebase.", 500);
  }
}

export async function DELETE(_: Request, ctx: Ctx) {
  const auth = await guardDb();
  if (!auth.ok) return auth.res;
  const { id } = await ctx.params;
  try {
    const removed = await deleteFirestoreProduct(id);
    if (!removed) return jsonError("Product not found.", 404);
    refresh("products");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to delete product:", error);
    return jsonError("Unable to delete product from Firebase.", 500);
  }
}
