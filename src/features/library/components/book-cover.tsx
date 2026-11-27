"use client";

import type { StoredBook } from "@/lib/storage/books";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

export default function BookCover({
  book,
  compact = false,
  square = false,
}: {
  book: StoredBook;
  compact?: boolean;
  square?: boolean;
}) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!book.cover) {
      setUrl(undefined);
      return;
    }
    const objectUrl = URL.createObjectURL(book.cover);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [book.cover]);
  return (
    <div
      className={cn(
        "flex w-full items-center justify-center overflow-hidden rounded-lg bg-muted text-center font-serif text-xl text-foreground",
        square ? "aspect-square" : compact ? "aspect-[3/4]" : "aspect-[2/3]",
        !url && "p-4",
      )}
    >
      {url ? (
        <img src={url} alt="" className="h-full w-full object-cover" />
      ) : (
        book.title
      )}
    </div>
  );
}
