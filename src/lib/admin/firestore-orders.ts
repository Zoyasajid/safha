import {
  getFirebaseAdminDb,
  isFirebaseAdminConfigured,
} from "@/lib/firebase-admin";
import type { AdminOrder, OrderStatus, PaymentStatus } from "@/lib/admin/types";

const orderStatuses: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
  "Returned",
];

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

function numberValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function normalizeDate(value: unknown) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "toDate" in value) {
    const toDate = (value as { toDate?: () => Date }).toDate;
    if (typeof toDate === "function") return toDate.call(value).toISOString();
  }
  return new Date(0).toISOString();
}

function normalizeOrder(id: string, raw: Record<string, unknown>): AdminOrder {
  const customer = asRecord(raw.customer);
  const address = asRecord(raw.address ?? customer);
  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const rawStatus = stringValue(raw.status);
  const rawPaymentStatus = stringValue(raw.paymentStatus);
  const paymentStatuses: PaymentStatus[] = [
    "pending",
    "unpaid",
    "paid",
    "failed",
    "refunded",
  ];

  return {
    id: stringValue(raw.id) || id,
    customerId: stringValue(raw.customerId),
    customerName:
      stringValue(customer.name) || stringValue(address.fullName) || "Customer",
    customerEmail: stringValue(customer.email ?? raw.customerEmail),
    createdAt: normalizeDate(raw.createdAt),
    items: rawItems.map((value) => {
      const item = asRecord(value);
      return {
        productId: stringValue(item.bookId ?? item.productId),
        title: stringValue(item.bookName ?? item.title) || "Book",
        quantity: numberValue(item.quantity),
        price: numberValue(item.unitPrice ?? item.price),
      };
    }),
    subtotal: numberValue(raw.subtotal),
    shipping: numberValue(raw.shipping),
    discount: numberValue(raw.discount),
    total: numberValue(raw.total),
    ...(typeof raw.coupon === "string" ? { coupon: raw.coupon } : {}),
    paymentMethod: raw.paymentMethod === "online" ? "online" : "cod",
    ...(typeof raw.onlinePaymentMethod === "string"
      ? { onlinePaymentMethod: raw.onlinePaymentMethod }
      : {}),
    paymentStatus: paymentStatuses.includes(rawPaymentStatus as PaymentStatus)
      ? (rawPaymentStatus as PaymentStatus)
      : "pending",
    status: orderStatuses.includes(rawStatus as OrderStatus)
      ? (rawStatus as OrderStatus)
      : "Pending",
    address: {
      fullName:
        stringValue(address.fullName) ||
        stringValue(customer.name) ||
        "Customer",
      phone: stringValue(address.phone),
      line1: stringValue(address.line1),
      area: stringValue(address.area),
      city: stringValue(address.city),
      province: stringValue(address.province),
      postalCode: stringValue(address.postalCode),
    },
  };
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    typeof value === "string" && orderStatuses.includes(value as OrderStatus)
  );
}

export async function readFirestoreOrders(): Promise<AdminOrder[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snapshot = await getFirebaseAdminDb().collection("orders").get();
  return snapshot.docs
    .map((doc) => normalizeOrder(doc.id, doc.data()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

const paymentStatusValues: PaymentStatus[] = [
  "pending",
  "unpaid",
  "paid",
  "failed",
  "refunded",
];

export function isPaymentStatus(value: unknown): value is PaymentStatus {
  return (
    typeof value === "string" &&
    paymentStatusValues.includes(value as PaymentStatus)
  );
}

/**
 * Changes an order's status, its payment status, or both. A cash-on-delivery
 * order marked Delivered counts as paid (the courier collected the money),
 * unless the same change sets the payment status itself.
 */
export async function updateFirestoreOrder(
  id: string,
  change: { status?: OrderStatus; paymentStatus?: PaymentStatus },
) {
  if (!isFirebaseAdminConfigured()) {
    throw new Error("Firebase Admin credentials are not configured.");
  }
  const snapshot = await getFirebaseAdminDb()
    .collection("orders")
    .where("id", "==", id)
    .limit(1)
    .get();
  const order = snapshot.docs[0];
  if (!order) return null;
  const current = order.data();
  const update: Record<string, string> = {};
  if (change.status) update.status = change.status;
  if (change.paymentStatus) {
    update.paymentStatus = change.paymentStatus;
  } else if (
    change.status === "Delivered" &&
    current.paymentMethod === "cod" &&
    (current.paymentStatus === "unpaid" || current.paymentStatus === "pending")
  ) {
    update.paymentStatus = "paid";
  }
  if (Object.keys(update).length === 0) {
    return normalizeOrder(order.id, current);
  }
  await order.ref.update(update);
  return normalizeOrder(order.id, { ...current, ...update });
}

export async function deleteFirestoreOrder(id: string) {
  if (!isFirebaseAdminConfigured()) {
    throw new Error("Firebase Admin credentials are not configured.");
  }
  const orders = getFirebaseAdminDb().collection("orders");
  const snapshot = await orders.where("id", "==", id).limit(1).get();
  const ref = snapshot.docs[0]?.ref ?? orders.doc(id);
  const existing = await ref.get();
  if (!existing.exists) return false;
  await ref.delete();
  return true;
}
