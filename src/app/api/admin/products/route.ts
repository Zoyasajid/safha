import { NextResponse } from "next/server";
import { guard, guardDb, jsonError, slugify } from "@/lib/admin/api";
import { createFirestoreProduct } from "@/lib/admin/firestore-catalog";
import { emptyProduct, normalizeProduct } from "@/lib/admin/products";
import type { AdminProduct } from "@/lib/admin/types";
import { db, refresh } from "@/lib/admin/cache";
import { ensureAuthor } from "@/lib/admin/ensure-author";

export async function GET() {
  const auth = await guard();
  if (!auth.ok) return auth.res;
  const [products, authors, categories] = await Promise.all([
    db.products(),
    db.authors(),
    db.categories(),
  ]);
  return NextResponse.json({ products, authors, categories });
}

export async function POST(request: Request) {
  const auth = await guardDb();
  if (!auth.ok) return auth.res;
  const { newAuthorName, ...body } = (await request.json()) as Partial<AdminProduct> & {
    newAuthorName?: string;
  };
  if (!body.title?.trim()) return jsonError("Title is required.");
  const now = new Date().toISOString();
  try {
    const author = await ensureAuthor(body.authorId, newAuthorName);
    const product = await createFirestoreProduct(
      normalizeProduct({
        ...emptyProduct("", now),
        ...body,
        authorId: author.authorId,
        // The link is made from the title; a title with no Latin letters
        // (e.g. Urdu only) gets a numbered one.
        slug:
          body.slug?.trim() || slugify(body.title) || `book-${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      }),
    );
    refresh("products");
    return NextResponse.json(
      { product, author: author.created },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to create product:", error);
    return jsonError("Unable to save product to Firebase.", 500);
  }
}
