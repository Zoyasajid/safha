import { Resend } from "resend";
import { formatPKR } from "@/lib/books";
import { SITE } from "@/lib/constants";

type ConfirmedOrder = {
  id: string;
  items: { bookName: string; quantity: number; amount: number }[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  coupon?: string;
  paymentMethod: string;
  customer: {
    name: string;
    email: string;
    phone: string;
    line1: string;
    city: string;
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
 * Emails the customer that their order was placed, with what they ordered and
 * where it is going. It is sent by the server from the order it has just
 * saved, so the address, order number and total cannot be chosen by whoever
 * calls the API.
 * Never throws: a failed email must not fail the order.
 *
 * Resend only delivers to other people's addresses from a verified domain.
 * While RESEND_FROM_EMAIL is an @resend.dev address, these emails reach the
 * Resend account's own inbox and nobody else.
 */
export async function sendCustomerOrderConfirmation(order: ConfirmedOrder) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) {
    console.warn(
      "Order confirmation email skipped: RESEND_API_KEY or RESEND_FROM_EMAIL is not set.",
    );
    return;
  }

  const c = order.customer;
  const payment =
    order.paymentMethod === "online" ? "Online payment" : "Cash on Delivery";
  const discount = order.discount
    ? `-${formatPKR(order.discount)}${order.coupon ? ` (${order.coupon})` : ""}`
    : "";

  const text = `Assalam o Alaikum ${c.name},

Thank you for your order. We have received it and will contact you on WhatsApp with the next steps.

Order number: ${order.id}

Items
${order.items.map((i) => `- ${i.bookName} x ${i.quantity} = ${formatPKR(i.amount)}`).join("\n")}

Subtotal: ${formatPKR(order.subtotal)}
Delivery: ${formatPKR(order.shipping)}${discount ? `\nDiscount: ${discount}` : ""}
Total: ${formatPKR(order.total)}
Payment method: ${payment}

Delivery to
${c.name}
${c.line1}, ${c.city}
${c.phone}

Questions? WhatsApp us on ${SITE.whatsapp} or reply to this email.

Safha`;

  const row = (label: string, value: string, bold = false) =>
    `<tr><td style="padding:4px 12px 4px 0;color:#666">${label}</td><td style="padding:4px 0;text-align:right${bold ? ";font-weight:bold" : ""}">${escapeHtml(value)}</td></tr>`;

  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222;max-width:560px">
  <h2 style="margin:0 0 8px">Thank you for your order</h2>
  <p style="margin:0 0 4px">Assalam o Alaikum ${escapeHtml(c.name)},</p>
  <p style="margin:0 0 16px">We have received your order and will contact you on WhatsApp with the next steps.</p>
  <p style="margin:0 0 16px">Order number: <strong>${escapeHtml(order.id)}</strong></p>
  <table style="border-collapse:collapse;width:100%">
    ${order.items
      .map(
        (i) =>
          `<tr><td style="padding:6px 0;border-bottom:1px solid #eee">${escapeHtml(i.bookName)} &times; ${i.quantity}</td><td style="padding:6px 0;border-bottom:1px solid #eee;text-align:right">${escapeHtml(formatPKR(i.amount))}</td></tr>`,
      )
      .join("")}
  </table>
  <table style="margin-top:12px;width:100%">
    ${row("Subtotal", formatPKR(order.subtotal))}
    ${row("Delivery", formatPKR(order.shipping))}
    ${discount ? row("Discount", discount) : ""}
    ${row("Total", formatPKR(order.total), true)}
    ${row("Payment", payment)}
  </table>
  <h3 style="margin:20px 0 6px">Delivery to</h3>
  <p style="margin:0">${escapeHtml(c.name)}<br>${escapeHtml(`${c.line1}, ${c.city}`)}<br>${escapeHtml(c.phone)}</p>
  <p style="margin:20px 0 0;color:#666">Questions? WhatsApp us on ${escapeHtml(SITE.whatsapp)} or reply to this email.</p>
</div>`;

  try {
    const { error } = await new Resend(apiKey).emails.send({
      from,
      to: [c.email],
      replyTo: SITE.email,
      subject: `Your Safha order ${order.id} is confirmed`,
      text,
      html,
    });
    if (error) {
      console.error(`Order confirmation email failed for ${order.id}:`, error);
    }
  } catch (error) {
    console.error(`Order confirmation email failed for ${order.id}:`, error);
  }
}
