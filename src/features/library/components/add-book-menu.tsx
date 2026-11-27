"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppShell } from "@/features/library/app-shell-context";
import { readAudioMetadata } from "@/lib/audio-metadata";
import { readEpubMetadata } from "@/lib/epub-metadata";
import { addAudiobook } from "@/lib/storage/audiobooks";
import { addBook } from "@/lib/storage/books";
import { Add01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";

type Format = "epub" | "pdf" | "mp3" | "m4b";

const formats: Record<Format, { mime: string; extension: string }> = {
  epub: { mime: "application/epub+zip", extension: ".epub" },
  pdf: { mime: "application/pdf", extension: ".pdf" },
  mp3: { mime: "audio/mpeg", extension: ".mp3" },
  m4b: { mime: "audio/mp4", extension: ".m4b" },
};

type FilePickerWindow = Window & {
  showOpenFilePicker?: (options: {
    startIn: FileSystemDirectoryHandle;
    types: { accept: Record<string, string[]> }[];
  }) => Promise<FileSystemFileHandle[]>;
};

export default function AddBookMenu({ mobile = false }: { mobile?: boolean }) {
  const { defaultFolder } = useAppShell();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const selected = useRef<Format>("epub");
  const [busy, setBusy] = useState(false);

  async function importFile(file: File, format: Format) {
    setBusy(true);
    try {
      if (
        !file.name.toLowerCase().endsWith(formats[format].extension) ||
        !file.size
      )
        throw new Error(`Choose a ${format.toUpperCase()} file.`);

      let id: string;
      let route: string;
      if (format === "epub") {
        const signature = new Uint8Array(await file.slice(0, 4).arrayBuffer());
        if (
          signature[0] !== 0x50 ||
          signature[1] !== 0x4b ||
          signature[2] !== 0x03 ||
          signature[3] !== 0x04
        )
          throw new Error("This file is not a valid EPUB archive.");
        const metadata = await readEpubMetadata(file);
        id = await addBook(
          file,
          metadata.title || file.name.replace(/\.epub$/i, ""),
          metadata.author,
          metadata.cover,
        );
        route = `/read/${id}`;
      } else if (format === "pdf") {
        const signature = new TextDecoder().decode(
          await file.slice(0, 5).arrayBuffer(),
        );
        if (signature !== "%PDF-")
          throw new Error("This file is not a valid PDF.");
        id = await addBook(
          file,
          file.name.replace(/\.pdf$/i, ""),
          undefined,
          null,
          "pdf",
        );
        route = `/read/${id}`;
      } else {
        const metadata = await readAudioMetadata(file).catch(() => undefined);
        id = await addAudiobook(file, metadata);
        route = `/listen/${id}`;
      }
      toast.success(`Added ${file.name}.`);
      void navigator.storage?.persist?.().catch(() => {});
      router.push(route);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not import this file.",
      );
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  function choose(format: Format) {
    if (busy) return;
    selected.current = format;
    const picker = (window as FilePickerWindow).showOpenFilePicker;
    if (defaultFolder && picker) {
      void picker
        .call(window, {
          startIn: defaultFolder,
          types: [
            { accept: { [formats[format].mime]: [formats[format].extension] } },
          ],
        })
        .then(async ([handle]) => {
          if (handle) await importFile(await handle.getFile(), format);
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError")
            return;
          toast.error("Could not open file picker.");
        });
      return;
    }
    if (input.current) {
      input.current.accept = `${formats[format].extension},${formats[format].mime}`;
      input.current.click();
    }
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        className="sr-only"
        aria-label="Choose book or audiobook file"
        disabled={busy}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void importFile(file, selected.current);
        }}
      />
      <DropdownMenuTrigger>
        <Button
          variant={mobile ? "ghost" : "default"}
          size={mobile ? "sm" : "default"}
          className={
            mobile
              ? "min-h-14 flex-col gap-1 rounded-xl px-4 text-muted-foreground"
              : undefined
          }
          isDisabled={busy}
          aria-label="Add book or audiobook"
        >
          {mobile && (
            <HugeiconsIcon
              icon={Add01Icon}
              strokeWidth={1.7}
              className="size-5"
            />
          )}
          <span>{busy ? "Adding…" : "Add book"}</span>
        </Button>
        <DropdownMenu
          placement={mobile ? "top end" : "bottom end"}
          aria-label="Choose file format"
        >
          <DropdownMenuItem onAction={() => choose("epub")}>
            EPUB book
          </DropdownMenuItem>
          <DropdownMenuItem onAction={() => choose("pdf")}>
            PDF book
          </DropdownMenuItem>
          <DropdownMenuItem onAction={() => choose("mp3")}>
            MP3 audiobook
          </DropdownMenuItem>
          <DropdownMenuItem onAction={() => choose("m4b")}>
            M4B audiobook
          </DropdownMenuItem>
        </DropdownMenu>
      </DropdownMenuTrigger>
    </>
  );
}
