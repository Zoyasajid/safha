/**
 * IndexNow's key file. `scripts/indexnow.mjs` names this address as
 * `keyLocation` when it tells Bing (and other IndexNow engines) which pages
 * changed; Bing fetches it and checks it holds the same key, which proves the
 * notice came from this site. Not a secret: the protocol requires it public.
 * A 404 where `INDEXNOW_KEY` is not set.
 */
export const dynamic = "force-dynamic";

export function GET() {
  const key = process.env.INDEXNOW_KEY?.trim();
  if (!key) return new Response("Not found", { status: 404 });
  return new Response(key, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
