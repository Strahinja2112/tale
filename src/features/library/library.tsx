"use client";

import Reader from "@/components/reader";
import { Button } from "@/components/ui/button";
import BookTile from "@/features/library/components/book-tile";
import type { StoredBook } from "@/lib/books";
import { useLibrary } from "@/lib/hooks/use-library";
import { cn } from "@/lib/utils";
import {
	Add01Icon,
	BookHeadphonesIcon,
	BookOpen01Icon,
	Moon02Icon,
	Search01Icon,
	Sun02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { motion, useReducedMotion } from "motion/react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

const headlines = [
	"Your own little bookshelf.",
	"A quiet corner for your books.",
	"Your books, right where you left them.",
	"The stories you keep close.",
	"A shelf for stories you love.",
];

export default function Home() {
	const { resolvedTheme, setTheme } = useTheme();
	const reducedMotion = useReducedMotion();
	const {
		books,
		progressIds,
		loading,
		busy,
		message,
		refresh,
		importBook,
		removeBook,
	} = useLibrary();
	const [active, setActive] = useState<StoredBook | null>(null);
	const [headline, setHeadline] = useState<string | null>(null);
	const [searchOpen, setSearchOpen] = useState(false);
	const [query, setQuery] = useState("");
	const input = useRef<HTMLInputElement>(null);

	useEffect(() => {
		const frame = requestAnimationFrame(() => {
			setHeadline(headlines[Math.floor(Math.random() * headlines.length)]);
		});
		return () => cancelAnimationFrame(frame);
	}, []);

	async function handleImport(file?: File) {
		try {
			await importBook(file);
		} finally {
			if (input.current) input.current.value = "";
		}
	}

	async function deleteBook(book: StoredBook) {
		if (
			!window.confirm(
				`Remove “${book.title}” and its reading progress from this device?`,
			)
		)
			return;
		await removeBook(book.id);
	}

	if (active)
		return (
			<Reader
				book={active}
				onClose={() => {
					setActive(null);
					void refresh();
				}}
			/>
		);

	const matches = books.filter((book) =>
		`${book.title} ${book.author}`
			.toLowerCase()
			.includes(query.trim().toLowerCase()),
	);
	const continuing = matches.filter((book) => progressIds.has(book.id));
	const remaining = matches.filter((book) => !progressIds.has(book.id));

	return (
		<main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pb-28 pt-7 sm:px-8 sm:pb-10">
			<header>
				<div className="flex items-center justify-between">
					<span
						className="flex size-10 items-center justify-center rounded-full bg-accent font-serif text-xl text-accent-foreground"
						aria-label="Tale"
					>
						SP
					</span>
					<Button
						variant="ghost"
						size="icon"
						aria-label={
							resolvedTheme === "dark"
								? "Switch to light mode"
								: "Switch to dark mode"
						}
						onPress={() =>
							setTheme(resolvedTheme === "dark" ? "light" : "dark")
						}
					>
						<HugeiconsIcon
							icon={resolvedTheme === "dark" ? Sun02Icon : Moon02Icon}
							strokeWidth={1.7}
							className="size-5"
						/>
					</Button>
				</div>
				<motion.h1
					className={cn(
						"mt-8 max-w-[13ch] font-serif text-[clamp(2.75rem,10vw,5rem)] leading-[1.05] tracking-[-0.035em]",
						!headline && "invisible",
					)}
					initial={false}
					animate={{
						opacity: headline ? 1 : 0,
						filter: headline || reducedMotion ? "blur(0px)" : "blur(6px)",
						transform:
							headline || reducedMotion
								? "translateY(0px)"
								: "translateY(12px)",
					}}
					transition={{
						duration: reducedMotion ? 0.15 : 0.6,
						ease: [0.23, 1, 0.32, 1],
					}}
				>
					{headline ?? headlines[0]}
				</motion.h1>
				{/* <div className="mt-8 grid grid-cols-2 rounded-2xl border border-border bg-card/50 p-1">
					<span className="flex min-h-11 items-center justify-center rounded-xl bg-primary text-sm font-medium text-primary-foreground">
						Books
					</span>
					<label
						className={cn(
							"flex min-h-11 cursor-pointer items-center justify-center rounded-xl text-sm font-medium text-foreground hover:bg-accent focus-within:ring-[3px] focus-within:ring-ring/50",
							busy && "pointer-events-none opacity-50",
						)}
					>
						{busy ? "Adding…" : "Audio"}
						<input
							ref={input}
							type="file"
							accept=".epub,application/epub+zip"
							className="sr-only"
							disabled={busy}
							onChange={(event) => void handleImport(event.target.files?.[0])}
						/>
					</label>
				</div> */}
			</header>
			<p
				role="status"
				aria-live="polite"
				className="mt-4 text-sm text-muted-foreground empty:hidden"
			>
				{message}
			</p>
			{searchOpen && (
				<input
					autoFocus
					type="search"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					placeholder="Search books"
					aria-label="Search books"
					className="mt-4 h-12 rounded-xl border border-border bg-card px-4 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
				/>
			)}
			{loading ? (
				<p className="mt-8 text-muted-foreground">Opening your library…</p>
			) : books.length ? (
				<>
					{continuing.length > 0 && (
						<section
							className="mt-8 rounded-[1.75rem] bg-card p-5 sm:p-6"
							aria-labelledby="continue-heading"
						>
							<h2
								id="continue-heading"
								className="mb-4 text-base font-medium text-muted-foreground"
							>
								Continue reading
							</h2>
							<ul className="flex gap-4 overflow-x-auto pb-1">
								{continuing.map((book) => (
									<BookTile
										key={book.id}
										book={book}
										continued
										onRead={() => setActive(book)}
										onRemove={() => void deleteBook(book)}
									/>
								))}
							</ul>
						</section>
					)}
					{remaining.length > 0 && (
						<section className="mt-9" aria-labelledby="books-heading">
							<h2
								id="books-heading"
								className="mb-4 text-base font-medium text-muted-foreground"
							>
								Your books
							</h2>
							<ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5">
								{remaining.map((book) => (
									<BookTile
										key={book.id}
										book={book}
										onRead={() => setActive(book)}
										onRemove={() => void deleteBook(book)}
									/>
								))}
							</ul>
						</section>
					)}
				</>
			) : (
				<section className="mt-8 rounded-xl border border-dashed border-border px-6 py-16 text-center">
					<h2 className="font-serif text-2xl">Your shelf is ready.</h2>
					<p className="mt-3 text-muted-foreground">
						Add an EPUB to start your collection.
					</p>
					<Button onPress={() => input.current?.click()} className="mt-6">
						Add EPUB
					</Button>
				</section>
			)}
			<nav
				aria-label="Library actions"
				className="fixed inset-x-0 bottom-0 rounded-t-2xl z-40 bg-linear-to-b from-transparent backdrop-blur-[2px] via-background to-background px-5 pb-4 pt-3 sm:hidden"
			>
				<div className="mx-auto flex max-w-sm items-center justify-around">
					<button
						type="button"
						aria-current="page"
						onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
						className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-4 text-sm font-medium text-primary transition-colors hover:bg-accent/70 focus-visible:outline-2 focus-visible:outline-ring"
					>
						<HugeiconsIcon
							icon={BookOpen01Icon}
							strokeWidth={1.7}
							className="size-5"
						/>
						Read
					</button>
					<button
						type="button"
						disabled
						aria-label="Listen, audio books coming soon"
						className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-4 text-sm font-medium text-muted-foreground opacity-60"
					>
						<HugeiconsIcon
							icon={BookHeadphonesIcon}
							strokeWidth={1.7}
							className="size-5"
						/>
						Listen
					</button>
					<button
						type="button"
						onClick={() => input.current?.click()}
						className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
					>
						<HugeiconsIcon
							icon={Add01Icon}
							strokeWidth={1.7}
							className="size-5"
						/>
						Add book
					</button>
					<button
						type="button"
						onClick={() => setSearchOpen((open) => !open)}
						aria-expanded={searchOpen}
						className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
					>
						<HugeiconsIcon
							icon={Search01Icon}
							strokeWidth={1.7}
							className="size-5"
						/>
						Search
					</button>
				</div>
			</nav>
		</main>
	);
}
