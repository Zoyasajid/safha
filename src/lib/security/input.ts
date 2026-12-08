/** Trims, drops control characters and caps the length of a typed value. */
export function cleanText(value: unknown, max: number, multiline = false) {
  if (typeof value !== "string") return "";
  const pattern = multiline
    ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g
    : /[\u0000-\u001F\u007F]/g;
  return value.replace(pattern, " ").trim().slice(0, max);
}

const EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;

/** A plain single address, or "" when it is not one. */
export function cleanEmail(value: unknown) {
  const email = cleanText(value, 254).toLowerCase();
  return EMAIL.test(email) ? email : "";
}

/**
 * A link saved from the admin (cover, author photo): an https/http address or
 * a path on this site. Anything else, such as `javascript:` or `data:`, is
 * dropped.
 */
export function safeUrl(value: unknown) {
  if (typeof value !== "string") return "";
  const url = value.trim();
  if (url.length > 2000) return "";
  if (/^\/(?!\/)/.test(url)) return url;
  return /^https?:\/\/[^\s<>"']+$/i.test(url) ? url : "";
}

/** Whether a request body is small enough to read. */
export function tooLarge(request: Request, maxBytes: number) {
  const length = Number(request.headers.get("content-length") ?? 0);
  return Number.isFinite(length) && length > maxBytes;
}
