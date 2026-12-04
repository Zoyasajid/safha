// Tells Bing (and the other IndexNow engines: Yandex, Seznam, Naver…) about
// every page in the live sitemap, so new books show up in Bing — and in
// ChatGPT search, which leans on Bing — within hours instead of weeks.
// Google does not use IndexNow; it reads the sitemap.
//
// Run after a deploy that adds or changes books:
//   node --env-file=.env.local scripts/indexnow.mjs
//
// Needs INDEXNOW_KEY (8–128 letters, digits or dashes) in .env.local AND in
// the live site's environment, so https://<site>/indexnow-key.txt serves it.

const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.safhabooks.store").replace(/\/+$/, "");
const key = process.env.INDEXNOW_KEY?.trim();

if (!key || !/^[A-Za-z0-9-]{8,128}$/.test(key)) {
  console.error("Set INDEXNOW_KEY (8–128 letters, digits or dashes) in .env.local first.");
  process.exit(1);
}

const keyLocation = `${site}/indexnow-key.txt`;
const live = await fetch(keyLocation).then((r) => (r.ok ? r.text() : ""));
if (live.trim() !== key) {
  console.error(`${keyLocation} does not serve this key yet. Add INDEXNOW_KEY to the hosting environment and redeploy.`);
  process.exit(1);
}

const xml = await fetch(`${site}/sitemap.xml`).then((r) => r.text());
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((m) => m[1].trim())
  .filter((url) => url.startsWith(site));

if (!urlList.length) {
  console.error("No URLs found in the sitemap.");
  process.exit(1);
}

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(site).host, key, keyLocation, urlList }),
});

// 200 = accepted, 202 = accepted, key check pending.
console.log(`IndexNow: ${res.status} ${res.statusText} for ${urlList.length} URLs`);
if (!res.ok) {
  console.error(await res.text());
  process.exit(1);
}
