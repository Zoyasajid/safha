import { NextResponse } from "next/server";
import { guard, guardDb, jsonError, slugify } from "@/lib/admin/api";
import { db, refresh } from "@/lib/admin/cache";
import {
  createRecord,
  deleteCategory,
  updateRecord,
} from "@/lib/admin/firestore-catalog";
import type { AdminCategory } from "@/lib/admin/types";

export async function GET() {
  const auth = await guard();
  if (!auth.ok) return auth.res;
  return NextResponse.json({ categories: await db.categories() });
}

export async function POST(request: Request) {
  const auth = await guardDb();
  if (!auth.ok) return auth.res;
  const body = (await request.json()) as Partial<AdminCategory>;
  if (!body.name?.trim()) return jsonError("Name is required.");
  const slug = slugify(body.slug?.trim() || body.name);
  if (!slug) return jsonError("Name is required.");
  // Books point at a category by its slug, so the slug is the record id.
  const category = await createRecord("categories", {
    id: slug,
    slug,
    name: body.name.trim(),
    nameUrdu: body.nameUrdu,
    description: body.description ?? "",
    image: body.image,
    parentId: body.parentId ?? null,
    status: body.status ?? "active",
    createdAt: new Date().toISOString(),
  });
  if (!category) return jsonError("This category already exists.", 409);
  refresh("categories");
  return NextResponse.json({ category }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await guardDb();
  if (!auth.ok) return auth.res;
  const { id, ...patch } = (await request.json()) as Partial<AdminCategory> & {
    id: string;
  };
  if (!id) return jsonError("Category id is required.");
  const updated = await updateRecord("categories", id, patch);
  if (!updated) return jsonError("Category not found.", 404);
  refresh("categories");
  return NextResponse.json({ category: updated });
}

export async function DELETE(request: Request) {
  const auth = await guardDb();
  if (!auth.ok) return auth.res;
  const { id } = (await request.json()) as { id: string };
  if (!id) return jsonError("Category id is required.");
  await deleteCategory(id);
  refresh("categories");
  return NextResponse.json({ ok: true });
}
