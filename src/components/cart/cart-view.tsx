"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import { BookCover } from "@/components/books/book-cover";
import { useAuthors } from "@/components/providers";
import { Container } from "@/components/ui/container";
import { useStore } from "@/context/store-context";
import {
  FREE_SHIPPING_THRESHOLD,
  formatPKR,
  getAuthorName,
  getBookById,
  shippingForCity,
} from "@/lib/books";

export function CartView() {
  const { cart, cartCount, updateQty, removeFromCart, cartSubtotal } =
    useStore();
  const authors = useAuthors();
  const router = useRouter();
  const shipping = shippingForCity("Karachi", cartSubtotal);
  const total = cartSubtotal + shipping;

  if (!cart.length) {
    return (
      <Container className="py-24 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white text-gold shadow-sm">
          <ShoppingBag className="h-7 w-7" />
        </span>
        <h1 className="mt-6 font-serif text-4xl">Your cart is empty</h1>
        <p className="mt-3 text-ink-muted">
          Browse our Urdu and English shelves and add a few favourites.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/categories" className="btn-primary">
            Browse books
          </Link>
          <Link href="/deals" className="btn-ghost">
            See today&apos;s deals
          </Link>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-10 sm:py-12">
      <Link
        href="/categories"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Continue shopping
      </Link>
      <div className="mt-4 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div>
          <h1 className="font-serif text-4xl">
            Your cart{" "}
            <span className="text-2xl text-ink-muted">
              ({cartCount} {cartCount === 1 ? "item" : "items"})
            </span>
          </h1>
          <FreeShippingProgress subtotal={cartSubtotal} />
          <ul className="mt-6 space-y-4">
            {cart.map((item) => {
              const book = getBookById(item.bookId);
              if (!book) return null;
              const atMax = item.quantity >= book.stock;
              return (
                <li
                  key={item.bookId}
                  className="flex gap-4 rounded-2xl border border-line bg-white/70 p-4"
                >
                  <Link
                    href={`/books/${book.slug}`}
                    className="w-20 shrink-0 sm:w-24"
                  >
                    <BookCover book={book} />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/books/${book.slug}`}
                          className="font-serif text-xl leading-snug hover:text-gold"
                        >
                          {book.title}
                        </Link>
                        <p className="text-sm text-ink-muted">
                          {getAuthorName(book.authorId, authors)}
                        </p>
                      </div>
                      <p className="shrink-0 font-medium">
                        {formatPKR(book.price * item.quantity)}
                      </p>
                    </div>
                    {item.quantity > 1 ? (
                      <p className="mt-1 text-xs text-ink-muted">
                        {formatPKR(book.price)} each
                      </p>
                    ) : null}
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center rounded-full border border-line bg-white">
                        <button
                          type="button"
                          className="px-3 py-2 text-ink-muted transition hover:text-ink"
                          aria-label={
                            item.quantity === 1
                              ? `Remove ${book.title}`
                              : `Decrease quantity of ${book.title}`
                          }
                          onClick={() =>
                            updateQty(item.bookId, item.quantity - 1)
                          }
                        >
                          {item.quantity === 1 ? (
                            <Trash2 className="h-4 w-4" />
                          ) : (
                            <Minus className="h-4 w-4" />
                          )}
                        </button>
                        <span
                          className="w-7 text-center text-sm font-medium"
                          aria-live="polite"
                        >
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          className="px-3 py-2 text-ink-muted transition hover:text-ink disabled:opacity-30"
                          aria-label={`Increase quantity of ${book.title}`}
                          disabled={atMax}
                          title={
                            atMax ? `Only ${book.stock} in stock` : undefined
                          }
                          onClick={() =>
                            updateQty(item.bookId, item.quantity + 1)
                          }
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.bookId)}
                        className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span className="hidden sm:inline">Remove</span>
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <aside className="h-fit rounded-2xl border border-line bg-white p-6 lg:sticky lg:top-24">
          <h2 className="font-serif text-2xl">Order summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Subtotal</dt>
              <dd>{formatPKR(cartSubtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Delivery</dt>
              <dd>
                {shipping === 0 ? (
                  <span className="font-medium text-emerald-800">Free</span>
                ) : (
                  formatPKR(shipping)
                )}
              </dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-base font-medium">
              <dt>Total</dt>
              <dd>{formatPKR(total)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-ink-muted">
            Have a coupon? You can apply it at checkout.
          </p>
          <button
            type="button"
            className="btn-primary mt-6 w-full !py-3.5"
            onClick={() => router.push("/checkout")}
          >
            <Lock className="h-4 w-4" />
            Proceed to checkout
          </button>
          <ul className="mt-5 space-y-2 text-xs text-ink-muted">
            <li className="flex items-center gap-2">
              <Truck className="h-3.5 w-3.5 text-gold" />
              Same-day delivery in Karachi, 2–5 days nationwide
            </li>
            <li className="flex items-center gap-2">
              <ShoppingBag className="h-3.5 w-3.5 text-gold" />
              Cash on delivery available across Pakistan
            </li>
          </ul>
        </aside>
      </div>
    </Container>
  );
}

export function FreeShippingProgress({ subtotal }: { subtotal: number }) {
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const percent = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  return (
    <div className="mt-5 rounded-2xl border border-line bg-white/70 p-4">
      <p className="flex items-center gap-2 text-sm">
        <Truck className="h-4 w-4 shrink-0 text-gold" />
        {remaining > 0 ? (
          <span>
            Add <strong>{formatPKR(remaining)}</strong> more for{" "}
            <strong>free delivery</strong>.
          </span>
        ) : (
          <span className="font-medium text-emerald-800">
            You&apos;ve unlocked free delivery!
          </span>
        )}
      </p>
      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-cream-deep"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        aria-label="Progress towards free delivery"
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            remaining > 0 ? "bg-gold" : "bg-emerald-700"
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
