"use client";

import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { getProgress, saveProgress, type StoredBook } from "@/lib/books";
import type { NavItem } from "epubjs/types/navigation";
import type { Location } from "epubjs/types/rendition";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

type Rendition = ReturnType<
	ReturnType<typeof import("epubjs").default>["renderTo"]
>;
type EpubBook = ReturnType<typeof import("epubjs").default>;

export default function Reader({
	book: stored,
	onClose,
}: {
	book: StoredBook;
	onClose: () => void;
}) {
	const viewer = useRef<HTMLDivElement>(null);
	const rendition = useRef<Rendition | null>(null);
	const epub = useRef<EpubBook | null>(null);
	const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const lastCfi = useRef<string | null>(null);
	const [ready, setReady] = useState(false);
	const [error, setError] = useState("");
	const [page, setPage] = useState("");
	const [toc, setToc] = useState<NavItem[]>([]);
	const [size, setSize] = useState(100);
	const { resolvedTheme, setTheme } = useTheme();
	const dark = resolvedTheme === "dark";

	useEffect(() => {
		try {
			const saved = JSON.parse(localStorage.getItem("tale-reader") || "{}");
			setSize(Math.max(75, Math.min(180, Number(saved.size) || 100)));
			if (typeof saved.dark === "boolean" && !localStorage.getItem("theme")) {
				setTheme(saved.dark ? "dark" : "light");
			}
		} catch {
			/* Ignore damaged local preferences. */
		}
	}, [setTheme]);

	useEffect(() => {
		let cancelled = false;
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
				rendered.on("relocated", (location: Location) => {
					const cfi = location.start?.cfi;
					if (!cfi) return;
					lastCfi.current = cfi;
					setPage(
						`Page ${location.start.displayed.page} of ${location.start.displayed.total}`,
					);
					if (saveTimer.current) clearTimeout(saveTimer.current);
					saveTimer.current = setTimeout(() => {
						void saveProgress(stored.id, cfi).catch(() =>
							setError("Could not save reading progress."),
						);
					}, 350);
				});
				const saved = await getProgress(stored.id);
				try {
					await rendered.display(saved);
				} catch {
					await rendered.display();
				}
				if (cancelled) return;
				const navigation = await source.loaded.navigation;
				setToc(navigation.toc);
				setReady(true);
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
				void saveProgress(stored.id, lastCfi.current).catch(console.error);
			rendition.current?.destroy();
			epub.current?.destroy();
			rendition.current = null;
			epub.current = null;
		};
	}, [stored]);

	useEffect(() => {
		const rendered = rendition.current;
		if (!rendered) return;
		rendered.themes.fontSize(`${size}%`);
		const theme = getComputedStyle(document.documentElement);
		rendered.themes.override("color", theme.getPropertyValue("--card-foreground").trim(), true);
		rendered.themes.override(
			"background-color",
			theme.getPropertyValue("--card").trim(),
			true,
		);
		try {
			localStorage.setItem("tale-reader", JSON.stringify({ size }));
		} catch {
			/* Reading still works without saved preferences. */
		}
	}, [size, dark, ready]);

	async function navigate(action: () => Promise<void>) {
		try {
			await action();
		} catch {
			setError("Could not navigate this book.");
		}
	}

	function chapterOptions(items: NavItem[], depth = 0): React.ReactNode[] {
		return items.flatMap((item) => [
			<option key={item.href} value={item.href}>
				{"— ".repeat(depth)}
				{item.label.trim()}
			</option>,
			...chapterOptions(item.subitems || [], depth + 1),
		]);
	}

	return (
		<section
			aria-label={`Reading ${stored.title}`}
			className="fixed inset-0 z-50 flex flex-col bg-card text-card-foreground"
		>
			<header className="flex flex-wrap items-center gap-2 border-b border-current/15 px-3 py-2">
				<Button variant="outline" onPress={onClose}>
					Library
				</Button>
				<h1 className="min-w-0 flex-1 truncate px-2 font-serif text-lg">
					{stored.title}
				</h1>
				<label className="text-sm">
					Chapter{" "}
					<NativeSelect
						aria-label="Chapter"
						disabled={!ready}
						defaultValue=""
						onChange={(event) =>
							void navigate(() =>
								rendition.current!.display(event.target.value),
							)
						}
						className="ml-1 inline-block max-w-40 align-middle"
					>
						<option value="" disabled>
							Choose
						</option>
						{chapterOptions(toc)}
					</NativeSelect>
				</label>
				<Button
					variant="outline"
					aria-label="Decrease text size"
					onPress={() => setSize((value) => Math.max(75, value - 10))}
				>
					A−
				</Button>
				<Button
					variant="outline"
					aria-label="Increase text size"
					onPress={() => setSize((value) => Math.min(180, value + 10))}
				>
					A+
				</Button>
				<Button
					variant="outline"
					onPress={() => setTheme(dark ? "light" : "dark")}
				>
					{dark ? "Light" : "Dark"}
				</Button>
			</header>
			{error && (
				<p role="alert" className="px-4 py-2 text-sm text-destructive">
					{error}
				</p>
			)}
			{!ready && !error && (
				<p role="status" className="px-4 py-2 text-sm">
					Opening book…
				</p>
			)}
			<div ref={viewer} className="min-h-0 flex-1" />
			<footer className="flex items-center justify-between gap-3 border-t border-current/15 px-3 py-2">
				<Button
					variant="outline"
					isDisabled={!ready}
					onPress={() => void navigate(() => rendition.current!.prev())}
				>
					Previous
				</Button>
				<span className="text-center text-sm" aria-live="polite">
					{page}
				</span>
				<Button
					variant="outline"
					isDisabled={!ready}
					onPress={() => void navigate(() => rendition.current!.next())}
				>
					Next
				</Button>
			</footer>
		</section>
	);
}
