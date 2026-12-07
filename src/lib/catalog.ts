import { cache } from "react";
import { db } from "@/lib/admin/cache";
import { toBook } from "@/lib/admin/products";
import type { AdminAuthor } from "@/lib/admin/types";
import type { Book } from "@/types";

/**
 * Every book the shop sells, from the database. Only active products are
 * shown; a book out of stock stays listed and is marked as such.
 *
 * A shop book's id is its slug: carts, wishlists and orders keep working when
 * a product record is recreated, and order lines stay readable.
 *
 * The product list is cached on the server (see `lib/admin/cache.ts`), so a
 * page view does not wait on Firestore.
 */
export const getBooks = cache(async (): Promise<Book[]> =>
  (await db.products())
    .filter((product) => product.status === "active")
    .map((product) => ({ ...toBook(product), id: product.slug }) as Book),
);

/** The authors shown in the shop: active ones, from the same server cache. */
export const getAuthors = cache(async (): Promise<AdminAuthor[]> =>
  (await db.authors()).filter((author) => author.status === "active"),
);
