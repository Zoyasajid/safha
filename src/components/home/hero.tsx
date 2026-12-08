"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Banknote, BookOpen, Search, Truck } from "lucide-react";
import { Container } from "@/components/ui/container";
import { useBooks } from "@/components/providers";
import { getBookById } from "@/lib/books";
import { canOptimize } from "@/lib/image-hosts";

// Outer left → centre → outer right. Flat, front-on covers read best in the fan.
const heroBookIds = [
  "thank-you-for-leaving",
  "atomic-habits",
  "can-we-be-strangers-again",
  "peer-e-kamil",
  "raja-gidh",
];

const fan = [
  "left-0 top-[16%] z-0 w-[30%] -rotate-[14deg]",
  "left-[12%] top-[7%] z-10 w-[34%] -rotate-[7deg]",
  "left-1/2 top-0 z-20 w-[39%] -translate-x-1/2",
  "right-[12%] top-[7%] z-10 w-[34%] rotate-[7deg]",
  "right-0 top-[16%] z-0 w-[30%] rotate-[14deg]",
];

const highlights = [
  { icon: Truck, label: "Same-day delivery", detail: "in Karachi" },
  { icon: Banknote, label: "Cash on delivery", detail: "across Pakistan" },
  { icon: BookOpen, label: "Urdu & English", detail: "authentic editions" },
];

export function Hero() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const books = useBooks();
  const heroBooks = heroBookIds
    .map((id) => getBookById(books, id))
    .filter((book) => book !== undefined);

  return (
    <section className="relative overflow-hidden border-b border-line">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(196,163,90,0.16),_transparent_50%),linear-gradient(180deg,#FBF7F0_0%,#F3EADF_100%)]" />
      <Container className="relative grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:py-24">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.32em] text-gold">
            Bookshop · Karachi
          </p>
          <h1 className="mt-4 font-serif text-5xl leading-[1.05] text-ink sm:text-6xl lg:text-[4.25rem]">
            Books, chosen with care.
          </h1>
          <p
            className="mt-3 max-w-lg font-urdu text-xl text-ink-muted sm:text-2xl"
            dir="rtl"
          >
            صفحہ — کراچی کا جدید کتب خانہ
          </p>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-ink-muted sm:text-lg">
            Safha is a premium online bookshop for readers in Karachi and across
            Pakistan. Authentic Urdu and English editions, same-day city
            delivery, and cash on delivery when you want it.
          </p>

          <ul className="mt-8 grid max-w-lg grid-cols-3 gap-3">
            {highlights.map(({ icon: Icon, label, detail }) => (
              <li
                key={label}
                className="rounded-2xl border border-line/80 bg-white/60 p-3 text-sm"
              >
                <Icon className="h-4 w-4 text-gold" aria-hidden />
                <p className="mt-2 font-medium leading-tight text-ink">
                  {label}
                </p>
                <p className="text-xs text-ink-muted">{detail}</p>
              </li>
            ))}
          </ul>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="relative mx-auto w-full max-w-xl"
        >
          <div className="relative mx-4 aspect-[10/7] sm:mx-0">
            {heroBooks.map((book, index) => (
              <Link
                key={book.id}
                href={`/books/${book.slug}`}
                aria-label={`${book.title} — view book`}
                className={`group absolute transition duration-300 hover:z-30 hover:-translate-y-2 ${fan[index]}`}
              >
                <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-cream-deep shadow-[0_28px_45px_-22px_rgba(44,36,22,0.6)] ring-1 ring-black/5">
                  {book.coverImage ? (
                    <Image
                      src={book.coverImage}
                      alt={`${book.title} cover`}
                      fill
                      // The front cover is what the visitor sees first.
                      loading={index === 2 ? "eager" : "lazy"}
                      fetchPriority={index === 2 ? "high" : "auto"}
                      unoptimized={!canOptimize(book.coverImage)}
                      sizes="(max-width: 1024px) 40vw, 240px"
                      className="object-cover"
                    />
                  ) : null}
                </div>
              </Link>
            ))}
          </div>
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              const q = query.trim();
              router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
            }}
            className="mx-auto mt-8 flex w-full max-w-md items-center gap-2 rounded-full border border-line bg-white p-1.5 pl-5 shadow-[0_12px_30px_-18px_rgba(44,36,22,0.45)]"
          >
            <Search className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
            <label htmlFor="hero-search" className="sr-only">
              Search books
            </label>
            <input
              id="hero-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by title or author…"
              className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-ink-muted/70 focus-visible:outline-none"
            />
            <button type="submit" className="btn-primary !px-5 !py-2.5">
              Search
            </button>
          </form>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
            <Link
              href="/urdu"
              className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-gold"
            >
              Urdu books <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/english"
              className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-gold"
            >
              English books <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/deals"
              className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-gold"
            >
              Deals <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </motion.div>
      </Container>
    </section>
  );
}
