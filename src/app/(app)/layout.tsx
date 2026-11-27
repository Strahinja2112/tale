"use client";

import { AppShellContext } from "@/features/library/app-shell-context";
import AddBookButton from "@/features/library/components/add-book-button";
import SettingsDrawer from "@/features/settings/settings-drawer";
import {
  getDefaultFolder,
  setDefaultFolder,
} from "@/lib/storage/default-folder";
import {
  BookHeadphonesIcon,
  BookOpen01Icon,
  ChartIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type PropsWithChildren } from "react";
import { toast } from "sonner";

export default function AppLayout({ children }: PropsWithChildren) {
  const pathname = usePathname();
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

  return (
    <AppShellContext.Provider
      value={{
        defaultFolder,
        setDefaultFolder: saveDefaultFolder,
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
          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <AddBookButton />
            </div>
            <SettingsDrawer />
          </div>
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
          <AddBookButton mobile />
        </div>
      </nav>
    </AppShellContext.Provider>
  );
}
