import { books } from "@/data/books";
import { categories } from "@/data/categories";
import type { AdminAuthor } from "@/lib/admin/types";
import { DELIVERY_RATES, findAuthor, getAuthorName } from "@/lib/books";
import { SITE } from "@/lib/constants";
import { absoluteUrl } from "@/lib/seo";

/**
 * The text of /llms.txt (llmstxt.org): a short, plain introduction for AI
 * assistants saying what Safha is, what it sells and where the pages are, so a
 * model can answer "where can I buy Peer-e-Kamil in Karachi" without crawling
 * the whole site. Only facts the site itself shows; every link is public.
 */

/** One line, and nothing that would close the Markdown link it sits beside. */
const oneLine = (text: string, max = 160) => {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
};
const linkText = (text: string) => oneLine(text, 120).replace(/[[\]]/g, "");
const rupees = (value: number) => `Rs. ${value.toLocaleString("en-PK")}`;

export function buildLlmsTxt(authors: AdminAuthor[]) {
  const inStock = books.filter((b) => b.stock > 0);
  const bookLine = (b: (typeof books)[number]) => {
    const author = getAuthorName(b.authorId, authors);
    const price = b.originalPrice
      ? `${rupees(b.price)} (was ${rupees(b.originalPrice)})`
      : rupees(b.price);
    const urdu = b.titleUrdu ? ` (${b.titleUrdu})` : "";
    return `- [${linkText(b.title)}](${absoluteUrl(`/books/${b.slug}`)})${urdu}: by ${author}, ${b.language} ${b.format.toLowerCase()}, ${price}`;
  };

  const withBooks = authors.filter(
    (a) =>
      a.status === "active" &&
      books.some((b) => findAuthor(b.authorId, [a]) !== undefined),
  );

  const lines = [
    `# ${SITE.name} (${SITE.nameUrdu})`,
    "",
    `> ${SITE.name} is a bookshop in Karachi, Pakistan, selling Urdu and English books online: Urdu novels (Umera Ahmed, Nemrah Ahmed and others), poetry, Islamic books, English fiction and self-help. Orders are delivered the same day in Karachi and in 2–5 days across Pakistan, with cash on delivery.`,
    "",
    "Prices are in Pakistani rupees (PKR). Each book's page shows its current price and stock, which are the authoritative figures.",
    "",
    "## Shop by section",
    "",
    `- [Urdu books](${absoluteUrl("/urdu")})`,
    `- [English books](${absoluteUrl("/english")})`,
    `- [Novels](${absoluteUrl("/novels")})`,
    `- [Self-help books](${absoluteUrl("/self-help")})`,
    `- [Deals and discounts](${absoluteUrl("/deals")})`,
    `- [All authors](${absoluteUrl("/authors")})`,
    ...categories
      .filter((c) => c.href.startsWith("/categories/"))
      .map((c) => `- [${linkText(c.name)}](${absoluteUrl(c.href)})`),
    "",
    "## Urdu books",
    "",
    ...inStock.filter((b) => b.language === "Urdu").map(bookLine),
    "",
    "## English books",
    "",
    ...inStock.filter((b) => b.language !== "Urdu").map(bookLine),
  ];

  if (withBooks.length) {
    lines.push(
      "",
      "## Authors",
      "",
      ...withBooks.map(
        (a) =>
          `- [${linkText(a.name)}](${absoluteUrl(`/authors/${a.slug}`)})${a.bio ? `: ${oneLine(a.bio)}` : ""}`,
      ),
    );
  }

  lines.push(
    "",
    "## Delivery, payment and returns",
    "",
    `- Delivery in Karachi: from ${rupees(DELIVERY_RATES.karachiBase)}, usually the same day. Other cities in Pakistan: from ${rupees(DELIVERY_RATES.otherCitiesBase)}, 2–5 days. Details: ${absoluteUrl("/shipping")}`,
    "- Payment: cash on delivery across Pakistan, or online payment.",
    `- Returns: unused books within 7 days. Details: ${absoluteUrl("/returns")}`,
    "",
    "## Contact",
    "",
    `- Phone and WhatsApp: ${SITE.phone}`,
    `- Email: ${SITE.email}`,
    `- Address: ${SITE.address}`,
    `- Hours: ${SITE.hours}`,
    `- Contact page: ${absoluteUrl("/contact")}`,
    "",
    "## Optional",
    "",
    `- [Sitemap](${absoluteUrl("/sitemap.xml")})`,
    "",
  );

  return lines.join("\n");
}
