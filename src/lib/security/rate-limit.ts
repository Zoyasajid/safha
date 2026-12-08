/**
 * A small in-memory limiter: at most `limit` calls per `windowMs` for a key
 * (usually "what:ip"). It slows down password guessing and form spam.
 *
 * Memory is per server instance, so on serverless hosting each instance keeps
 * its own count: a floor, not a guarantee. A shared store (Upstash, Vercel KV)
 * or the host's firewall is the place for a hard limit.
 */
const hits = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  }
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true as const, retryAfter: 0 };
  }
  entry.count += 1;
  if (entry.count > limit) {
    return {
      ok: false as const,
      retryAfter: Math.ceil((entry.resetAt - now) / 1000),
    };
  }
  return { ok: true as const, retryAfter: 0 };
}

/** The caller's address as reported by the hosting proxy. */
export function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  return (
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}
