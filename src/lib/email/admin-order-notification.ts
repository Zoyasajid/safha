import { Resend } from "resend";
import { formatPKR } from "@/lib/books";

type NotificationOrder = {
  id: string;
  createdAt: string;
  items: { bookName: string; quantity: number; unitPrice: number; amount: number }[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  coupon?: string;
  paymentMethod: string;
  onlinePaymentMethod?: string;
  customer: {
    name: string;
    email: string;
    phone: string;
    emergencyPhone?: string;
    line1: string;
    city: string;
    postalCode: string;
  };
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Emails the shop admin about a newly placed order.
 * Never throws: a failed notification must not fail the order.
 *
 * Without a verified Resend domain, ORDER_NOTIFICATION_EMAIL must be the
 * email address of the Resend account itself.
 */
export async function sendAdminOrderNotification(order: NotificationOrder) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  // Strip whitespace and stray quotes that often sneak in when pasting into a
  // hosting dashboard; Resend compares the recipient exactly.
  const to = process.env.ORDER_NOTIFICATION_EMAIL?.trim()
    .replace(/^["']|["']$/g, "")
    .trim()
    .toLowerCase();

  if (!apiKey || !from || !to) {
    console.warn(
      "Admin order notification skipped: RESEND_API_KEY, RESEND_FROM_EMAIL or ORDER_NOTIFICATION_EMAIL is not set.",
    );
    return;
  }

  const c = order.customer;
  const payment =
    order.paymentMethod === "online"
      ? `Online (${order.onlinePaymentMethod ?? "unknown"})`
      : "Cash on Delivery";
  const placedAt = new Date(order.createdAt).toLocaleString("en-PK", {
    timeZone: "Asia/Karachi",
  });

  const itemLines = order.items
    .map((i) => `- ${i.bookName} x ${i.quantity} = ${formatPKR(i.amount)}`)
    .join("\n");

  const text = `New order received: ${order.id}
Placed at: ${placedAt}

Customer
Name: ${c.name}
Email: ${c.email}
Phone: ${c.phone}${c.emergencyPhone ? `\nEmergency phone: ${c.emergencyPhone}` : ""}
Address: ${c.line1}, ${`${c.city} ${c.postalCode}`.trim()}

Items
${itemLines}

Subtotal: ${formatPKR(order.subtotal)}
Shipping: ${formatPKR(order.shipping)}${order.discount ? `\nDiscount: -${formatPKR(order.discount)}${order.coupon ? ` (${order.coupon})` : ""}` : ""}
Total: ${formatPKR(order.total)}
Payment: ${payment}`;

  const row = (label: string, value: string) =>
    `<tr><td style="padding:4px 12px 4px 0;color:#666">${label}</td><td style="padding:4px 0">${escapeHtml(value)}</td></tr>`;

  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222;max-width:560px">
  <h2 style="margin:0 0 4px">New order: ${escapeHtml(order.id)}</h2>
  <p style="margin:0 0 16px;color:#666">${escapeHtml(placedAt)}</p>
  <h3 style="margin:16px 0 6px">Customer</h3>
  <table>
    ${row("Name", c.name)}
    ${row("Email", c.email)}
    ${row("Phone", c.phone)}
    ${c.emergencyPhone ? row("Emergency phone", c.emergencyPhone) : ""}
    ${row("Address", `${c.line1}, ${`${c.city} ${c.postalCode}`.trim()}`)}
  </table>
  <h3 style="margin:16px 0 6px">Items</h3>
  <table style="border-collapse:collapse;width:100%">
    ${order.items
      .map(
        (i) =>
          `<tr><td style="padding:4px 0;border-bottom:1px solid #eee">${escapeHtml(i.bookName)} &times; ${i.quantity}</td><td style="padding:4px 0;border-bottom:1px solid #eee;text-align:right">${escapeHtml(formatPKR(i.amount))}</td></tr>`,
      )
      .join("")}
  </table>
  <table style="margin-top:12px">
    ${row("Subtotal", formatPKR(order.subtotal))}
    ${row("Shipping", formatPKR(order.shipping))}
    ${order.discount ? row("Discount", `-${formatPKR(order.discount)}${order.coupon ? ` (${order.coupon})` : ""}`) : ""}
    ${row("Total", formatPKR(order.total))}
    ${row("Payment", payment)}
  </table>
</div>`;

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: [to],
      replyTo: c.email,
      subject: `New order ${order.id} - ${c.name} - ${formatPKR(order.total)}`,
      text,
      html,
    });
    if (error) {
      console.error(
        `Admin order notification failed (to: ${JSON.stringify(to)}):`,
        error,
      );
    }
  } catch (error) {
    console.error("Admin order notification failed:", error);
  }
}
