import { NextResponse } from "next/server";
import { guard, jsonError, slugify } from "@/lib/admin/api";
import { db, refresh, type CachedList } from "@/lib/admin/cache";
import {
  createRecord,
  deleteCategory,
  deleteRecord,
  updateRecord,
  updateSettings,
  type RecordCollection,
} from "@/lib/admin/firestore-catalog";
import {
  createFirestoreAuthor,
  deleteFirestoreAuthor,
  updateFirestoreAuthor,
} from "@/lib/admin/firestore-authors";
import { isFirebaseAdminConfigured } from "@/lib/firebase-admin";
import { safeUrl } from "@/lib/security/input";
import {
  deleteFirestoreOrder,
  isOrderStatus,
  isPaymentStatus,
  updateFirestoreOrder,
} from "@/lib/admin/firestore-orders";
import type {
  AdminCategory,
  AdminCoupon,
  StoreSettings,
} from "@/lib/admin/types";

type Ctx = { params: Promise<{ resource: string }> };

const collections = [
  "categories",
  "authors",
  "orders",
  "customers",
  "reviews",
  "coupons",
  "settings",
];
/** Resources kept in their own Firestore collection (or the settings doc). */
const editable = ["categories", "customers", "reviews", "coupons", "settings"];

export async function GET(_: Request, ctx: Ctx) {
  const auth = await guard();
  if (!auth.ok) return auth.res;
  const { resource } = await ctx.params;
  if (!collections.includes(resource))
    return jsonError("Resource not found.", 404);
  return NextResponse.json({
    [resource]: await db[resource as CachedList](),
  });
}

export async function POST(request: Request, ctx: Ctx) {
  const auth = await guard();
  if (!auth.ok) return auth.res;
  const { resource } = await ctx.params;
  const body = (await request.json()) as Record<string, unknown>;
  const now = new Date().toISOString();
  if (resource === "authors") {
    if (typeof body.name !== "string" || !body.name.trim()) {
      return jsonError("A valid author name is required.");
    }
    if (!isFirebaseAdminConfigured()) {
      return jsonError("Firebase Admin credentials are not configured.", 503);
    }
    try {
      const author = await createFirestoreAuthor({
        slug:
          typeof body.slug === "string" && body.slug.trim()
            ? slugify(body.slug)
            : slugify(body.name),
        name: body.name.trim(),
        nameUrdu:
          typeof body.nameUrdu === "string" ? body.nameUrdu.trim() : undefined,
        bio: String(body.bio ?? ""),
        location: String(body.location ?? "Pakistan"),
        image: safeUrl(body.image) || undefined,
        coverTone:
          typeof body.coverTone === "string" ? body.coverTone : "#315264",
        status: body.status === "inactive" ? "inactive" : "active",
        createdAt: now,
      });
      refresh(resource as CachedList);
      return NextResponse.json({ item: author }, { status: 201 });
    } catch (error) {
      const firestoreError = error as { code?: number | string };
      if (
        firestoreError.code === 6 ||
        firestoreError.code === "already-exists"
      ) {
        return jsonError("An author with this name already exists.", 409);
      }
      return jsonError("Unable to save author to Firebase.", 500);
    }
  }
  if (!isFirebaseAdminConfigured()) {
    return jsonError("Firebase Admin credentials are not configured.", 503);
  }
  try {
    if (resource === "categories") {
      if (typeof body.name !== "string" || !body.name.trim()) {
        return jsonError("A valid category name is required.");
      }
      // Books point at a category by its slug, so the slug is the record id.
      const slug = slugify(
        typeof body.slug === "string" && body.slug.trim()
          ? body.slug
          : body.name,
      );
      if (!slug) return jsonError("A valid category name is required.");
      const item: AdminCategory = {
        id: slug,
        slug,
        name: body.name.trim(),
        description: String(body.description ?? ""),
        image: safeUrl(body.image) || undefined,
        parentId: typeof body.parentId === "string" ? body.parentId : null,
        status: body.status === "inactive" ? "inactive" : "active",
        createdAt: now,
      };
      const created = await createRecord("categories", item);
      if (!created) return jsonError("This category already exists.", 409);
      refresh(resource as CachedList);
      return NextResponse.json({ item: created }, { status: 201 });
    }
    if (resource === "coupons") {
      if (typeof body.code !== "string" || !body.code.trim()) {
        return jsonError("A valid coupon code is required.");
      }
      const code = body.code.trim().toUpperCase();
      const item: AdminCoupon = {
        id: `cpn-${slugify(code)}`,
        code,
        label: String(body.label ?? "Promotion"),
        type: body.type === "fixed" ? "fixed" : "percent",
        value: Number(body.value ?? 0),
        minOrder: Number(body.minOrder ?? 0),
        maxDiscount: Number(body.maxDiscount ?? 0) || undefined,
        startDate: String(body.startDate ?? now.slice(0, 10)),
        expiryDate: String(body.expiryDate ?? now.slice(0, 10)),
        usageLimit: Number(body.usageLimit ?? 100),
        usedCount: 0,
        active: true,
      };
      const created = await createRecord("coupons", item);
      if (!created) return jsonError("This coupon code already exists.", 409);
      refresh(resource as CachedList);
      return NextResponse.json({ item: created }, { status: 201 });
    }
  } catch (error) {
    console.error(`Failed to create ${resource}:`, error);
    return jsonError("Unable to save to Firebase.", 500);
  }
  return jsonError("Resource not found.", 404);
}

