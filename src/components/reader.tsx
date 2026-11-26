"use client";

import { BookLoader } from "@/components/book-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  getProgress,
  saveProgress,
  type StoredBook,
} from "@/lib/storage/books";
import {
  ArrowLeft01Icon,
  BookOpen01Icon,
  Moon02Icon,
  Search01Icon,
  Sun02Icon,
  TextFontIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import type Contents from "epubjs/types/contents";
import type { NavItem } from "epubjs/types/navigation";
import type { Location } from "epubjs/types/rendition";
import { motion, useReducedMotion } from "motion/react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

type Rendition = ReturnType<
  ReturnType<typeof import("epubjs").default>["renderTo"]
>;
type EpubBook = ReturnType<typeof import("epubjs").default>;

type Props = {
  book: StoredBook;
  onClose: () => void;
};

function flattenChapters(items: NavItem[]): NavItem[] {
  return items.flatMap((item) => [
    item,
    ...flattenChapters(item.subitems || []),
  ]);
}

const pageColors = {
  light: {
    background: "oklch(1 0 0)",
    foreground: "oklch(0.247023 0.047909 301.418)",
  },
  dark: {
    background: "oklch(0.225469 0.0328 291.638)",
    foreground: "oklch(0.949836 0.0143 308.293)",
  },
};

function readPageDark(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const saved = JSON.parse(localStorage.getItem("tale-reader") || "{}");
    if (typeof saved.dark === "boolean") return saved.dark;
  } catch {
    /* Ignore damaged local preferences. */
  }
  return !document.documentElement.classList.contains("light");
}

function styleRendition(rendered: Rendition, size: number, dark: boolean) {
  // EPUB root font sizes vary, so use a fixed 20px reader baseline.
  rendered.themes.override("font-size", `${(20 * size) / 100}px`, true);
  let { background, foreground } = pageColors[dark ? "dark" : "light"];
  const appTheme = getComputedStyle(document.documentElement);
  if (dark && appTheme.colorScheme === "dark") {
    background = appTheme.getPropertyValue("--card").trim();
    foreground = appTheme.getPropertyValue("--card-foreground").trim();
  }
  const textColor = `color-mix(in oklch, ${foreground} 85%, ${background})`;
  rendered.themes.override("color", textColor, true);
  rendered.themes.registerCss(
    "default",
    `body, body * { color: ${textColor} !important; }`,
  );
  rendered.themes.override("background-color", background, true);
}

