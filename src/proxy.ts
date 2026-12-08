import { NextResponse } from "next/server";
import { jwtVerify } from "jose";
import type { NextRequest } from "next/server";
import { ADMIN_COOKIE } from "@/lib/admin/constants";

function secretKey() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) return null;
  return new TextEncoder().encode(secret);
}

async function isAuthed(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  const key = secretKey();
  if (!token || !key) return false;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    return payload.sub === "admin";
  } catch {
    return false;
  }
}

/**
 * A request that changes something must come from this site's own pages.
 * Browsers send Origin on such requests; one from another site is refused, so
 * a page elsewhere cannot act with a signed-in admin's cookie.
 */
function crossSite(request: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return false;
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") === "cross-site";
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(
    "x-admin-route",
    pathname.startsWith("/admin") ? "1" : "0",
  );
  const isApi = pathname.startsWith("/api/admin");

  if (isApi && crossSite(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const authed = await isAuthed(request);
  const isLogin = pathname === "/admin/login";
  const isLoginApi = pathname === "/api/admin/auth/login";
  const isLogoutApi = pathname === "/api/admin/auth/logout";

  if (isLoginApi || isLogoutApi)
    return NextResponse.next({ request: { headers: requestHeaders } });

  if (isLogin) {
    if (authed) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  if (!authed) {
    if (isApi) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  // Admin screens hold customer details: never keep them in a shared cache.
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
