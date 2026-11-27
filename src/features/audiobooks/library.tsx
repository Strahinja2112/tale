"use client";

import { Button } from "@/components/ui/button";
import BookCover from "@/features/library/components/book-cover";
import {
  addAudiobook,
  listAudiobooks,
  removeAudiobook,
  type StoredAudiobook,
} from "@/lib/storage/audiobooks";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export default function AudiobookLibrary() {
  const input = useRef<HTMLInputElement>(null);
  const [books, setBooks] = useState<StoredAudiobook[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    setBooks(await listAudiobooks());
  }

  useEffect(() => {
    void listAudiobooks()
      .then(setBooks)
      .catch(() => toast.error("Could not open your audiobooks."))
      .finally(() => setLoading(false));
  }, []);

  async function importFile(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      await addAudiobook(file);
      await refresh();
      toast.success(`Added ${file.name}.`);
      void navigator.storage?.persist?.().catch(() => {});
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not add this audiobook.",
      );
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove(book: StoredAudiobook) {
    if (
      !window.confirm(
        `Remove “${book.title}” and its listening progress from this device?`,
      )
    )
      return;
    try {
      await removeAudiobook(book.id);
      await refresh();
      toast.success("Audiobook removed.");
    } catch {
      toast.error("Could not remove this audiobook.");
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 sm:px-8 sm:pb-10">
      <header className="mt-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-serif text-[clamp(2.75rem,10vw,5rem)] leading-[1.05] tracking-[-0.035em]">
            Listen
          </h1>
          <p className="mt-4 text-base text-muted-foreground">
            Your audiobooks, ready when you are.
          </p>
        </div>
        <input
          ref={input}
          type="file"
          accept=".mp3,.m4b,audio/mpeg,audio/mp4"
          className="sr-only"
          disabled={busy}
          aria-label="Choose audiobook file"
          onChange={(event) => void importFile(event.target.files?.[0])}
        />
        <Button onPress={() => input.current?.click()} isDisabled={busy}>
          {busy ? "Adding…" : "Add audiobook"}
        </Button>
      </header>
      {!loading && books.length > 0 && (
        <section className="mt-10" aria-labelledby="audiobooks-heading">
          <h2 id="audiobooks-heading" className="mb-4 text-lg font-semibold">
            Your audiobooks
          </h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5">
            {books.map((book) => (
              <li key={book.id} className="min-w-0">
                <Link
                  href={`/listen/${book.id}`}
                  aria-label={`Listen to ${book.title}`}
                  className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  <BookCover book={book} />
                  <span className="mt-3 block line-clamp-2 wrap-break-word font-serif text-lg leading-snug">
                    {book.title}
                  </span>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2"
                  onPress={() => void remove(book)}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!loading && books.length === 0 && (
        <section className="mt-10 rounded-xl border border-dashed border-border px-6 py-16 text-center">
          <h2 className="font-serif text-2xl">
            Your listening shelf is ready.
          </h2>
          <p className="mt-3 text-muted-foreground">
            Add one MP3 or M4B file to start listening.
          </p>
        </section>
      )}
    </main>
  );
}
