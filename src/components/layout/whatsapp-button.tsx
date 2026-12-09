"use client";

import { usePathname } from "next/navigation";
import { SITE } from "@/lib/constants";

const href = `https://wa.me/${SITE.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
  "Assalam o Alaikum, I have a question about a book.",
)}`;

/**
 * Round WhatsApp button fixed to the bottom-right of every shop page. On a
 * book's page on phones it sits higher, above the "Add to cart" bar.
 */
export function WhatsAppButton() {
  const pathname = usePathname();
  const aboveCartBar = pathname.startsWith("/books/");
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Safha on WhatsApp"
      title="Chat with us on WhatsApp"
      className={`fixed right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_10px_25px_-8px_rgba(0,0,0,0.45)] transition hover:scale-105 hover:bg-[#1ebe5b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366] sm:right-6 ${
        aboveCartBar ? "bottom-24 lg:bottom-6" : "bottom-5 sm:bottom-6"
      }`}
    >
      <svg viewBox="0 0 32 32" className="h-7 w-7" fill="currentColor" aria-hidden>
        <path d="M16.04 3C9.08 3 3.43 8.64 3.43 15.6c0 2.22.58 4.39 1.69 6.3L3.33 28.5l6.78-1.77a12.55 12.55 0 0 0 5.92 1.5h.01c6.96 0 12.61-5.64 12.61-12.6 0-3.37-1.31-6.53-3.69-8.91A12.52 12.52 0 0 0 16.04 3Zm0 23.07h-.01c-1.88 0-3.73-.51-5.34-1.46l-.38-.23-4.02 1.05 1.07-3.92-.25-.4a10.43 10.43 0 0 1-1.6-5.5c0-5.77 4.7-10.47 10.48-10.47 2.8 0 5.43 1.09 7.41 3.07a10.4 10.4 0 0 1 3.06 7.41c0 5.78-4.7 10.47-10.42 10.47Zm5.74-7.84c-.31-.16-1.86-.92-2.15-1.02-.29-.11-.5-.16-.71.16-.21.31-.81 1.02-.99 1.23-.18.21-.37.24-.68.08-.31-.16-1.33-.49-2.53-1.56-.93-.83-1.56-1.86-1.75-2.17-.18-.31-.02-.48.14-.64.14-.14.31-.37.47-.55.16-.18.21-.31.31-.52.1-.21.05-.39-.03-.55-.08-.16-.71-1.71-.97-2.34-.26-.61-.52-.53-.71-.54h-.6c-.21 0-.55.08-.84.39-.29.31-1.1 1.07-1.1 2.62s1.13 3.04 1.28 3.25c.16.21 2.22 3.39 5.38 4.75.75.32 1.34.52 1.8.66.76.24 1.44.21 1.98.13.6-.09 1.86-.76 2.12-1.5.26-.73.26-1.36.18-1.5-.08-.13-.29-.21-.6-.37Z" />
      </svg>
    </a>
  );
}
