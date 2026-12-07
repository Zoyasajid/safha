import { getAuthors, getBooks } from "@/lib/catalog";
import { buildLlmsTxt } from "@/lib/llms-txt";

/** Rebuilt at most hourly, like the sitemap. */
export const revalidate = 3600;

/** /llms.txt: Safha introduced for AI assistants (see `lib/llms-txt.ts`). */
export async function GET() {
  // Without the authors the file still lists every book.
  const [authors, books] = await Promise.all([
    getAuthors().catch(() => []),
    getBooks(),
  ]);
  return new Response(buildLlmsTxt(books, authors), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