export async function PATCH(request: Request, ctx: Ctx) {
  const auth = await guard();
  if (!auth.ok) return auth.res;
  const { resource } = await ctx.params;
  const body = (await request.json()) as Record<string, unknown> & {
    id?: string;
  };
  if (resource === "orders") {
    const status = isOrderStatus(body.status) ? body.status : undefined;
    const paymentStatus = isPaymentStatus(body.paymentStatus)
      ? body.paymentStatus
      : undefined;
    if (
      !body.id ||
      (!status && !paymentStatus) ||
      (body.status !== undefined && !status) ||
      (body.paymentStatus !== undefined && !paymentStatus)
    ) {
      return jsonError("A valid order id and status are required.");
    }
    try {
      const item = await updateFirestoreOrder(body.id, {
        status,
        paymentStatus,
      });
      if (!item) return jsonError("Order not found.", 404);
      refresh(resource as CachedList);
      return NextResponse.json({ item });
    } catch {
      return jsonError("Unable to update order status.", 500);
    }
  }
  if (resource === "authors") {
    if (!body.id || typeof body.name !== "string" || !body.name.trim()) {
      return jsonError("A valid author id and name are required.");
    }
    if (!isFirebaseAdminConfigured()) {
      return jsonError("Firebase Admin credentials are not configured.", 503);
    }
    try {
      const updated = await updateFirestoreAuthor(body.id, {
        slug:
          typeof body.slug === "string" && body.slug.trim()
            ? slugify(body.slug)
            : slugify(body.name),
        name: body.name.trim(),
        nameUrdu:
          typeof body.nameUrdu === "string" ? body.nameUrdu.trim() : undefined,
        bio: String(body.bio ?? ""),
        location: String(body.location ?? ""),
        image: safeUrl(body.image) || undefined,
        coverTone:
          typeof body.coverTone === "string" ? body.coverTone : "#315264",
        status: body.status === "inactive" ? "inactive" : "active",
      });
      if (!updated) return jsonError("Author not found.", 404);
      refresh(resource as CachedList);
      return NextResponse.json({ item: updated });
    } catch {
      return jsonError("Unable to update author in Firebase.", 500);
    }
  }
  if (!isFirebaseAdminConfigured()) {
    return jsonError("Firebase Admin credentials are not configured.", 503);
  }
  if (!editable.includes(resource)) return jsonError("Resource not found.", 404);
  try {
    if (resource === "settings") {
      const item = await updateSettings(body as Partial<StoreSettings>);
      refresh(resource as CachedList);
      return NextResponse.json({ item });
    }
    if (!body.id) return jsonError("Record id is required.");
    const { id, ...patch } = body;
    const item = await updateRecord(resource as RecordCollection, id, patch);
    if (!item) return jsonError("Record not found.", 404);
    refresh(resource as CachedList);
    return NextResponse.json({ item });
  } catch (error) {
    console.error(`Failed to update ${resource}:`, error);
    return jsonError("Unable to save to Firebase.", 500);
  }
}

export async function DELETE(request: Request, ctx: Ctx) {
  const auth = await guard();
  if (!auth.ok) return auth.res;
  const { resource } = await ctx.params;
  const { id, ids } = (await request.json()) as {
    id?: string;
    ids?: unknown;
  };
  if (resource === "orders") {
    const orderIds = Array.isArray(ids)
      ? ids.filter((value): value is string => typeof value === "string")
      : id
        ? [id]
        : [];
    if (orderIds.length === 0) return jsonError("Order id is required.");
    try {
      const results = await Promise.all(orderIds.map(deleteFirestoreOrder));
      const deleted = results.filter(Boolean).length;
      if (deleted === 0) return jsonError("Order not found.", 404);
      refresh(resource as CachedList);
      return NextResponse.json({ ok: true, deleted });
    } catch {
      return jsonError("Unable to delete order.", 500);
    }
  }
  if (!id || resource === "settings")
    return jsonError("Record id is required.");
  if (resource === "authors") {
    if (!isFirebaseAdminConfigured()) {
      return jsonError("Firebase Admin credentials are not configured.", 503);
    }
    try {
      const removed = await deleteFirestoreAuthor(id);
      if (!removed) return jsonError("Author not found.", 404);
      refresh(resource as CachedList);
      return NextResponse.json({ ok: true });
    } catch {
      return jsonError("Unable to delete author from Firebase.", 500);
    }
  }
  if (!isFirebaseAdminConfigured()) {
    return jsonError("Firebase Admin credentials are not configured.", 503);
  }
  if (!editable.includes(resource)) return jsonError("Resource not found.", 404);
  try {
    const removed =
      resource === "categories"
        ? await deleteCategory(id)
        : await deleteRecord(resource as RecordCollection, id);
    if (!removed) return jsonError("Record not found.", 404);
    refresh(resource as CachedList);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(`Failed to delete ${resource}:`, error);
    return jsonError("Unable to delete from Firebase.", 500);
  }
}
