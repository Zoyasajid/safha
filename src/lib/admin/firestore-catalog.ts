import {
  getFirebaseAdminDb,
  isFirebaseAdminConfigured,
} from "@/lib/firebase-admin";
import { SITE } from "@/lib/constants";
import { emptyProduct } from "@/lib/admin/products";
import type {
  AdminCategory,
  AdminCoupon,
  AdminCustomer,
  AdminProduct,
  AdminReview,
  StoreSettings,
  WishlistEntry,
} from "@/lib/admin/types";

/** Everything the admin manages lives in these Firestore collections. */
type RecordTypes = {
  categories: AdminCategory;
  coupons: AdminCoupon;
  reviews: AdminReview;
  customers: AdminCustomer;
  wishlist: WishlistEntry;
};
export type RecordCollection = keyof RecordTypes;

const SETTINGS_DOC = "store";

/** Shown until settings are first saved; values come from the site constants. */
export const defaultSettings: StoreSettings = {
  storeName: SITE.name,
  logoText: SITE.name,
  email: SITE.email,
  phone: SITE.phone,
  whatsapp: SITE.whatsapp,
  address: SITE.address,
  hours: SITE.hours,
  shippingInfo: `${SITE.karachiDelivery} ${SITE.pakistanDelivery}`,
  returnPolicy:
    "Unused copies in original condition may be returned within 7 days. Damaged parcels: photograph and write within 48 hours.",
  instagram: "https://www.instagram.com/safha_bookstore/",
  facebook: "https://www.facebook.com/profile.php?id=61594633775331",
  whatsappLink: "https://wa.me/923120258090",
  cashOnDelivery: true,
  onlinePayments: true,
  jazzCash: true,
  easyPaisa: true,
  cards: true,
};

export function withoutUndefined<T extends object>(value: T) {
  return Object.fromEntries(
    Object.entries(value).filter(([, field]) => field !== undefined),
  );
}

function newestFirst<T>(items: T[]) {
  const stamp = (item: T) => {
    const record = item as { createdAt?: unknown; date?: unknown };
    return String(record.createdAt ?? record.date ?? "");
  };
  return items.sort((a, b) => stamp(b).localeCompare(stamp(a)));
}

/* ---------- Products ---------- */

function toProduct(id: string, raw: Record<string, unknown>): AdminProduct {
  const createdAt =
    typeof raw.createdAt === "string" ? raw.createdAt : new Date(0).toISOString();
  return { ...emptyProduct(id, createdAt), ...raw, id } as AdminProduct;
}

export async function readFirestoreProducts(): Promise<AdminProduct[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snapshot = await getFirebaseAdminDb().collection("products").get();
  return newestFirst(
    snapshot.docs.map((doc) => toProduct(doc.id, doc.data())),
  );
}

export async function readFirestoreProductById(
  id: string,
): Promise<AdminProduct | null> {
  if (!isFirebaseAdminConfigured()) return null;
  const doc = await getFirebaseAdminDb().collection("products").doc(id).get();
  return doc.exists ? toProduct(doc.id, doc.data() ?? {}) : null;
}

/** Saves a new product under a generated id; a taken slug gets a short suffix. */
export async function createFirestoreProduct(
  product: AdminProduct,
): Promise<AdminProduct> {
  const collection = getFirebaseAdminDb().collection("products");
  const taken = await collection
    .where("slug", "==", product.slug)
    .limit(1)
    .get();
  const ref = collection.doc();
  const item: AdminProduct = {
    ...product,
    id: ref.id,
    slug: taken.empty
      ? product.slug
      : `${product.slug}-${Date.now().toString().slice(-4)}`,
  };
  await ref.create(withoutUndefined(item));
  return item;
}

