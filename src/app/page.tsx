"use client";

import Reader from "@/components/reader";
import { Button } from "@/components/ui/button";
import {
	addBook,
	listBooks,
	listProgressIds,
	removeBook,
	saveCover,
	type StoredBook,
} from "@/lib/books";
import { readEpubMetadata } from "@/lib/epub-metadata";
import { cn } from "@/lib/utils";
import {
	Add01Icon,
	BookOpen01Icon,
	Moon02Icon,
	Sun02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

function BookCover({
	book,
	compact = false,
}: {
	book: StoredBook;
	compact?: boolean;
}) {
	const [url, setUrl] = useState<string>();
	useEffect(() => {
		if (!book.cover) {
			setUrl(undefined);
			return;
		}
		const objectUrl = URL.createObjectURL(book.cover);
		setUrl(objectUrl);
		return () => URL.revokeObjectURL(objectUrl);
	}, [book.cover]);
	return (
		<div
			className={cn(
				"flex w-full items-center justify-center overflow-hidden rounded-2xl bg-muted text-center font-serif text-xl text-foreground",
				compact ? "aspect-[3/4]" : "aspect-[2/3]",
				!url && "p-4",
			)}
		>
			{url ? (
				<img src={url} alt="" className="h-full w-full object-contain" />
			) : (
				book.title
			)}
		</div>
	);
}

function BookTile({
	book,
	onRead,
	onRemove,
	continued = false,
}: {
	book: StoredBook;
	onRead: () => void;
	onRemove: () => void;
	continued?: boolean;
}) {
	return (
		<li className={continued ? "w-28 shrink-0 sm:w-32" : "min-w-0"}>
			<button
				type="button"
				onClick={onRead}
				aria-label={`${continued ? "Continue" : "Read"} ${book.title}`}
				className="group block w-full rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
			>
				<BookCover book={book} compact={continued} />
				<span
					className={cn(
						"mt-3 line-clamp-2 break-words leading-snug group-hover:underline",
						continued ? "text-sm font-medium" : "font-serif text-lg",
					)}
				>
					{book.title}
				</span>
				<span
					className={cn(
						"mt-1 block truncate text-muted-foreground",
						continued ? "text-xs" : "text-sm",
					)}
				>
					{book.author || "Unknown author"}
				</span>
				{!continued && (
					<span className="mt-2 block text-sm font-medium text-primary">
						Read book
					</span>
				)}
			</button>
			<Button
				variant="ghost"
				onPress={onRemove}
				className="-ml-4 text-muted-foreground hover:text-destructive"
			>
				Remove
			</Button>
		</li>
	);
}

export default function Home() {
	const { resolvedTheme, setTheme } = useTheme();
	const [books, setBooks] = useState<StoredBook[]>([]);
	const [progressIds, setProgressIds] = useState<Set<IDBValidKey>>(new Set());
	const [loading, setLoading] = useState(true);
	const [active, setActive] = useState<StoredBook | null>(null);
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState("");
	const input = useRef<HTMLInputElement>(null);
	const coverJobs = useRef(new Set<string>());

	async function refresh() {
		try {
			const [storedBooks, savedIds] = await Promise.all([
				listBooks(),
				listProgressIds(),
			]);
			setBooks(storedBooks);
			setProgressIds(new Set(savedIds));
		} catch (error) {
			setMessage(
				error instanceof Error ? error.message : "Could not open your library.",
			);
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		void refresh();
	}, []);

	useEffect(() => {
		for (const book of books) {
			if (book.cover !== undefined || coverJobs.current.has(book.id)) continue;
			coverJobs.current.add(book.id);
			void readEpubMetadata(book.file)
				.then(async ({ cover }) => {
					await saveCover(book.id, cover);
					setBooks((current) =>
						current.map((item) =>
							item.id === book.id ? { ...item, cover } : item,
						),
					);
				})
				.catch(() => {
					setBooks((current) =>
						current.map((item) =>
							item.id === book.id ? { ...item, cover: null } : item,
						),
					);
				})
				.finally(() => coverJobs.current.delete(book.id));
		}
	}, [books]);

	async function importBook(file?: File) {
		if (!file) return;
		setBusy(true);
		setMessage("");
		try {
			if (!file.name.toLowerCase().endsWith(".epub") || file.size < 4)
				throw new Error("Choose an EPUB file.");
			const data = await file.arrayBuffer();
			const signature = new Uint8Array(data, 0, 4);
			if (
				signature[0] !== 0x50 ||
				signature[1] !== 0x4b ||
				signature[2] !== 0x03 ||
				signature[3] !== 0x04
			)
				throw new Error("This file is not a valid EPUB archive.");
			const metadata = await readEpubMetadata(file);
			await addBook(
				file,
				metadata.title || file.name.replace(/\.epub$/i, ""),
				metadata.author,
				metadata.cover,
			);
			await refresh();
			setMessage(`Added ${file.name}.`);
			void navigator.storage?.persist?.().catch(() => {});
		} catch (error) {
			setMessage(
				error instanceof Error ? error.message : "Could not import this EPUB.",
			);
		} finally {
			setBusy(false);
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
		try {
			await removeBook(book.id);
			await refresh();
		} catch (error) {
			setMessage(
				error instanceof Error ? error.message : "Could not remove this book.",
			);
		}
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

	const continuing = books.filter((book) => progressIds.has(book.id));
	const remaining = books.filter((book) => !progressIds.has(book.id));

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
				<h1 className="mt-8 max-w-[13ch] font-serif text-[clamp(2.75rem,10vw,5rem)] leading-[1.05] tracking-[-0.035em]">
					Your own little bookshelf.
				</h1>
				<div className="mt-8 grid grid-cols-2 rounded-2xl border border-border bg-card/50 p-1">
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
							onChange={(event) => void importBook(event.target.files?.[0])}
						/>
					</label>
				</div>
			</header>
			<p
				role="status"
				aria-live="polite"
				className="mt-4 text-sm text-muted-foreground empty:hidden"
			>
				{message}
			</p>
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
			<p className="mt-10 text-xs text-muted-foreground">
				Books stay on this device. Keep your original files: browser data can be
				cleared.
			</p>
			<nav
				aria-label="Library actions"
				className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background px-5 pb-4 pt-3 sm:hidden"
			>
				<div className="mx-auto flex max-w-sm items-center justify-around">
					<span
						aria-current="page"
						className="flex min-h-11 flex-col items-center justify-center gap-1 px-3 text-xs text-primary"
					>
						<HugeiconsIcon
							icon={BookOpen01Icon}
							strokeWidth={1.7}
							className="size-5"
						/>
						Library
					</span>
					<button
						type="button"
						onClick={() => input.current?.click()}
						className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl px-3 text-xs text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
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
						onClick={() =>
							setTheme(resolvedTheme === "dark" ? "light" : "dark")
						}
						className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl px-3 text-xs text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
					>
						<HugeiconsIcon
							icon={resolvedTheme === "dark" ? Sun02Icon : Moon02Icon}
							strokeWidth={1.7}
							className="size-5"
						/>
						Theme
					</button>
				</div>
			</nav>
		</main>
	);
}
