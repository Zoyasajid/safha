import { NextResponse } from "next/server";
import { Resend } from "resend";
import { SITE } from "@/lib/constants";
import { cleanEmail, cleanText, tooLarge } from "@/lib/security/input";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !from) {
    return NextResponse.json(
      { error: "Email service is not configured." },
      { status: 503 },
    );
  }

  // Five messages per address every ten minutes.
  const limit = rateLimit(`contact:${clientIp(request)}`, 5, 10 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many messages. Please try again in a few minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }
  if (tooLarge(request, 20_000)) {
    return NextResponse.json(
      { error: "Your message is too long." },
      { status: 413 },
    );
  }

  try {
    const body = (await request.json()) as {
      name?: unknown;
      email?: unknown;
      message?: unknown;
    };
    // The name goes into the subject line, so it is kept to one short line.
    const name = cleanText(body.name, 100);
    const email = cleanEmail(body.email);
    const message = cleanText(body.message, 5000, true);

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Please provide a valid name, email, and message." },
        { status: 400 },
      );
    }

    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: [SITE.email],
      replyTo: email,
      subject: `Contact form message from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
    });

    if (error) {
      return NextResponse.json(
        { error: "Unable to send your message." },
        { status: 502 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to send your message." },
      { status: 500 },
    );
  }
}
