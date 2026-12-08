"use client";

import Reader from "@/components/reader";
import PdfReader from "@/components/pdf-reader";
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
