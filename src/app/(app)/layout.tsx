"use client";

import { AppShellContext } from "@/features/library/app-shell-context";
import SettingsDrawer from "@/features/settings/settings-drawer";
import {
  getDefaultFolder,
  setDefaultFolder,
} from "@/lib/storage/default-folder";
import {
  Add01Icon,
  BookHeadphonesIcon,
  BookOpen01Icon,
  ChartIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type PropsWithChildren } from "react";
import { toast } from "sonner";

type FilePickerWindow = Window & {
  showOpenFilePicker?: (options: {
    startIn: FileSystemDirectoryHandle;
    types: { accept: Record<string, string[]> }[];
  }) => Promise<FileSystemFileHandle[]>;
};

export default function AppLayout({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const fileInput = useRef<HTMLInputElement>(null);
  const [defaultFolder, updateDefaultFolder] =
    useState<FileSystemDirectoryHandle | null>(null);

  useEffect(() => {
    void getDefaultFolder()
      .then(updateDefaultFolder)
      .catch(() => toast.error("Could not load default folder."));
  }, []);

  async function saveDefaultFolder(folder: FileSystemDirectoryHandle | null) {
    await setDefaultFolder(folder);
    updateDefaultFolder(folder);
  }

  function openBookPicker() {
    const input = fileInput.current;
    if (!input || input.disabled) return;
    const picker = (window as FilePickerWindow).showOpenFilePicker;
    if (!defaultFolder || !picker) {
      input.click();
      return;
    }
    void picker
      .call(window, {
        startIn: defaultFolder,
        types: [{ accept: { "application/epub+zip": [".epub"] } }],
      })
      .then(async ([handle]) => {
        if (!handle) return;
        const files = new DataTransfer();
        files.items.add(await handle.getFile());
        input.files = files.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        toast.error("Could not open book picker.");
      });
  }

  return (
    <AppShellContext.Provider
      value={{
        fileInput,
        defaultFolder,
        setDefaultFolder: saveDefaultFolder,
        openBookPicker,
      }}
    >
      <div className="flex flex-1 flex-col pb-24 sm:pb-0">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-5 sm:px-8 sm:py-8">
          <span
            className="flex size-10 items-center justify-center rounded-full bg-accent font-serif text-xl text-accent-foreground"
            aria-label="Tale"
          >
            SP
          </span>
          <nav
            aria-label="Library"
            className="hidden items-center gap-2 sm:flex"
          >
            <Link
              href="/"
              aria-current={pathname === "/" ? "page" : undefined}
              className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-accent aria-[current=page]:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
            >
              Read
            </Link>
            <Link
              href="/listen"
              aria-current={pathname.startsWith("/listen") ? "page" : undefined}
              className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-accent aria-[current=page]:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
            >
              Listen
            </Link>
          </nav>
          <SettingsDrawer />
        </div>
        {children}
      </div>
      <nav
        aria-label="App navigation"
        className="fixed inset-x-0 bottom-0 z-40 rounded-t-2xl bg-linear-to-b from-transparent via-background to-background px-5 pb-4 pt-3 backdrop-blur-[2px] sm:hidden"
      >
        <div className="mx-auto flex max-w-sm items-center justify-around">
          <Link
            href="/"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-current={pathname === "/" ? "page" : undefined}
            className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-4 text-sm font-medium text-primary transition-colors hover:bg-accent/70 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <HugeiconsIcon
              icon={BookOpen01Icon}
              strokeWidth={1.7}
              className="size-5"
            />
            Read
          </Link>
          <Link
            href="/listen"
            aria-current={pathname.startsWith("/listen") ? "page" : undefined}
            className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-4 text-sm font-medium text-primary transition-colors hover:bg-accent/70 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <HugeiconsIcon
              icon={BookHeadphonesIcon}
              strokeWidth={1.7}
              className="size-5"
            />
            Listen
          </Link>
          <button
            type="button"
            disabled
            aria-label="Listen, audio books coming soon"
            className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-4 text-sm font-medium text-muted-foreground opacity-60"
          >
            <HugeiconsIcon
              icon={ChartIcon}
              strokeWidth={1.7}
              className="size-5"
            />
            Stats
          </button>
          <button
            type="button"
            onClick={openBookPicker}
            className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <HugeiconsIcon
              icon={Add01Icon}
              strokeWidth={1.7}
              className="size-5"
            />
            Add book
          </button>
        </div>
      </nav>
    </AppShellContext.Provider>
  );
}
