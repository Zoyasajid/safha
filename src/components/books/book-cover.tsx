import Image from "next/image";
import type { Book } from "@/types";

export function BookCover({
  book,
  className = "",
}: {
  book: Book;
  className?: string;
}) {
  const coverImage = book.coverImage
    ? book.coverImage
    : `https://covers.openlibrary.org/b/isbn/${book.isbn}-L.jpg`;

  return (
    <div
      className={`book-stage relative aspect-[3/4] overflow-hidden rounded-xl ${className}`}
    >
      <Image
        src={coverImage}
        alt={`${book.title} cover`}
        fill
        // Covers saved under /public are resized by Next.js; external ones load as-is.
        unoptimized={!coverImage.startsWith("/")}
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        // contain keeps the whole cover visible and centred, whatever its shape.
        className="book-stage-image object-contain object-center p-[7%]"
        onError={(event) => {
          const target = event.currentTarget as HTMLImageElement;
          target.style.display = "none";
          const frame = target.parentElement;
          if (frame) frame.style.background = book.coverTone;
        }}
      />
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
