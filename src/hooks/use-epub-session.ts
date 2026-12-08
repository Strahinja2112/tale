import { refreshShelf } from "@/features/library/shelf-updates";
import {
	getProgress,
	saveProgress,
	type StoredBook,
} from "@/lib/storage/books";
import type { NavItem } from "epubjs/types/navigation";
import type { Location } from "epubjs/types/rendition";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

type Rendition = ReturnType<
	ReturnType<typeof import("epubjs").default>["renderTo"]
>;
type EpubBook = ReturnType<typeof import("epubjs").default>;

function flattenChapters(items: NavItem[]): NavItem[] {
	return items.flatMap((item) => [
		item,
		...flattenChapters(item.subitems || []),
	]);
}

export const pageColors = {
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

export function useEpubSession(stored: StoredBook) {
	const viewer = useRef<HTMLDivElement>(null);
	const rendition = useRef<Rendition | null>(null);
	const epub = useRef<EpubBook | null>(null);
	const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const lastCfi = useRef<string | null>(null);
	const lastPercentage = useRef<number | undefined>(undefined);
	const [ready, setReady] = useState(false);
	const [error, setError] = useState("");
	const [progress, setProgress] = useState(0);
	const [totalPages, setTotalPages] = useState(0);
	const [chapterIndex, setChapterIndex] = useState(-1);
	const [chapters, setChapters] = useState<NavItem[]>([]);
	const [chapterPages, setChapterPages] = useState<(number | null)[]>([]);
	const [size, setSize] = useState(100);
	const [dark, setDark] = useState(readPageDark);
	const { resolvedTheme } = useTheme();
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
				const { default: ePub, EpubCFI } = await import("epubjs");
				if (cancelled || !viewer.current) return;
				const data = await stored.file.arrayBuffer();
				if (cancelled) return;
				const source = ePub(data);
				epub.current = source;
				await source.ready;
				const navigation = await source.loaded.navigation;
				if (cancelled || !viewer.current) return;
				const toc = flattenChapters(navigation.toc);
				const comparator = new EpubCFI();
				let chapterStarts: { cfi: string; index: number }[] = [];
				let currentLocation: Location["start"] | undefined;

				function updateChapter() {
					if (!currentLocation) return;
					const { cfi, href } = currentLocation;
					const index = chapterStarts.length
						? (chapterStarts.findLast(
								(item) => comparator.compare(item.cfi, cfi) <= 0,
							)?.index ?? -1)
						: toc.findIndex(
								(item) => item.href.split("#")[0] === href.split("#")[0],
							);
					setChapterIndex(index);
				}

				const rendered = source.renderTo(viewer.current, {
					width: "100%",
					height: "100%",
					flow: "paginated",
					spread: "none",
					allowScriptedContent: false,
				});
				rendition.current = rendered;
				styleRendition(rendered, 100, readPageDark());
				rendered.on("relocated", (location: Location) => {
					const cfi = location.start?.cfi;
					if (!cfi) return;
					lastCfi.current = cfi;
					if (locationsReady) {
						lastPercentage.current =
							source.locations.percentageFromCfi(cfi) * 100;
						setProgress(lastPercentage.current);
					}
					currentLocation = location.start;
					updateChapter();
					if (saveTimer.current) clearTimeout(saveTimer.current);
					saveTimer.current = setTimeout(() => {
						void saveProgress(stored.id, cfi, lastPercentage.current).catch(
							() => setError("Could not save reading progress."),
						);
					}, 350);
				});
				const saved = await getProgress(stored.id);
				if (cancelled) return;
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
						const starts: typeof chapterStarts = [];
						for (const [index, item] of toc.entries()) {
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
							starts.push({ cfi, index });
							const page = Number(source.locations.locationFromCfi(cfi));
							pages.push(page >= 0 ? page + 1 : null);
						}
						if (cancelled) return;
						chapterStarts = starts.sort((a, b) =>
							comparator.compare(a.cfi, b.cfi),
						);
						setChapterPages(pages);
						updateChapter();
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
				void saveProgress(stored.id, lastCfi.current, lastPercentage.current)
					.then(() => refreshShelf("read"))
					.catch(console.error);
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

	async function navigate(action: () => Promise<void>) {
		try {
			await action();
		} catch {
			setError("Could not navigate this book.");
		}
	}

	async function nextPage() {
		const rendered = rendition.current!;
		const manager = (
			rendered as Rendition & {
				manager: {
					container: HTMLElement;
					layout: { delta: number };
					scrollBy: (x: number, y: number, silent: boolean) => void;
					settings: { axis: string; direction: string };
				};
			}
		).manager;
		const { container } = manager;
		const remaining =
			container.scrollWidth - container.scrollLeft - container.offsetWidth;

		// epub.js skips a short final page when less than one full page width remains.
		if (
			manager.settings.axis === "horizontal" &&
			manager.settings.direction !== "rtl" &&
			remaining > 0 &&
			remaining < manager.layout.delta
		) {
			manager.scrollBy(manager.layout.delta, 0, true);
			await rendered.reportLocation();
		} else {
			await rendered.next();
		}
	}

	function previousPage() {
		return navigate(() => rendition.current!.prev());
	}

	function goToChapter(index: number) {
		return navigate(() => rendition.current!.display(chapters[index].href));
	}

	function goToProgress(percentage: number) {
		setProgress(percentage);
		return navigate(() =>
			rendition.current!.display(
				epub.current!.locations.cfiFromPercentage(percentage / 100),
			),
		);
	}

	return {
		viewer,
		ready,
		error,
		progress,
		totalPages,
		chapterIndex,
		chapters,
		chapterPages,
		size,
		setSize,
		dark,
		setDark,
		resolvedTheme,
		previousPage,
		nextPage: () => navigate(nextPage),
		goToChapter,
		goToProgress,
	};
}
