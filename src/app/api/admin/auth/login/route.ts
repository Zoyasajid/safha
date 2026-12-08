import { NextResponse } from "next/server";
import {
  adminCookieOptions,
  isAdminLoginConfigured,
  signAdminSession,
  verifyAdminLogin,
} from "@/lib/admin/auth";
import { ADMIN_COOKIE } from "@/lib/admin/constants";
import { tooLarge } from "@/lib/security/input";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

const WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  if (!isAdminLoginConfigured()) {
    return NextResponse.json(
      { error: "Admin sign-in is not set up on this server." },
      { status: 503 },
    );
  }

  // Ten tries per address, and thirty in all, every fifteen minutes.
  const limited = [
    rateLimit(`login:${clientIp(request)}`, 10, WINDOW_MS),
    rateLimit("login:all", 30, WINDOW_MS),
  ].find((result) => !result.ok);
  if (limited) {
    return NextResponse.json(
      { error: "Too many attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfter) } },
    );
  }

  if (tooLarge(request, 2000)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password || email.length > 254 || password.length > 200) {
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 },
    );
  }

  const session = await verifyAdminLogin(email, password);
  if (!session) {
    return NextResponse.json(
      { error: "Invalid credentials." },
      { status: 401 },
    );
  }

  const res = NextResponse.json({ ok: true, email: session.email });
  res.cookies.set(ADMIN_COOKIE, await signAdminSession(session), adminCookieOptions());
  return res;
}
