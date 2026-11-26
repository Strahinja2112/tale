"use client";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import BookCover from "@/features/library/components/book-cover";
import type { StoredBook } from "@/lib/storage/books";
import {
  Delete02Icon,
  HistoryIcon,
  ImageAdd01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useRef, useState } from "react";

type Props = {
  book: StoredBook;
  onRead: () => void;
  onRemove: () => void;
  onClearProgress?: () => void;
  onChangeCover: (file: File) => Promise<boolean>;
  continued?: boolean;
  progress?: number;
};

export default function BookTile({
  book,
  onRead,
  onRemove,
  onClearProgress,
  onChangeCover,
  continued = false,
  progress,
}: Props) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);
  const coverInput = useRef<HTMLInputElement>(null);

  function clearPressTimer() {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
  }

  return (
    <li
      className={cn(
        "select-none **:select-none",
        continued ? "w-40 shrink-0 sm:w-48 lg:w-52" : "min-w-0",
      )}
    >
      <Drawer open={settingsOpen} onOpenChange={setSettingsOpen}>
        <button
          type="button"
          onPointerDown={(event) => {
            longPressed.current = false;
            const touch = event.pointerType !== "mouse";
            pressTimer.current = setTimeout(() => {
              longPressed.current = true;
              if (touch) navigator.vibrate?.(20);
              setSettingsOpen(true);
            }, 500);
          }}
          onPointerUp={clearPressTimer}
          onPointerLeave={clearPressTimer}
          onPointerCancel={clearPressTimer}
          onContextMenu={(event) => event.preventDefault()}
          onClick={() => {
            if (longPressed.current) {
              longPressed.current = false;
              return;
            }
            onRead();
          }}
          aria-label={`${continued ? "Continue" : "Read"} ${book.title}`}
          className="group cursor-pointer block w-full touch-manipulation rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <BookCover book={book} compact={false} />
          <span
            className={cn(
              "mt-3 line-clamp-1 wrap-break-word font-serif text-lg leading-snug",
            )}
          >
            {book.title}
          </span>
          <span
            className={cn(
              "mt-1 block line-clamp-1 text-sm text-muted-foreground",
            )}
          >
            {book.author || "Unknown author"}
          </span>
          {continued && progress !== undefined && (
            <div className="mt-2" aria-label={`${Math.round(progress)}% read`}>
              <div className="h-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="mt-1 block text-xs tabular-nums text-muted-foreground">
                {Math.round(progress)}% read
              </span>
            </div>
          )}
        </button>
        <DrawerContent className="px-4 pb-4 pt-4">
          <DrawerHeader className="pb-3">
            <DrawerTitle className="font-serif text-xl">
              {book.title}
            </DrawerTitle>
            <DrawerDescription>
              {book.author || "Unknown author"}
            </DrawerDescription>
          </DrawerHeader>
          <input
            ref={coverInput}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Choose book cover image"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file)
                void onChangeCover(file).then((saved) => {
                  if (saved) setSettingsOpen(false);
                });
              event.target.value = "";
            }}
          />
          <div className={cn("mt-3 grid gap-2", progress && "grid-cols-2")}>
            <Button
              variant="outline"
              className="col-span-full min-h-11 rounded-lg"
              onPress={() => coverInput.current?.click()}
            >
              <HugeiconsIcon icon={ImageAdd01Icon} className="size-4" />
              {book.cover ? "Change cover image" : "Add cover image"}
            </Button>
            {onClearProgress && (
              <Button
                variant="destructive"
                className="min-h-11 rounded-lg"
                onPress={() => {
                  setSettingsOpen(false);
                  onClearProgress();
                }}
              >
                <HugeiconsIcon icon={HistoryIcon} className="size-4" />
                Remove progress
              </Button>
            )}
            <Button
              variant="destructive"
              className="min-h-11 rounded-lg"
              onPress={() => {
                setSettingsOpen(false);
                onRemove();
              }}
            >
              <HugeiconsIcon icon={Delete02Icon} className="size-4" />
              Remove book
            </Button>
          </div>
        </DrawerContent>
      </Drawer>
    </li>
  );
}
