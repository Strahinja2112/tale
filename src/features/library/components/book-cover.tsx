"use client";

import type { StoredBook } from "@/lib/storage/books";
import { cn } from "@/lib/utils";
import { useEffect, useRef } from "react";

function CoverImage({ cover, square }: { cover: Blob; square: boolean }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(cover);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [cover]);
  return (
    <img
      ref={image}
      alt=""
      className={cn(
        "h-full w-full",
        square ? "object-contain" : "object-cover",
      )}
    />
  );
}

export default function BookCover({
  book,
  compact = false,
  square = false,
}: {
  book: StoredBook;
  compact?: boolean;
  square?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex w-full items-center justify-center overflow-hidden rounded-lg bg-muted text-center font-serif text-xl text-foreground",
        square ? "aspect-square" : compact ? "aspect-[3/4]" : "aspect-[2/3]",
        !book.cover && "p-4",
      )}
    >
      {book.cover ? (
        <CoverImage cover={book.cover} square={square} />
      ) : (
        book.title
      )}
    </div>
  );
}
