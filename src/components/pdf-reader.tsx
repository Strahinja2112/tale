"use client";

import { Button } from "@/components/ui/button";
import type { StoredBook } from "@/lib/storage/books";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useRef } from "react";

export default function PdfReader({
  book,
  onClose,
}: {
  book: StoredBook;
  onClose: () => void;
}) {
  const viewer = useRef<HTMLIFrameElement>(null);
  const separate = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(
      new Blob([book.file], { type: "application/pdf" }),
    );
    if (viewer.current) viewer.current.src = url;
    if (separate.current) separate.current.href = url;
    return () => URL.revokeObjectURL(url);
  }, [book.file]);

  return (
    <section
      aria-label={`Reading ${book.title}`}
      className="fixed inset-0 z-50 flex flex-col bg-card text-card-foreground"
    >
      <header className="flex shrink-0 items-center gap-2 border-b border-border bg-card/95 px-3 py-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Back to library"
          onPress={onClose}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} className="size-5" />
        </Button>
        <h1 className="min-w-0 flex-1 truncate font-serif text-xl font-semibold">
          {book.title}
        </h1>
        <a
          ref={separate}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg px-3 py-2 text-sm text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          Open PDF
        </a>
      </header>
      <iframe
        ref={viewer}
        title={book.title}
        className="min-h-0 w-full flex-1 bg-background"
      />
    </section>
  );
}
