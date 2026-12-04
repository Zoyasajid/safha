import { readFirestoreAuthors } from "@/lib/admin/firestore-authors";
import { buildLlmsTxt } from "@/lib/llms-txt";

/** Rebuilt at most hourly, like the sitemap. */
export const revalidate = 3600;

/** /llms.txt: Safha introduced for AI assistants (see `lib/llms-txt.ts`). */
export async function GET() {
  // Authors live in Firestore; without it the file still lists every book.
  const authors = await readFirestoreAuthors().catch(() => []);
  return new Response(buildLlmsTxt(authors), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