/** Replaces a product with what `change` returns. Null when it does not exist. */
export async function updateFirestoreProduct(
  id: string,
  change: (current: AdminProduct) => AdminProduct,
): Promise<AdminProduct | null> {
  const ref = getFirebaseAdminDb().collection("products").doc(id);
  const snapshot = await ref.get();
  if (!snapshot.exists) return null;
  const next = {
    ...change(toProduct(snapshot.id, snapshot.data() ?? {})),
    id: snapshot.id,
  };
  await ref.set(withoutUndefined(next));
  return next;
}

export async function deleteFirestoreProduct(id: string): Promise<boolean> {
  const ref = getFirebaseAdminDb().collection("products").doc(id);
  const snapshot = await ref.get();
  if (!snapshot.exists) return false;
  await ref.delete();
  return true;
}

/** Applies one change to many products; `change` returns null to delete. */
export async function bulkUpdateFirestoreProducts(
  ids: string[],
  change: (current: AdminProduct) => AdminProduct | null,
): Promise<number> {
  const firestore = getFirebaseAdminDb();
  const collection = firestore.collection("products");
  const snapshots = await Promise.all(
    ids.map((id) => collection.doc(id).get()),
  );
  const batch = firestore.batch();
  let changed = 0;
  for (const snapshot of snapshots) {
    if (!snapshot.exists) continue;
    const next = change(toProduct(snapshot.id, snapshot.data() ?? {}));
    if (next) batch.set(snapshot.ref, withoutUndefined(next));
    else batch.delete(snapshot.ref);
    changed += 1;
  }
  if (changed > 0) await batch.commit();
  return changed;
}

/* ---------- Categories, coupons, reviews, customers, wishlist ---------- */

export async function readRecords<K extends RecordCollection>(
  name: K,
): Promise<RecordTypes[K][]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snapshot = await getFirebaseAdminDb().collection(name).get();
  return newestFirst(
    snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }) as RecordTypes[K]),
  );
}

/** Saves a new record under its own id. Null when that id is already taken. */
export async function createRecord<K extends RecordCollection>(
  name: K,
  item: RecordTypes[K],
): Promise<RecordTypes[K] | null> {
  const ref = getFirebaseAdminDb().collection(name).doc(item.id);
  if ((await ref.get()).exists) return null;
  await ref.create(withoutUndefined(item));
  return item;
}

export async function updateRecord<K extends RecordCollection>(
  name: K,
  id: string,
  patch: Partial<RecordTypes[K]>,
): Promise<RecordTypes[K] | null> {
  const ref = getFirebaseAdminDb().collection(name).doc(id);
  const snapshot = await ref.get();
  if (!snapshot.exists) return null;
  const next = { ...snapshot.data(), ...patch, id } as RecordTypes[K];
  await ref.set(withoutUndefined(next));
  return next;
}

export async function deleteRecord(
  name: RecordCollection,
  id: string,
): Promise<boolean> {
  const ref = getFirebaseAdminDb().collection(name).doc(id);
  const snapshot = await ref.get();
  if (!snapshot.exists) return false;
  await ref.delete();
  return true;
}

/** Deletes a category together with its sub-categories. */
export async function deleteCategory(id: string): Promise<boolean> {
  const firestore = getFirebaseAdminDb();
  const collection = firestore.collection("categories");
  const [own, children] = await Promise.all([
    collection.doc(id).get(),
    collection.where("parentId", "==", id).get(),
  ]);
  if (!own.exists) return false;
  const batch = firestore.batch();
  batch.delete(own.ref);
  children.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
  return true;
}

/* ---------- Settings ---------- */

export async function readSettings(): Promise<StoreSettings> {
  if (!isFirebaseAdminConfigured()) return defaultSettings;
  const doc = await getFirebaseAdminDb()
    .collection("settings")
    .doc(SETTINGS_DOC)
    .get();
  return { ...defaultSettings, ...(doc.data() ?? {}) };
}

export async function updateSettings(
  patch: Partial<StoreSettings>,
): Promise<StoreSettings> {
  const next = { ...(await readSettings()), ...patch };
  await getFirebaseAdminDb()
    .collection("settings")
    .doc(SETTINGS_DOC)
    .set(withoutUndefined(next));
  return next;
}
