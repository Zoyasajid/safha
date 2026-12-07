"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Heart,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { BookCover } from "@/components/books/book-cover";
import { BookSection } from "@/components/books/book-section";
import { RatingStars } from "@/components/books/rating-stars";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/ui/reveal";
import { useAuthors, useBooks } from "@/components/providers";
import { useStore } from "@/context/store-context";
import { getReviewsForBook } from "@/data/reviews";
import {
  discountPercent,
  formatPKR,
  findAuthor,
  getAuthorName,
  relatedBooks,
} from "@/lib/books";
import { SITE } from "@/lib/constants";
import type { Book } from "@/types";
import Link from "next/link";

export function ProductView({ book }: { book: Book }) {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const authors = useAuthors();
  const books = useBooks();
  const [qty, setQty] = useState(1);
  const router = useRouter();
  const off = discountPercent(book);
  const author = findAuthor(book.authorId, authors);
  const reviews = getReviewsForBook(book.id);
  const related = useMemo(() => relatedBooks(books, book, 4), [books, book]);
  const also = useMemo(
    () => relatedBooks(books, book, 8).slice(4),
    [books, book],
  );
  const saved = isWishlisted(book.id);
  const soldOut = book.stock <= 0;
  function buyNow() {
    addToCart(book.id, qty);
    router.push("/checkout");
  }

  return (
    <div className="pb-24 lg:pb-8">
      <Container className="pt-6">
        <nav aria-label="Breadcrumb" className="text-xs text-ink-muted">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-ink">
                Home
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href="/categories" className="hover:text-ink">
                Books
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li className="truncate text-ink" aria-current="page">
              {book.title}
            </li>
          </ol>
        </nav>
      </Container>
      <Container className="grid gap-10 py-8 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <div className="lg:sticky lg:top-24">
            <BookCover book={book} className="mx-auto max-w-md lg:mx-0" />
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="text-[11px] uppercase tracking-[0.22em] text-ink-muted">
            {book.language} · {book.format}
          </p>
          <h1 className="mt-2 font-serif text-4xl text-ink sm:text-5xl">
            {book.title}
          </h1>
          {book.titleUrdu ? (
            <p className="mt-2 font-urdu text-2xl text-ink-muted" dir="rtl">
              {book.titleUrdu}
            </p>
          ) : null}
          {author ? (
            <Link
              href={`/authors/${author.slug}`}
              className="mt-3 inline-block text-sm text-gold"
            >
              {author.name}
            </Link>
          ) : (
            <p className="mt-3 text-sm">
              {getAuthorName(book.authorId, authors)}
            </p>
          )}
          <div className="mt-4">
            <RatingStars
              rating={book.rating}
              count={book.reviewCount}
              size="md"
            />
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-medium text-ink">
              {formatPKR(book.price)}
            </span>
            {book.originalPrice ? (
              <>
                <span className="text-lg text-ink-muted line-through">
                  {formatPKR(book.originalPrice)}
                </span>
                <span className="rounded-full bg-gold/20 px-2 py-0.5 text-xs font-semibold text-ink">
                  Save {off}%
                </span>
              </>
            ) : null}
          </div>
          <p
            className={`mt-3 text-sm ${book.stock > 5 ? "text-emerald-800" : book.stock > 0 ? "text-amber-800" : "text-red-800"}`}
          >
            {book.stock > 5
              ? "In stock"
              : book.stock > 0
                ? `Only ${book.stock} left`
                : "Currently unavailable"}
          </p>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-ink-muted">
            {book.description}
          </p>

          <div className="mt-8 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              {!soldOut ? (
                <div className="flex items-center rounded-full border border-line bg-white">
                  <button
                    type="button"
                    className="px-4 py-3 disabled:opacity-30"
                    aria-label="Decrease quantity"
                    disabled={qty <= 1}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center text-sm" aria-live="polite">
                    {qty}
                  </span>
                  <button
                    type="button"
                    className="px-4 py-3 disabled:opacity-30"
                    aria-label="Increase quantity"
                    disabled={qty >= book.stock}
                    onClick={() => setQty((q) => Math.min(book.stock, q + 1))}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              ) : null}
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                className="btn-primary flex-1 sm:flex-none sm:min-w-44"
                disabled={soldOut}
                onClick={() => addToCart(book.id, qty)}
              >
                <ShoppingBag className="h-4 w-4" />
                {soldOut ? "Out of stock" : "Add to cart"}
              </motion.button>
              {!soldOut ? (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  className="btn-ghost flex-1 sm:flex-none"
                  onClick={buyNow}
                >
                  Buy now
                </motion.button>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => toggleWishlist(book.id)}
              aria-pressed={saved}
              className="inline-flex items-center gap-2 text-sm text-ink-muted transition hover:text-ink"
            >
              <Heart
                className={`h-4 w-4 ${saved ? "fill-gold text-gold" : ""}`}
              />
              {saved ? "Saved to wishlist" : "Add to wishlist"}
            </button>
          </div>

          <div className="mt-8 grid gap-3 rounded-2xl border border-line bg-white/70 p-5 text-sm">
            <p className="flex items-start gap-3">
              <Truck className="mt-0.5 h-4 w-4 text-gold" />
              Delivery from Rs. 250 in Karachi and Rs. 300 across Pakistan.{" "}
              {SITE.karachiDelivery}.
            </p>
            <p className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 text-gold" />
              Cash on delivery across Pakistan.
            </p>
            {/* <p className="flex items-start gap-3">
              <RotateCcw className="mt-0.5 h-4 w-4 text-gold" />
              Easy returns within 7 days if the copy is unused.
            </p> */}
          </div>
        </Reveal>
      </Container>

      <Container className="pb-8">
        <div className="rounded-2xl border border-line bg-white/70 p-6">
          <h2 className="font-serif text-2xl">Book details</h2>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
            {(
              [
                ["Author", getAuthorName(book.authorId, authors)],
                ["Language", book.language],
                ["Format", book.format],
                ["Edition", book.edition !== book.format ? book.edition : ""],
                ["Publisher", book.publisher],
                ["Pages", book.pages > 0 ? String(book.pages) : ""],
                ["Year", book.year > 0 ? String(book.year) : ""],
                ["ISBN", book.isbn],
              ] as const
            )
              .filter(([, value]) => value && value.trim())
              .map(([label, value]) => (
                <div key={label}>
                  <dt className="text-ink-muted">{label}</dt>
                  <dd className="mt-0.5">{value}</dd>
                </div>
              ))}
          </dl>
        </div>
      </Container>

      <Container className="pb-8">
        <div className="rounded-2xl border border-line bg-white/70 p-6">
          <h2 className="font-serif text-2xl">
            Reviews{" "}
            {reviews.length ? (
              <span className="text-base text-ink-muted">
                ({reviews.length})
              </span>
            ) : null}
          </h2>
          {reviews.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">
              No reviews yet for this book.
            </p>
          ) : null}
          <div className="mt-6 space-y-6">
            {reviews.map((r) => (
              <article
                key={r.id}
                className="border-t border-line pt-5 first:border-0 first:pt-0"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{r.author}</p>
                  <p className="text-xs text-ink-muted">
                    {r.city} · {r.date}
                  </p>
                </div>
                <div className="mt-1">
                  <RatingStars rating={r.rating} />
                </div>
                <h3 className="mt-2 text-sm font-medium">{r.title}</h3>
                <p className="mt-1 text-sm text-ink-muted">{r.body}</p>
              </article>
            ))}
          </div>
        </div>
      </Container>

      <BookSection title="Related books" books={related} />
      <BookSection
        eyebrow="For you"
        title="You may also like"
        books={also.length ? also : related}
      />

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-cream/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{book.title}</p>
            <p className="text-sm text-ink-muted">{formatPKR(book.price)}</p>
          </div>
          <button
            type="button"
            className="btn-primary !px-5"
            disabled={soldOut}
            onClick={() => addToCart(book.id, qty)}
          >
            <ShoppingBag className="h-4 w-4" />
            {soldOut ? "Out of stock" : "Add to cart"}
          </button>
        </div>
      </div>
    </div>
  );
}
