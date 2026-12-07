import { NextResponse } from "next/server";
import { guard } from "@/lib/admin/api";
import { db } from "@/lib/admin/cache";
import type { AdminDB } from "@/lib/admin/types";

export async function GET() {
  const auth = await guard();
  if (!auth.ok) return auth.res;
  const [
    products,
    categories,
    authors,
    customers,
    orders,
    reviews,
    coupons,
    wishlist,
    settings,
  ] = await Promise.all([
    db.products(),
    db.categories(),
    db.authors(),
    db.customers(),
    db.orders(),
    db.reviews(),
    db.coupons(),
    db.wishlist(),
    db.settings(),
  ]);
  const data: AdminDB = {
    products,
    categories,
    authors,
    customers,
    orders,
    reviews,
    coupons,
    wishlist,
    settings,
  };
  return NextResponse.json(data);
}
