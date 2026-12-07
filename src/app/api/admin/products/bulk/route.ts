import { NextResponse } from "next/server";
import { guardDb, jsonError } from "@/lib/admin/api";
import { bulkUpdateFirestoreProducts } from "@/lib/admin/firestore-catalog";
import { refresh } from "@/lib/admin/cache";

export async function POST(request: Request) {
  const auth = await guardDb();
  if (!auth.ok) return auth.res;
  const body = (await request.json()) as {
    ids?: string[];
    action?: string;
    stock?: number;
  };
  const ids = body.ids ?? [];
  if (!ids.length) return jsonError("Select at least one product.");
  const now = new Date().toISOString();
  try {
    await bulkUpdateFirestoreProducts(ids, (p) => {
      if (body.action === "delete") return null;
      if (body.action === "activate")
        return { ...p, status: "active", updatedAt: now };
      if (body.action === "deactivate")
        return { ...p, status: "inactive", updatedAt: now };
      if (body.action === "feature")
        return { ...p, featured: true, updatedAt: now };
      if (body.action === "unfeature")
        return { ...p, featured: false, updatedAt: now };
      if (body.action === "set-stock" && typeof body.stock === "number") {
        return { ...p, stock: Math.max(0, body.stock), updatedAt: now };
      }
      return p;
    });
    refresh("products");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to bulk update products:", error);
    return jsonError("Unable to update products in Firebase.", 500);
  }
}
