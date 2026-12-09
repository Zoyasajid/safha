import { MessageCircle } from "lucide-react";
import { SITE } from "@/lib/constants";

/** Opens a WhatsApp chat with the shop, the request already started. */
export const BOOK_REQUEST_URL = `https://wa.me/${SITE.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
  "Assalam o Alaikum, I am looking for a book: ",
)}`;

/**
 * "Looking for a specific book?" banner shown under every book list, so a
 * reader who does not find a title can ask the shop for it.
 */
export function BookRequest({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex flex-col gap-4 rounded-2xl border border-line bg-cream-deep/60 p-6 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div className="flex items-start gap-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-cream">
          <MessageCircle className="h-5 w-5" />
        </span>
        <div>
          <p className="font-serif text-xl text-ink">
            Looking for a specific book?
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Can&apos;t find the title you want? Send us its name on WhatsApp
            and we will find it for you.
          </p>
        </div>
      </div>
      <a
        href={BOOK_REQUEST_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-cream transition hover:bg-gold hover:text-ink"
      >
        <MessageCircle className="h-4 w-4" />
        WhatsApp us
      </a>
    </div>
  );
}
