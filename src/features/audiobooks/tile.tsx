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
import type { StoredAudiobook } from "@/lib/storage/audiobooks";
import {
  Delete02Icon,
  HistoryIcon,
  ImageAdd01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useRef, useState } from "react";

export default function AudiobookTile({
  book,
  continued = false,
  progress,
  onListen,
  onRemove,
  onClearProgress,
  onChangeCover,
}: {
  book: StoredAudiobook;
  continued?: boolean;
  progress?: number;
  onListen: () => void;
  onRemove: () => void;
  onClearProgress?: () => void;
  onChangeCover: (file: File) => Promise<boolean>;
}) {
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
            onListen();
          }}
          aria-label={`${continued ? "Continue" : "Listen to"} ${book.title}`}
          className="group block w-full cursor-pointer touch-manipulation rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <BookCover book={book} square />
          <span className="mt-3 block line-clamp-1 wrap-break-word font-serif text-lg leading-snug">
            {book.title}
          </span>
          <span className="mt-1 block line-clamp-1 text-sm text-muted-foreground">
            {book.file.name.toLowerCase().endsWith(".m4b") ? "M4B" : "MP3"}{" "}
            audiobook
          </span>
          {continued && progress !== undefined && (
            <div
              className="mt-2"
              aria-label={`${Math.round(progress)}% listened`}
            >
              <div className="h-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="mt-1 block text-xs tabular-nums text-muted-foreground">
                {Math.round(progress)}% listened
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
              {book.file.name.toLowerCase().endsWith(".m4b") ? "M4B" : "MP3"}{" "}
              audiobook
            </DrawerDescription>
          </DrawerHeader>
          <input
            ref={coverInput}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Choose audiobook cover image"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file)
                void onChangeCover(file).then((saved) => {
                  if (saved) setSettingsOpen(false);
                });
              event.target.value = "";
            }}
          />
          <div className="mt-3 grid gap-2">
            <Button
              variant="outline"
              className="min-h-11 rounded-lg"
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
              Remove audiobook
            </Button>
          </div>
        </DrawerContent>
      </Drawer>
    </li>
  );
}
