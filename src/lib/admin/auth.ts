import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { ADMIN_COOKIE } from "@/lib/admin/constants";

export type AdminSession = {
  sub: string;
  email: string;
};

const SESSION_HOURS = 8;

/** The signing key. There is no fallback: without it nobody can sign in. */
function secretKey() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "ADMIN_SESSION_SECRET is missing or too short (32+ characters).",
    );
  }
  return new TextEncoder().encode(secret);
}

const BCRYPT = /^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/;

/**
 * The admin's bcrypt hash from ADMIN_PASSWORD_HASH. It is stored base64
 * encoded (see scripts/hash-password.mjs) because the `$` signs of a raw
 * bcrypt hash are rewritten when Next.js loads .env files.
 */
function passwordHash() {
  const stored = process.env.ADMIN_PASSWORD_HASH?.trim() ?? "";
  if (BCRYPT.test(stored)) return stored;
  try {
    const decoded = Buffer.from(stored, "base64").toString("utf8");
    return BCRYPT.test(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

export function isAdminLoginConfigured() {
  const secret = process.env.ADMIN_SESSION_SECRET ?? "";
  return Boolean(
    process.env.ADMIN_EMAIL?.trim() && passwordHash() && secret.length >= 32,
  );
}

// Compared against when the email is wrong, so both cases take the same time.
const DUMMY_HASH =
  "$2b$12$yZMkzxNYZcFtuTLvn28TM.7drcm6jyWLuW.XL8/5CYU04.1U7RMJC";

/** Checks an email and password against the configured admin account. */
export async function verifyAdminLogin(email: string, password: string) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const hash = passwordHash();
  if (!adminEmail || !hash) return null;
  const emailOk = email.trim().toLowerCase() === adminEmail;
  const passwordOk = await bcrypt.compare(password, emailOk ? hash : DUMMY_HASH);
  return emailOk && passwordOk ? { sub: "admin", email: adminEmail } : null;
}

export async function signAdminSession(session: AdminSession) {
  return new SignJWT(session)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secretKey());
}

export async function verifyAdminToken(
  token: string,
): Promise<AdminSession | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
    });
    if (typeof payload.email !== "string" || payload.sub !== "admin")
      return null;
    return { sub: payload.sub, email: payload.email };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

/** Every admin API route calls this; there is no bypass in development. */
export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false as const, session: null };
  }
  return { ok: true as const, session };
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * SESSION_HOURS,
  };
}
