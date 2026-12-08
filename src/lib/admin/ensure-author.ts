import { slugify } from "@/lib/admin/api";
import { db, refresh } from "@/lib/admin/cache";
import { createFirestoreAuthor } from "@/lib/admin/firestore-authors";
import type { AdminAuthor } from "@/lib/admin/types";

function nameFromSlug(slug: string) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/**
 * Makes sure the author a book points at has a record, so the author shows in
 * the admin's Authors tab and has a page in the shop.
 *
 * `newName` is a name typed in the book form: an author already saved under
 * that name is reused, otherwise one is created. With no typed name, an
 * `authorId` that matches no author (a bulk import, say) gets a record named
 * after the id. Returns the author id the book should carry.
 *
 * A new record holds only the name; the bio and photo are added later from
 * the Authors tab.
 */
export async function ensureAuthor(
  authorId: string | undefined,
  newName?: string,
): Promise<{ authorId: string; created?: AdminAuthor }> {
  const authors = await db.authors();
  const typed = newName?.trim();
  if (!typed) {
    const id = authorId?.trim() ?? "";
    if (!id || authors.some((a) => a.id === id || a.slug === id)) {
      return { authorId: id };
    }
    return create(id, nameFromSlug(id) || id);
  }
  const slug = slugify(typed) || `author-${Date.now()}`;
  const known = authors.find(
    (a) => a.slug === slug || a.name.toLowerCase() === typed.toLowerCase(),
  );
  if (known) return { authorId: known.id };
  return create(slug, typed);
}

async function create(slug: string, name: string) {
  try {
    const created = await createFirestoreAuthor({
      slug,
      name,
      bio: "",
      location: "Pakistan",
      coverTone: "#315264",
      status: "active",
      createdAt: new Date().toISOString(),
    });
    refresh("authors");
    return { authorId: created.id, created };
  } catch (error) {
    // Saved a moment ago by another request: the record is there, use it.
    if ((error as { code?: number }).code === 6) {
      refresh("authors");
      return { authorId: slug };
    }
    throw error;
  }
}
