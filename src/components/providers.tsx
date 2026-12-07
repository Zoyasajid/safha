"use client";

import { createContext, useContext } from "react";
import type { AdminAuthor } from "@/lib/admin/types";
import type { Book } from "@/types";
import { StoreProvider } from "@/context/store-context";

const AuthorsContext = createContext<AdminAuthor[]>([]);

const BooksContext = createContext<Book[]>([]);

export function useAuthors() {
  return useContext(AuthorsContext);
}

/** The shop's books, loaded from the database by the root layout. */
export function useBooks() {
  return useContext(BooksContext);
}

export function Providers({
  books,
  authors,
  children,
}: {
  books: Book[];
  authors: AdminAuthor[];
  children: React.ReactNode;
}) {
  return (
    <BooksContext.Provider value={books}>
      <AuthorsContext.Provider value={authors}>
        <StoreProvider books={books}>{children}</StoreProvider>
      </AuthorsContext.Provider>
    </BooksContext.Provider>
  );
}
