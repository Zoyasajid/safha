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

  // Email programs ignore stylesheets, so the layout is tables with the
  // styles written on each element. The logo is loaded from the live site.
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.safhabooks.store"
  ).replace(/\/+$/, "");
  const whatsappUrl = `https://wa.me/${SITE.whatsapp.replace(/\D/g, "")}`;
  const firstName = c.name.split(/\s+/)[0] || c.name;
  const font = "font-family:Georgia,'Times New Roman',serif";
  const sans = "font-family:Arial,Helvetica,sans-serif";

  const itemRows = order.items
    .map(
      (i) => `<tr>
        <td style="padding:14px 0;border-bottom:1px solid #efe4d4;${sans};font-size:15px;color:#2c2416">
          ${escapeHtml(i.bookName)}
          <div style="font-size:13px;color:#6b5e4e;padding-top:3px">Quantity: ${i.quantity}</div>
        </td>
        <td align="right" valign="top" style="padding:14px 0;border-bottom:1px solid #efe4d4;${sans};font-size:15px;color:#2c2416;white-space:nowrap">${escapeHtml(formatPKR(i.amount))}</td>
      </tr>`,
    )
    .join("");

  const totalRow = (label: string, value: string) =>
    `<tr>
      <td style="padding:5px 0;${sans};font-size:14px;color:#6b5e4e">${label}</td>
      <td align="right" style="padding:5px 0;${sans};font-size:14px;color:#2c2416;white-space:nowrap">${escapeHtml(value)}</td>
    </tr>`;

  const step = (n: number, title: string, body: string) =>
    `<tr>
      <td width="34" valign="top" style="padding:0 0 14px">
        <div style="width:26px;height:26px;line-height:26px;border-radius:13px;background:#c4a35a;color:#2c2416;text-align:center;${sans};font-size:13px;font-weight:bold">${n}</div>
      </td>
      <td valign="top" style="padding:2px 0 14px;${sans};font-size:14px;line-height:21px;color:#6b5e4e">
        <strong style="color:#2c2416">${title}</strong><br>${body}
      </td>
    </tr>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Your Safha order ${escapeHtml(order.id)}</title>
</head>
<body style="margin:0;padding:0;background:#f7f1e8">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">Order ${escapeHtml(order.id)} received. Total ${escapeHtml(formatPKR(order.total))}, ${escapeHtml(payment)}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f1e8">
<tr><td align="center" style="padding:28px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #efe4d4;border-radius:14px;overflow:hidden">
    <tr><td align="center" style="background:#2c2416;padding:18px 24px">
      <a href="${siteUrl}" style="text-decoration:none">
        <img src="${siteUrl}/email-logo.png" width="240" height="80" alt="Safha — Bookshop, Karachi" style="display:block;border:0;outline:none;${font};font-size:34px;color:#f7f1e8">
      </a>
    </td></tr>

    <tr><td style="padding:34px 32px 8px">
      <p style="margin:0;${sans};font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#c4a35a">Order confirmed</p>
      <h1 style="margin:10px 0 0;${font};font-size:30px;line-height:36px;font-weight:normal;color:#2c2416">Thank you, ${escapeHtml(firstName)}.</h1>
      <p style="margin:14px 0 0;${sans};font-size:15px;line-height:23px;color:#6b5e4e">Assalam o Alaikum. We have received your order and our team is getting your books ready. We will message you on WhatsApp to confirm delivery.</p>
    </td></tr>

    <tr><td style="padding:22px 32px 0">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f1e8;border-radius:10px">
        <tr>
          <td style="padding:16px 18px;${sans};font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#6b5e4e">Order number<br><span style="display:inline-block;padding-top:5px;${font};font-size:20px;letter-spacing:0;text-transform:none;color:#2c2416">${escapeHtml(order.id)}</span></td>
          <td align="right" style="padding:16px 18px;${sans};font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#6b5e4e">Total<br><span style="display:inline-block;padding-top:5px;${font};font-size:20px;letter-spacing:0;text-transform:none;color:#2c2416">${escapeHtml(formatPKR(order.total))}</span></td>
        </tr>
      </table>
    </td></tr>

    <tr><td style="padding:28px 32px 0">
      <h2 style="margin:0 0 4px;${font};font-size:20px;font-weight:normal;color:#2c2416">Your books</h2>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${itemRows}</table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px">
        ${totalRow("Subtotal", formatPKR(order.subtotal))}
        ${totalRow("Delivery", formatPKR(order.shipping))}
        ${discount ? totalRow("Discount", discount) : ""}
        <tr>
          <td style="padding:12px 0 0;border-top:2px solid #2c2416;${sans};font-size:16px;font-weight:bold;color:#2c2416">Total</td>
          <td align="right" style="padding:12px 0 0;border-top:2px solid #2c2416;${sans};font-size:16px;font-weight:bold;color:#2c2416;white-space:nowrap">${escapeHtml(formatPKR(order.total))}</td>
        </tr>
      </table>
    </td></tr>

    <tr><td style="padding:28px 32px 0">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td width="50%" valign="top" style="padding-right:12px;${sans};font-size:14px;line-height:21px;color:#2c2416">
            <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#6b5e4e;padding-bottom:6px">Delivery to</div>
            ${escapeHtml(c.name)}<br>${escapeHtml(c.line1)}<br>${escapeHtml(c.city)}<br>${escapeHtml(c.phone)}
          </td>
          <td width="50%" valign="top" style="padding-left:12px;${sans};font-size:14px;line-height:21px;color:#2c2416">
            <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#6b5e4e;padding-bottom:6px">Payment</div>
            ${escapeHtml(payment)}
          </td>
        </tr>
      </table>
    </td></tr>

    <tr><td style="padding:28px 32px 0">
      <h2 style="margin:0 0 14px;${font};font-size:20px;font-weight:normal;color:#2c2416">What happens next</h2>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${step(1, "We confirm on WhatsApp", "Our team messages you to confirm your order and address.")}
        ${step(2, "We pack and dispatch", escapeHtml(SITE.karachiDelivery) + ". " + escapeHtml(SITE.pakistanDelivery) + ".")}
        ${step(3, "Your books arrive", order.paymentMethod === "online" ? "The courier delivers to your door." : "Pay the courier in cash when your parcel arrives.")}
      </table>
    </td></tr>

    <tr><td align="center" style="padding:14px 32px 34px">
      <a href="${whatsappUrl}" style="display:inline-block;background:#2c2416;color:#f7f1e8;text-decoration:none;${sans};font-size:15px;font-weight:bold;padding:13px 28px;border-radius:999px">Message us on WhatsApp</a>
      <p style="margin:14px 0 0;${sans};font-size:13px;color:#6b5e4e">Or simply reply to this email. We are here ${escapeHtml(SITE.hours)}.</p>
    </td></tr>

    <tr><td align="center" style="background:#f7f1e8;border-top:1px solid #efe4d4;padding:22px 32px;${sans};font-size:12px;line-height:19px;color:#6b5e4e">
      <strong style="color:#2c2416">Safha</strong> &middot; ${escapeHtml(SITE.address)}<br>
      ${escapeHtml(SITE.whatsapp)} &middot; <a href="mailto:${SITE.email}" style="color:#6b5e4e">${SITE.email}</a><br>
      <a href="${siteUrl}" style="color:#8a6d2b">Visit the shop</a> &middot; <a href="${SITE.instagram}" style="color:#8a6d2b">Instagram</a> &middot; <a href="${SITE.facebook}" style="color:#8a6d2b">Facebook</a>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;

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
