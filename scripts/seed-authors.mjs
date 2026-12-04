// Creates author records for every book author that is missing from Firestore
// and adds photos (public/authors/<slug>.jpg) to existing authors without one.
// Existing authors and images are never overwritten, except for the explicit
// FIXES at the end (requested corrections). Safe to run more than once.
//
//   node --env-file=.env.local scripts/seed-authors.mjs --dry   # preview
//   node --env-file=.env.local scripts/seed-authors.mjs         # write
import { existsSync } from "node:fs";
import { cert, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
  console.error("Firebase credentials missing. Run with --env-file=.env.local");
  process.exit(1);
}
const db = getFirestore(
  initializeApp({
    credential: cert({
      projectId: FIREBASE_PROJECT_ID,
      clientEmail: FIREBASE_CLIENT_EMAIL,
      privateKey: FIREBASE_PRIVATE_KEY.replace(/\n/g, "\n"),
    }),
  }),
);

const photo = (slug) =>
  existsSync(`public/authors/${slug}.jpg`) ? `/authors/${slug}.jpg` : undefined;
const NEW = [
  { slug: "farhat-ishtiaq", name: "Farhat Ishtiaq", nameUrdu: "فرحت اشتیاق", location: "Pakistan", bio: "Pakistani novelist and screenwriter, best known for Humsafar, which became one of Pakistan's most-watched drama serials." },
  { slug: "alex-michaelides", name: "Alex Michaelides", location: "Cyprus / United Kingdom", bio: "British-Cypriot author and screenwriter whose debut thriller The Silent Patient became an international bestseller." },
  { slug: "freida-mcfadden", name: "Freida McFadden", location: "United States", bio: "American author and practising physician who writes psychological thrillers, including the bestselling Housemaid series." },
  { slug: "robert-greene", name: "Robert Greene", location: "United States", bio: "American author of books on strategy, power and human nature, including The 48 Laws of Power and Mastery." },
  { slug: "dale-carnegie", name: "Dale Carnegie", location: "United States", bio: "American writer and lecturer (1888–1955) whose books on self-improvement and communication, led by How to Win Friends and Influence People, are still read worldwide." },
  { slug: "stephen-r-covey", name: "Stephen R. Covey", location: "United States", bio: "American educator and author (1932–2012), best known for The 7 Habits of Highly Effective People." },
  { slug: "a-helwa", name: "A. Helwa", location: "United States", bio: "Author of Secrets of Divine Love, a widely read book on Islamic spirituality that draws on the Qur'an, hadith and classical poetry." },
  { slug: "aaidh-ibn-abdullah-al-qarni", name: "Aaidh ibn Abdullah al-Qarni", nameUrdu: "عائض القرنی", location: "Saudi Arabia", bio: "Saudi Islamic scholar and author whose book Don't Be Sad (La Tahzan) has been read by millions around the world." },
  { slug: "khurram-murad", name: "Khurram Murad", nameUrdu: "خرم مراد", location: "Pakistan", bio: "Pakistani Islamic scholar and writer (1932–1996), known for his works on faith and self-development such as In the Early Hours." },
  { slug: "mehrulnisa-shahmeer", name: "Mehrulnisa Shahmeer", location: "Pakistan", bio: "Urdu novelist whose books include Bakht, Babe Dehr and Bahram Baka Batil." },
  { slug: "rabia-khan", name: "Rabia Khan", nameUrdu: "رابعہ خان", location: "Pakistan", bio: "Urdu novelist known for Azaeel, Hisaar-e-Yaar and Carpe Diem." },
  { slug: "sumaira-hameed", name: "Sumaira Hameed", nameUrdu: "سمیرا حمید", location: "Pakistan", bio: "Urdu novelist and author of Yaram." },
  { slug: "amina-khan", name: "Amina Khan", nameUrdu: "آمنہ خان", location: "Pakistan", bio: "Urdu novelist and author of Hijaab." },
  { slug: "noor-rajpoot", name: "Noor Rajpoot", nameUrdu: "نور راجپوت", location: "Pakistan", bio: "Urdu novelist known for Ankaboot and Sulphate." },
  { slug: "deeba-tabassum", name: "Deeba Tabassum", nameUrdu: "دیبا تبسم", location: "Pakistan", bio: "Urdu writer and author of Neelam Ka Markat." },
  { slug: "john-elia", name: "Jaun Elia", nameUrdu: "جون ایلیا", location: "Amroha / Karachi", bio: "Urdu poet (1931–2002) and one of the most quoted poets of his generation. Shayd was his first published collection." },
  { slug: "sadia-rajpoot", name: "Sadia Rajpoot", nameUrdu: "سعدیہ راجپوت", location: "Pakistan", bio: "Urdu novelist and author of Ishq Aatish." },
  { slug: "shrijeet-shandilya", name: "Shrijeet Shandilya", location: "India", bio: "Indian author of the romance novel Can We Be Strangers Again?" },
  { slug: "ana-huang", name: "Ana Huang", location: "United States", bio: "American author of contemporary romance, including the Twisted and Kings of Sin series." },
  { slug: "h-d-carlton", name: "H. D. Carlton", location: "United States", bio: "American author of dark romance, best known for the Cat and Mouse duet: Haunting Adeline and Hunting Adeline." },
  { slug: "rithvik-singh", name: "Rithvik Singh", location: "India", bio: "Indian poet whose short poems on love, loss and healing found a large readership online. His books include Thank You for Leaving and I Don't Love You Anymore." },
];

