"use client";

import Reader from "@/components/reader";
import PdfReader from "@/components/pdf-reader";
import { BookLoader } from "@/components/book-loader";
import { Button } from "@/components/ui/button";
import { getBook, type StoredBook } from "@/lib/storage/books";
import { useParams, useRouter } from "next/navigation";
import { Suspense, ViewTransition, useEffect, useState } from "react";

export default function Page() {
  return (
    <ViewTransition default="page">
      <Suspense fallback={<LoadingScreen />}>
        <ReadPage />
      </Suspense>
    </ViewTransition>
  );
}

function ReadPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [book, setBook] = useState<StoredBook | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void getBook(id)
      .then((stored) => {
        if (cancelled) return;
        if (stored) setBook(stored);
        else setError("This book is no longer in your library.");
      })
      .catch(() => {
        if (!cancelled) setError("Could not open this book.");
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (book) {
    return book.format === "pdf" ? (
      <PdfReader book={book} onClose={() => router.push("/read")} />
    ) : (
      <Reader book={book} onClose={() => router.push("/read")} />
    );
  }
  if (!error) return <LoadingScreen />;

  return (
    <main className="p-5">
      <p role="alert">{error}</p>
      <Button onPress={() => router.push("/read")} className="mt-4">
        Back to library
      </Button>
    </main>
  );
}

function LoadingScreen() {
  return (
    <main className="grid min-h-svh place-items-center bg-background text-muted-foreground">
      <BookLoader />
    </main>
  );
}