export default function Reader({ book: stored, onClose }: Props) {
  const viewer = useRef<HTMLDivElement>(null);
  const rendition = useRef<Rendition | null>(null);
  const epub = useRef<EpubBook | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCfi = useRef<string | null>(null);
  const lastPercentage = useRef<number | undefined>(undefined);
  const tocRef = useRef<NavItem[]>([]);
  const [ready, setReady] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const reducedMotion = useReducedMotion();
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [chapter, setChapter] = useState("");
  const [chapters, setChapters] = useState<NavItem[]>([]);
  const [chapterPages, setChapterPages] = useState<(number | null)[]>([]);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [chapterQuery, setChapterQuery] = useState("");
  const [size, setSize] = useState(100);
  const [dark, setDark] = useState(readPageDark);
  const { resolvedTheme } = useTheme();
  const visibleChapters = chapters
    .map((item, index) => ({ item, index }))
    .filter(({ item }) =>
      item.label.toLowerCase().includes(chapterQuery.trim().toLowerCase()),
    );
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("tale-reader") || "{}");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSize(Math.max(75, Math.min(180, Number(saved.size) || 100)));
    } catch {
      /* Ignore damaged local preferences. */
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let locationsReady = false;
    async function open() {
      try {
        const { default: ePub } = await import("epubjs");
        if (cancelled || !viewer.current) return;
        const source = ePub(await stored.file.arrayBuffer());
        epub.current = source;
        await source.ready;
        if (cancelled || !viewer.current) return;
        const rendered = source.renderTo(viewer.current, {
          width: "100%",
          height: "100%",
          flow: "paginated",
          spread: "none",
          allowScriptedContent: false,
        });
        rendition.current = rendered;
        styleRendition(rendered, 100, readPageDark());
        rendered.hooks.content.register((contents: Contents) => {
          const interactive =
            "a, button, input, textarea, select, summary, audio, video, [role=button], [role=link], [contenteditable]";
          const turnPage = (forward: boolean) => {
            void (forward ? rendered.next() : rendered.prev()).catch(() =>
              setError("Could not navigate this book."),
            );
          };
          contents.document.addEventListener("click", (event) => {
            const target = event.target as Element | null;
            if (
              event.defaultPrevented ||
              event.button !== 0 ||
              event.detail === 0 ||
              target?.closest(interactive) ||
              contents.window.getSelection()?.toString()
            )
              return;
            const position = event.clientX / contents.window.innerWidth;
            if (position < 0.25 || position > 0.75) {
              turnPage(position > 0.75);
            } else {
              setControlsVisible((visible) => !visible);
            }
          });
          contents.document.addEventListener("keydown", (event) => {
            if (
              (event.key !== "ArrowLeft" && event.key !== "ArrowRight") ||
              event.altKey ||
              event.ctrlKey ||
              event.metaKey ||
              event.shiftKey ||
              (event.target as Element | null)?.closest(interactive) ||
              contents.window.getSelection()?.toString()
            )
              return;
            event.preventDefault();
            turnPage(event.key === "ArrowRight");
          });
        });
        rendered.on("relocated", (location: Location) => {
          const cfi = location.start?.cfi;
          if (!cfi) return;
          lastCfi.current = cfi;
          if (locationsReady) {
            lastPercentage.current =
              source.locations.percentageFromCfi(cfi) * 100;
            setProgress(lastPercentage.current);
          }
          const href = location.start.href.split("#")[0];
          const findChapter = (items: NavItem[]): string => {
            for (const item of items) {
              if (item.href.split("#")[0] === href) return item.label.trim();
              const nested = findChapter(item.subitems || []);
              if (nested) return nested;
            }
            return "";
          };
          setChapter(findChapter(tocRef.current));
          if (saveTimer.current) clearTimeout(saveTimer.current);
          saveTimer.current = setTimeout(() => {
            void saveProgress(stored.id, cfi, lastPercentage.current).catch(
              () => setError("Could not save reading progress."),
            );
          }, 350);
        });
        const saved = await getProgress(stored.id);
        const displayStyled = async (target?: string) => {
          const styled = new Promise<void>((resolve) =>
            rendered.once("rendered", () => resolve()),
          );
          await rendered.display(target);
          // display() can resolve before epub.js applies the content theme hooks.
          await styled;
        };
        try {
          await displayStyled(saved);
        } catch {
          await displayStyled();
        }
        if (cancelled) return;
        const navigation = await source.loaded.navigation;
        tocRef.current = navigation.toc;
        const toc = flattenChapters(navigation.toc);
        setChapters(toc);
        setReady(true);
        // Keep epub.js yielding between sections without its default 100 ms delay.
        Object.assign(source.locations, { pause: 0 });
        void source.locations
          .generate(1600)
          .then(async () => {
            if (cancelled) return;
            locationsReady = true;
            setTotalPages(source.locations.length());
            if (lastCfi.current) {
              lastPercentage.current =
                source.locations.percentageFromCfi(lastCfi.current) * 100;
              setProgress(lastPercentage.current);
              void saveProgress(
                stored.id,
                lastCfi.current,
                lastPercentage.current,
              ).catch(() => setError("Could not save reading progress."));
            }
            const pages: (number | null)[] = [];
            for (const item of toc) {
              if (cancelled) return;
              const section = source.spine.get(item.href);
              if (!section) {
                pages.push(null);
                continue;
              }
              let cfi = `epubcfi(${section.cfiBase}!/4/1:0)`;
              const fragment = item.href.split("#")[1];
              if (fragment) {
                try {
                  await section.load(source.load.bind(source));
                  const anchor = section.document.getElementById(
                    decodeURIComponent(fragment),
                  );
                  if (anchor) cfi = section.cfiFromElement(anchor);
                } catch {
                  // Use the section start when an anchor is unavailable.
                } finally {
                  section.unload();
                }
              }
              const page = Number(source.locations.locationFromCfi(cfi));
              pages.push(page >= 0 ? page + 1 : null);
            }
            if (!cancelled) setChapterPages(pages);
          })
          .catch(() => {
            // Keep the book readable if page indexing fails.
          });
      } catch (cause) {
        if (!cancelled)
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not open this EPUB.",
          );
      }
    }
    void open();
    return () => {
      cancelled = true;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (lastCfi.current)
        void saveProgress(
          stored.id,
          lastCfi.current,
          lastPercentage.current,
        ).catch(console.error);
      rendition.current?.destroy();
      epub.current?.destroy();
      rendition.current = null;
      epub.current = null;
    };
  }, [stored]);

  useEffect(() => {
    const rendered = rendition.current;
    if (!rendered) return;
    styleRendition(rendered, size, dark);
    try {
      localStorage.setItem("tale-reader", JSON.stringify({ size, dark }));
    } catch {
      /* Reading still works without saved preferences. */
    }
  }, [size, dark, ready, resolvedTheme]);

  useEffect(() => {
    if (!ready) return;
    const element = viewer.current;
    if (!element) return;
    let timer: ReturnType<typeof setTimeout>;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        // epub.js watches window size, but controls also change viewer size.
        rendition.current?.resize(element.clientWidth, element.clientHeight);
      }, 250);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [ready]);

  async function navigate(action: () => Promise<void>) {
    try {
      await action();
    } catch {
      setError("Could not navigate this book.");
    }
  }

  return (
    <section
      aria-label={`Reading ${stored.title}`}
      className="fixed inset-0 z-50 flex flex-col bg-card text-card-foreground"
    >
      <motion.header
        initial={false}
        animate={{
          height: controlsVisible ? "auto" : 0,
          opacity: controlsVisible ? 1 : 0,
          visibility: controlsVisible ? "visible" : "hidden",
        }}
        transition={{
          duration: reducedMotion ? 0.15 : 0.2,
          ease: [0.23, 1, 0.32, 1],
        }}
        className="relative z-20 shrink-0 overflow-hidden border-b border-border bg-card/95"
      >
        <div className="flex flex-wrap items-center gap-2 px-3 py-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Back to library"
            onPress={onClose}
          >
            <HugeiconsIcon
              icon={ArrowLeft01Icon}
              strokeWidth={1.8}
              className="size-5"
            />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-serif text-xl font-semibold">
              {stored.title}
              {stored.author ? ` - ${stored.author}` : ""}
            </h1>
            {chapter && (
              <p className="truncate text-sm text-muted-foreground">
                {chapter}
              </p>
            )}
          </div>
        </div>
      </motion.header>
      {error && (
        <p role="alert" className="px-4 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {!ready && !error && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-card">
          <BookLoader />
        </div>
      )}
      <div
        className="relative min-h-0 flex-1"
        style={{
          backgroundColor: dark
            ? resolvedTheme === "light"
              ? pageColors.dark.background
              : "var(--card)"
            : pageColors.light.background,
        }}
      >
        <div ref={viewer} className="size-full" />
      </div>
      <footer className="relative z-20 shrink-0 bg-card/95 px-4 py-2">
        {totalPages > 0 && (
          <div
            className={cn("flex items-center gap-3", controlsVisible && "pb-2")}
          >
            <input
              type="range"
              min="0"
              max="100"
              step="0.1"
              value={progress}
              disabled={!ready}
              aria-label="Book progress"
              onChange={(event) => {
                const percentage = Number(event.target.value);
                setProgress(percentage);
                void navigate(() =>
                  rendition.current!.display(
                    epub.current!.locations.cfiFromPercentage(percentage / 100),
                  ),
                );
              }}
              className="min-w-0 flex-1 cursor-pointer accent-primary disabled:cursor-default"
            />
            <div
              className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-muted-foreground"
              aria-live="polite"
            >
              <span>{`${Math.min(totalPages, Math.floor((progress / 100) * totalPages) + 1)} / ${totalPages}`}</span>
              <span>{Math.round(progress)}%</span>
            </div>
          </div>
        )}
        <motion.div
          initial={false}
          animate={{
            height: controlsVisible ? "auto" : 0,
            opacity: controlsVisible ? 1 : 0,
          }}
          transition={{
            duration: reducedMotion ? 0.15 : 0.2,
            ease: [0.23, 1, 0.32, 1],
          }}
          className="overflow-hidden"
        >
          <div className="grid grid-cols-5 border-t border-border pt-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-14 flex-col gap-1 px-1"
              isDisabled
              aria-label="Search, coming soon"
            >
              <HugeiconsIcon icon={Search01Icon} className="size-5" />
              <span className="text-xs">Search</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-14 flex-col gap-1 px-1"
              isDisabled={!ready || size <= 75}
              onPress={() => setSize((current) => Math.max(75, current - 10))}
              aria-label={`Decrease text size, currently ${size}%`}
            >
              <HugeiconsIcon icon={TextFontIcon} className="size-5" />
              <span className="text-xs">Text −</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-14 flex-col gap-1 px-1"
              isDisabled={!ready || size >= 180}
              onPress={() => setSize((current) => Math.min(180, current + 10))}
              aria-label={`Increase text size, currently ${size}%`}
            >
              <HugeiconsIcon icon={TextFontIcon} className="size-5" />
              <span className="text-xs">Text +</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-14 flex-col gap-1 px-1"
              isDisabled={!ready || chapters.length === 0}
              aria-label="Chapters"
              onPress={() => setChaptersOpen(true)}
            >
              <HugeiconsIcon icon={BookOpen01Icon} className="size-5" />
              <span className="text-xs">Chapters</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-14 flex-col gap-1 px-1"
              onPress={() => setDark((current) => !current)}
              aria-label={`Switch to ${dark ? "light" : "dark"} reader theme`}
            >
              <HugeiconsIcon
                icon={dark ? Sun02Icon : Moon02Icon}
                className="size-5"
              />
              <span className="text-xs">Theme</span>
            </Button>
          </div>
        </motion.div>
      </footer>
      <SheetContent
        isOpen={chaptersOpen}
        onOpenChange={setChaptersOpen}
        className="w-full max-w-lg! bg-card/80 backdrop-blur-xs rounded-l-xl border-border/50"
      >
        <SheetHeader className="shrink-0 border-b px-4 py-4 pr-12">
          <SheetTitle className="font-serif text-xl">Chapters</SheetTitle>
          <SheetDescription>{stored.title}</SheetDescription>
          <div className="relative mt-3 -mr-8">
            <HugeiconsIcon
              icon={Search01Icon}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              aria-label="Search chapters"
              placeholder="Search chapters"
              value={chapterQuery}
              onChange={(event) => setChapterQuery(event.target.value)}
              className="h-9 pl-9"
            />
          </div>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-1">
          {visibleChapters.map(({ item, index }) => (
            <button
              key={`${item.href}-${index}`}
              type="button"
              onClick={() => {
                setChaptersOpen(false);
                void navigate(() => rendition.current!.display(item.href));
              }}
              className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="w-7 shrink-0 text-xs tabular-nums text-muted-foreground">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1 text-sm font-medium">
                {item.label.trim()}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {chapterPages[index] ? `p. ${chapterPages[index]}` : "—"}
              </span>
            </button>
          ))}
          {visibleChapters.length === 0 && (
            <p className="px-3 py-6 text-sm text-muted-foreground">
              No chapters found.
            </p>
          )}
        </div>
      </SheetContent>
    </section>
  );
}
