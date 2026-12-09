"use client";

import Reader from "./reader";
import PdfReader from "./pdf-reader";
import { BookLoader } from "@/components/book-loader";
import { Button } from "@/components/ui/button";
import { getBook, type StoredBook } from "@/lib/storage/books";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function ReadingScreen({ id }: { id: string }) {
  const router = useRouter();
  const [result, setResult] = useState<
    { book: StoredBook } | { error: string }
  >();
  const isReading = Boolean(
    result && "book" in result && result.book.id === id,
  );

  useEffect(() => {
    const wakeLock = navigator.wakeLock;
    if (!isReading || !wakeLock) return;

    let cancelled = false;
    let requesting = false;
    let lock: WakeLockSentinel | undefined;

    async function keepScreenAwake() {
      if (
        document.visibilityState !== "visible" ||
        requesting ||
        (lock && !lock.released)
      )
        return;

      requesting = true;
      try {
        const acquired = await wakeLock.request("screen");
        if (cancelled) await acquired.release();
        else lock = acquired;
      } catch {
        // The browser may deny the lock when hidden or in power-saving mode.
      } finally {
        requesting = false;
      }
    }

    document.addEventListener("visibilitychange", keepScreenAwake);
    void keepScreenAwake();
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", keepScreenAwake);
      if (lock && !lock.released) void lock.release().catch(() => {});
    };
  }, [isReading]);

  useEffect(() => {
    let cancelled = false;
    void getBook(id)
      .then((stored) => {
        if (cancelled) return;
        setResult(
          stored
            ? { book: stored }
            : { error: "This book is no longer in your library." },
        );
      })
      .catch(() => {
        if (!cancelled) setResult({ error: "Could not open this book." });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (!result) return <ReadingLoadingScreen />;
  if ("book" in result) {
    const { book } = result;
    return book.format === "pdf" ? (
      <PdfReader book={book} onClose={() => router.push("/read")} />
    ) : (
      <Reader book={book} onClose={() => router.push("/read")} />
    );
  }

  return (
    <main className="p-5">
      <p role="alert">{result.error}</p>
      <Button onPress={() => router.push("/read")} className="mt-4">
        Back to library
      </Button>
    </main>
  );
}

export function ReadingLoadingScreen() {
  return (
    <main className="grid min-h-svh place-items-center bg-background text-muted-foreground">
      <BookLoader />
    </main>
  );
}
