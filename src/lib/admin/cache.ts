import { revalidateTag, unstable_cache } from "next/cache";
import { readFirestoreAuthors } from "@/lib/admin/firestore-authors";
import {
  readFirestoreProducts,
  readRecords,
  readSettings,
} from "@/lib/admin/firestore-catalog";
import { readFirestoreOrders } from "@/lib/admin/firestore-orders";

/**
 * A Firestore read takes 0.3–0.6s from here, so the lists the admin and the
 * shop show are kept in the server cache. Every route that writes calls
 * `refresh` for what it changed, so the next read is fresh. The five-minute
 * limit only matters for edits made straight in the Firebase console.
 */
const MAX_AGE_SECONDS = 300;

function cachedList<T>(name: string, read: () => Promise<T>) {
  return unstable_cache(read, ["db", name], {
    tags: [name],
    revalidate: MAX_AGE_SECONDS,
  });
}

export const db = {
  products: cachedList("products", readFirestoreProducts),
  authors: cachedList("authors", readFirestoreAuthors),
  orders: cachedList("orders", readFirestoreOrders),
  categories: cachedList("categories", () => readRecords("categories")),
  customers: cachedList("customers", () => readRecords("customers")),
  reviews: cachedList("reviews", () => readRecords("reviews")),
  coupons: cachedList("coupons", () => readRecords("coupons")),
  wishlist: cachedList("wishlist", () => readRecords("wishlist")),
  settings: cachedList("settings", readSettings),
};

export type CachedList = keyof typeof db;

/** Call after a write so the next read comes from Firestore. */
export function refresh(...names: CachedList[]) {
  for (const name of names) revalidateTag(name, { expire: 0 });
}