// Existing authors that only need a photo (never overwrite one already set).
const PHOTO_ONLY = [
  "yasmin-mogahed", "faiz-ahmed-faiz", "allama-iqbal", "robert-kiyosaki",
  "george-orwell", "jane-austen", "mohsin-hamid", "yuval-noah-harari",
  "morgan-housel",
];

const dryRun = process.argv.includes("--dry");
const col = db.collection("authors");

for (const seed of NEW) {
  const existing = await col.where("slug", "==", seed.slug).limit(1).get();
  if (!existing.empty) { console.log("skip (exists)", seed.slug); continue; }
  const image = photo(seed.slug);
  const doc = {
    ...seed, id: seed.slug, ...(image ? { image } : {}),
    coverTone: "#315264", status: "active", createdAt: new Date().toISOString(),
  };
  if (!dryRun) await col.doc(seed.slug).create(doc);
  console.log(dryRun ? "would create" : "created", seed.slug, image ?? "(no photo)");
}

for (const slug of PHOTO_ONLY) {
  const image = photo(slug);
  if (!image) { console.log("no photo file", slug); continue; }
  const snap = await col.where("slug", "==", slug).limit(1).get();
  const doc = snap.docs[0];
  if (!doc) { console.log("missing author", slug); continue; }
  if (doc.data().image) { console.log("keep existing image", slug); continue; }
  if (!dryRun) await doc.ref.update({ image });
  console.log(dryRun ? "would set image" : "set image", slug, image);
}
// Requested corrections, applied even where a value is already set.
const FIXES = {
  // Stock photos that are not the authors: show the initial instead.
  "nemrah-ahmed": { image: null },
  "umera-ahmed": { image: null },
  "colleen-hoover": { name: "Colleen Hoover" },
  // Photos chosen by the shop owner (public/authors/<slug>.jpg).
  "allama-iqbal": { image: "/authors/allama-iqbal.jpg" },
  "faiz-ahmed-faiz": { image: "/authors/faiz-ahmed-faiz.jpg" },
  "robert-kiyosaki": { image: "/authors/robert-kiyosaki.jpg" },
  "george-orwell": { image: "/authors/george-orwell.jpg" },
  "morgan-housel": { image: "/authors/morgan-housel.jpg" },
};

for (const [slug, fix] of Object.entries(FIXES)) {
  const snap = await col.where("slug", "==", slug).limit(1).get();
  const doc = snap.docs[0];
  if (!doc) { console.log("missing author", slug); continue; }
  const update = Object.fromEntries(
    Object.entries(fix).map(([key, value]) => [key, value === null ? FieldValue.delete() : value]),
  );
  if (!dryRun) await doc.ref.update(update);
  console.log(dryRun ? "would fix" : "fixed", slug, JSON.stringify(fix));
}

process.exit(0);
