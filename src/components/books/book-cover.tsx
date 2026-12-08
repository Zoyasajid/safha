import Image from "next/image";
import { canOptimize } from "@/lib/image-hosts";
import type { Book } from "@/types";

export function BookCover({
  book,
  className = "",
}: {
  book: Book;
  className?: string;
}) {
  // With no saved cover, Open Library is tried by ISBN; with neither, the
  // book's colour is shown and nothing is downloaded.
  const coverImage = book.coverImage
    ? book.coverImage
    : /^[\dXx-]{10,17}$/.test(book.isbn ?? "")
      ? `https://covers.openlibrary.org/b/isbn/${book.isbn}-L.jpg`
      : "";

  return (
    <div
      className={`book-stage relative aspect-[3/4] overflow-hidden rounded-xl ${className}`}
      style={coverImage ? undefined : { background: book.coverTone }}
    >
      {coverImage ? (
        <Image
          src={coverImage}
          alt={`${book.title} cover`}
          fill
          // Resized to the size shown, unless it comes from a site not listed.
          unoptimized={!canOptimize(coverImage)}
          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 260px"
          // contain keeps the whole cover visible and centred, whatever its shape.
          className="book-stage-image object-contain object-center p-[7%]"
          onError={(event) => {
            const target = event.currentTarget as HTMLImageElement;
            target.style.display = "none";
            const frame = target.parentElement;
            if (frame) frame.style.background = book.coverTone;
          }}
        />
      ) : null}
      {/* <div className="relative flex h-full flex-col justify-between p-4 text-[#F7F1E8] sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[9px] font-medium uppercase tracking-[0.22em] text-white/70">
            {book.language}
          </span>
          <span className="font-serif text-lg leading-none text-gold">
            {book.year}
          </span>
        </div>
        <div>
          <div className="mb-3 h-px w-10 bg-gold/80" />
          <h3 className="font-serif text-[1.15rem] leading-tight sm:text-xl">
            {book.title}
          </h3>
          {book.titleUrdu ? (
            <p className="mt-1 font-urdu text-sm text-white/80" dir="rtl">
              {book.titleUrdu}
            </p>
          ) : null}
          <p className="mt-3 text-[11px] uppercase tracking-[0.16em] text-white/65">
            {author}
          </p>
        </div>
        <p className="text-[10px] tracking-[0.3em] text-gold/90">SAFHA</p>
      </div> */}
    </div>
  );
}
