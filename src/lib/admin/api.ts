import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { isFirebaseAdminConfigured } from "@/lib/firebase-admin";

export async function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function guard() {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false as const, res: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  return { ok: true as const, session: auth.session };
}

/** `guard`, plus a 503 when the Firestore credentials are missing. */
export async function guardDb() {
  const auth = await guard();
  if (!auth.ok) return auth;
  if (!isFirebaseAdminConfigured()) {
    return {
      ok: false as const,
      res: NextResponse.json(
        { error: "Firebase Admin credentials are not configured." },
        { status: 503 },
      ),
    };
  }
  return auth;
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
