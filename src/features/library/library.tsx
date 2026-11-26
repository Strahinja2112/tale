"use client";

import { BookLoader } from "@/components/book-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppShell } from "@/features/library/app-shell-context";
import BookTile from "@/features/library/components/book-tile";
import { useLibrary } from "@/lib/hooks/use-library";
import type { StoredBook } from "@/lib/storage/books";
import { cn } from "@/lib/utils";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";

const headlines = [
  "Your own little bookshelf.",
  "A quiet corner for your books.",
  "Your books, right where you left them.",
  "The stories you keep close.",
  "A shelf for stories you love.",
  "The stories that stay with you.",
  "Your next chapter starts here.",
  "A little world of your own.",
  "Books worth coming back to.",
  "Pick up where you left off.",
  "A home for every story.",
  "Keep your favorite worlds close.",
  "One more chapter, whenever you like.",
];

function Reveal({ children, delay }: { children: ReactNode; delay: number }) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={{
        opacity: 0,
        transform: reducedMotion ? "translateY(0px)" : "translateY(12px)",
      }}
      animate={{
        opacity: 1,
        transform: "translateY(0px)",
      }}
      transition={{
        duration: reducedMotion ? 0.15 : 0.6,
        delay: reducedMotion ? 0 : delay,
        ease: [0.23, 1, 0.32, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

export default function Home() {
  const router = useRouter();
  const { fileInput, openBookPicker } = useAppShell();
  const reducedMotion = useReducedMotion();
  const {
    books,
    progress,
    loading,
    busy,
    importBook,
    removeBook,
    deleteProgress,
    changeCover,
  } = useLibrary();
  const [headline, setHeadline] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [openingBook, startOpeningBook] = useTransition();

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setHeadline(headlines[Math.floor(Math.random() * headlines.length)]);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(timeout);
  }, [query]);

  async function handleImport(file?: File) {
    try {
      await importBook(file);
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function deleteBook(book: StoredBook) {
    if (
      !window.confirm(
        `Remove “${book.title}” and its reading progress from this device?`,
      )
    )
      return;
    await removeBook(book.id);
  }

  async function clearReadingProgress(book: StoredBook) {
    if (!window.confirm(`Delete reading progress for “${book.title}”?`)) return;
    await deleteProgress(book.id);
  }

  function openBook(id: string) {
    startOpeningBook(() => router.push(`/read/${id}`));
  }

  const matches = books.filter((book) =>
    `${book.title} ${book.author ?? ""}`
      .toLowerCase()
      .includes(debouncedQuery.trim().toLowerCase()),
  );
  const continuing = matches
    .filter((book) => progress.has(book.id))
    .sort(
      (a, b) =>
        // shortcut: legacy progress has no read time; use import date until reopened.
        (progress.get(b.id)?.lastReadAt ?? b.addedAt) -
        (progress.get(a.id)?.lastReadAt ?? a.addedAt),
    );
  const remaining = matches.filter((book) => !progress.has(book.id));

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 sm:px-8 sm:pb-10">
      {openingBook && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background text-muted-foreground">
          <BookLoader />
        </div>
      )}
      <header>
        <motion.h1
          className={cn(
            "mt-8 max-w-[13ch] font-serif text-[clamp(2.75rem,10vw,5rem)] leading-[1.05] tracking-[-0.035em]",
            !headline && "invisible",
          )}
          initial={false}
          animate={{
            opacity: headline ? 1 : 0,
            filter: headline || reducedMotion ? "blur(0px)" : "blur(6px)",
            transform:
              headline || reducedMotion
                ? "translateY(0px)"
                : "translateY(12px)",
          }}
          transition={{
            duration: reducedMotion ? 0.15 : 0.6,
            ease: [0.23, 1, 0.32, 1],
          }}
        >
          {headline ?? headlines[0]}
        </motion.h1>
        <Reveal delay={0.16}>
          <p className="mt-4 text-base text-muted-foreground">
            Open a book. Make yourself at home.
          </p>
        </Reveal>
        <input
          ref={fileInput}
          type="file"
          accept=".epub,application/epub+zip"
          className="sr-only"
          disabled={busy}
          onChange={(event) => void handleImport(event.target.files?.[0])}
        />
      </header>
      {!loading && books.length > 0 && (
        <div className="sticky top-0 z-30 -mx-5 mt-5 bg-background/80 backdrop-blur-xs px-5 py-3 sm:-mx-8 sm:px-8">
          <Reveal delay={0.22}>
            <div className="relative">
              <HugeiconsIcon
                icon={Search01Icon}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                aria-label="Search books"
                placeholder="Search books by title or author"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-12 pl-12"
              />
            </div>
          </Reveal>
        </div>
      )}
      {loading ? null : books.length ? (
        <>
          {continuing.length > 0 && (
            <Reveal delay={0.28}>
              <section
                className="relative left-1/2 mt-8 w-screen -translate-x-1/2 bg-card"
                aria-labelledby="continue-heading"
              >
                <div className="mx-auto max-w-6xl px-5 py-5 sm:px-8 sm:py-6">
                  <h2
                    id="continue-heading"
                    className="mb-4 text-lg font-semibold"
                  >
                    Continue reading
                  </h2>
                  <ul className="flex gap-4 overflow-x-auto pb-2">
                    {continuing.map((book) => (
                      <BookTile
                        key={book.id}
                        book={book}
                        continued
                        progress={progress.get(book.id)?.percentage}
                        onRead={() => openBook(book.id)}
                        onRemove={() => void deleteBook(book)}
                        onClearProgress={() => void clearReadingProgress(book)}
                        onChangeCover={(file) => changeCover(book.id, file)}
                      />
                    ))}
                  </ul>
                </div>
              </section>
            </Reveal>
          )}
          {remaining.length > 0 && (
            <Reveal delay={continuing.length ? 0.36 : 0.28}>
              <section className="mt-8" aria-labelledby="books-heading">
                <h2 id="books-heading" className="mb-4 text-lg font-semibold">
                  Your books
                </h2>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5">
                  {remaining.map((book) => (
                    <BookTile
                      key={book.id}
                      book={book}
                      onRead={() => openBook(book.id)}
                      onRemove={() => void deleteBook(book)}
                      onChangeCover={(file) => changeCover(book.id, file)}
                    />
                  ))}
                </ul>
              </section>
            </Reveal>
          )}
          {matches.length === 0 && (
            <p className="mt-8 text-muted-foreground">
              No books match your search.
            </p>
          )}
        </>
      ) : (
        <Reveal delay={0.28}>
          <section className="mt-8 rounded-xl border border-dashed border-border px-6 py-16 text-center">
            <h2 className="font-serif text-2xl">Your shelf is ready.</h2>
            <p className="mt-3 text-muted-foreground">
              Add an EPUB to start your collection.
            </p>
            <Button onPress={openBookPicker} className="mt-6">
              Add EPUB
            </Button>
          </section>
        </Reveal>
      )}
    </main>
  );
}
