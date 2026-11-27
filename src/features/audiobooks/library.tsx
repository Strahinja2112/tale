"use client";

import { BookLoader } from "@/components/book-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AudiobookTile from "@/features/audiobooks/tile";
import Reveal from "@/features/library/components/reveal";
import { readAudioMetadata } from "@/lib/audio-metadata";
import {
  addAudiobook,
  deleteAudioProgress,
  listAudiobooks,
  listAudioProgress,
  removeAudiobook,
  saveAudiobookCover,
  type StoredAudiobook,
} from "@/lib/storage/audiobooks";
import { cn } from "@/lib/utils";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

const headlines = [
  "Stories worth listening to.",
  "Your stories, aloud.",
  "A quiet corner for listening.",
  "Pick up where you left off.",
];

export default function AudiobookLibrary() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const input = useRef<HTMLInputElement>(null);
  const coverJobs = useRef(new Set<string>());
  const manualCovers = useRef(new Set<string>());
  const [books, setBooks] = useState<StoredAudiobook[]>([]);
  const [progress, setProgress] = useState<
    Awaited<ReturnType<typeof listAudioProgress>>
  >(new Map());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [headline, setHeadline] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [openingBook, startOpeningBook] = useTransition();

  async function refresh() {
    const [storedBooks, savedProgress] = await Promise.all([
      listAudiobooks(),
      listAudioProgress(),
    ]);
    setBooks(storedBooks);
    setProgress(savedProgress);
  }

  useEffect(() => {
    void Promise.all([listAudiobooks(), listAudioProgress()])
      .then(([storedBooks, savedProgress]) => {
        setBooks(storedBooks);
        setProgress(savedProgress);
      })
      .catch(() => toast.error("Could not open your audiobooks."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    for (const book of books) {
      if (book.cover !== undefined || coverJobs.current.has(book.id)) continue;
      coverJobs.current.add(book.id);
      void readAudioMetadata(book.file)
        .then(async ({ cover }) => {
          if (manualCovers.current.has(book.id)) return;
          await saveAudiobookCover(book.id, cover);
          setBooks((current) =>
            current.map((item) =>
              item.id === book.id ? { ...item, cover } : item,
            ),
          );
        })
        .catch(() => {
          if (manualCovers.current.has(book.id)) return;
          setBooks((current) =>
            current.map((item) =>
              item.id === book.id ? { ...item, cover: null } : item,
            ),
          );
        })
        .finally(() => coverJobs.current.delete(book.id));
    }
  }, [books]);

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

  async function importFile(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      const metadata = await readAudioMetadata(file).catch(() => undefined);
      await addAudiobook(file, metadata);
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

  async function clearProgress(book: StoredAudiobook) {
    if (!window.confirm(`Delete listening progress for “${book.title}”?`))
      return;
    try {
      await deleteAudioProgress(book.id);
      await refresh();
      toast.success("Listening progress deleted.");
    } catch {
      toast.error("Could not delete listening progress.");
    }
  }

  async function changeCover(id: string, file: File) {
    try {
      if (
        !file.type.startsWith("image/") ||
        !file.size ||
        file.size > 20_000_000
      )
        throw new Error("Choose an image under 20 MB.");
      manualCovers.current.add(id);
      await saveAudiobookCover(id, file);
      setBooks((current) =>
        current.map((book) =>
          book.id === id ? { ...book, cover: file } : book,
        ),
      );
      toast.success("Audiobook cover updated.");
      return true;
    } catch (error) {
      manualCovers.current.delete(id);
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not update audiobook cover.",
      );
      return false;
    }
  }

  function openBook(id: string) {
    startOpeningBook(() => router.push(`/listen/${id}`));
  }

  const matches = books.filter((book) =>
    `${book.title} ${book.author ?? ""}`
      .toLowerCase()
      .includes(debouncedQuery.trim().toLowerCase()),
  );
  const continuing = matches
    .filter((book) => (progress.get(book.id)?.seconds ?? 0) > 0)
    .sort(
      (a, b) =>
        (progress.get(b.id)?.lastListenedAt ?? b.addedAt) -
        (progress.get(a.id)?.lastListenedAt ?? a.addedAt),
    );
  const remaining = matches.filter(
    (book) => (progress.get(book.id)?.seconds ?? 0) <= 0,
  );

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 sm:px-8 sm:pb-10">
      {openingBook && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background text-muted-foreground">
          <BookLoader label="Opening audiobook…" />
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
            Open an audiobook. Make yourself at home.
          </p>
        </Reveal>
        <input
          ref={input}
          type="file"
          accept=".mp3,.m4b,audio/mpeg,audio/mp4"
          className="sr-only"
          disabled={busy}
          aria-label="Choose audiobook file"
          onChange={(event) => void importFile(event.target.files?.[0])}
        />
        {!loading && books.length > 0 && (
          <Reveal delay={0.22}>
            <Button
              className="mt-6"
              onPress={() => input.current?.click()}
              isDisabled={busy}
            >
              {busy ? "Adding…" : "Add audiobook"}
            </Button>
          </Reveal>
        )}
      </header>
      {!loading && books.length > 0 && (
        <div className="sticky top-0 z-30 -mx-5 mt-5 bg-background/80 px-5 py-3 backdrop-blur-xs sm:-mx-8 sm:px-8">
          <Reveal delay={0.22}>
            <div className="relative">
              <HugeiconsIcon
                icon={Search01Icon}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                aria-label="Search audiobooks"
                placeholder="Search audiobooks by title"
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
                aria-labelledby="continue-listening-heading"
              >
                <div className="mx-auto max-w-6xl px-5 py-5 sm:px-8 sm:py-6">
                  <h2
                    id="continue-listening-heading"
                    className="mb-4 text-lg font-semibold"
                  >
                    Continue listening
                  </h2>
                  <ul className="flex gap-4 overflow-x-auto pb-2">
                    {continuing.map((book) => {
                      const saved = progress.get(book.id);
                      return (
                        <AudiobookTile
                          key={book.id}
                          book={book}
                          continued
                          progress={
                            saved?.duration
                              ? Math.min(
                                  100,
                                  (saved.seconds / saved.duration) * 100,
                                )
                              : undefined
                          }
                          onListen={() => openBook(book.id)}
                          onRemove={() => void remove(book)}
                          onClearProgress={() => void clearProgress(book)}
                          onChangeCover={(file) => changeCover(book.id, file)}
                        />
                      );
                    })}
                  </ul>
                </div>
              </section>
            </Reveal>
          )}
          {remaining.length > 0 && (
            <Reveal delay={continuing.length ? 0.36 : 0.28}>
              <section className="mt-8" aria-labelledby="audiobooks-heading">
                <h2
                  id="audiobooks-heading"
                  className="mb-4 text-lg font-semibold"
                >
                  Your audiobooks
                </h2>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5">
                  {remaining.map((book) => (
                    <AudiobookTile
                      key={book.id}
                      book={book}
                      onListen={() => openBook(book.id)}
                      onRemove={() => void remove(book)}
                      onChangeCover={(file) => changeCover(book.id, file)}
                    />
                  ))}
                </ul>
              </section>
            </Reveal>
          )}
          {matches.length === 0 && (
            <p className="mt-8 text-muted-foreground">
              No audiobooks match your search.
            </p>
          )}
        </>
      ) : (
        <Reveal delay={0.28}>
          <section className="mt-8 rounded-xl border border-dashed border-border px-6 py-16 text-center">
            <h2 className="font-serif text-2xl">Your shelf is ready.</h2>
            <p className="mt-3 text-muted-foreground">
              Add an MP3 or M4B to start your collection.
            </p>
            <Button
              onPress={() => input.current?.click()}
              className="mt-6"
              isDisabled={busy}
            >
              {busy ? "Adding…" : "Add audiobook"}
            </Button>
          </section>
        </Reveal>
      )}
    </main>
  );
}
