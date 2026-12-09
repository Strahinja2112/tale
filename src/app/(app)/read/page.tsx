"use client";

import { BookLoader } from "@/components/book-loader";
import BookTile from "@/features/library/components/book-tile";
import ContinueShelf from "@/features/library/components/continue-shelf";
import ShelfHeadline from "@/features/library/components/shelf-headline";
import {
	EmptyShelf,
	ShelfGrid,
} from "@/features/library/components/shelf-sections";
import {
	ShelfSearch,
	useShelfSearch,
} from "@/features/library/components/shelf-search";
import { useLibrary } from "@/hooks/use-library";
import type { BookSummary } from "@/lib/storage/books";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

const headlines = [
	"Your own little bookshelf.",
	"A quiet corner for your books.",
	"Your books, right where you left them.",
	"The stories you keep close.",
	"A shelf for stories you love.",
	"The stories that stay with you.",
	"Your next chapter starts here.",
	"A little world of your own.",
	"Books worth coming back to.",
	"Pick up where you left off.",
	"A home for every story.",
	"Keep your favorite worlds close.",
	"One more chapter, whenever you like.",
];
const selectedHeadline =
	headlines[Math.floor(Math.random() * headlines.length)];

export default function Home() {
	const router = useRouter();
	const { books, progress, loading, removeBook, deleteProgress, changeCover } =
		useLibrary();
	const { query, setQuery, matches } = useShelfSearch(books);
	const [openingBook, startOpeningBook] = useTransition();

	async function deleteBook(book: BookSummary) {
		if (
			!window.confirm(
				`Remove “${book.title}” and its reading progress from this device?`,
			)
		)
			return;
		await removeBook(book.id);
	}

	async function clearReadingProgress(book: BookSummary) {
		if (!window.confirm(`Delete reading progress for “${book.title}”?`)) return;
		await deleteProgress(book.id);
	}

	function openBook(id: string) {
		startOpeningBook(() => router.push(`/read/${id}`));
	}

	const continuing = matches
		.filter((book) => progress.has(book.id))
		.sort(
			(a, b) =>
				// shortcut: legacy progress has no read time; use import date until reopened.
				(progress.get(b.id)?.lastReadAt ?? b.addedAt) -
				(progress.get(a.id)?.lastReadAt ?? a.addedAt),
		);
	const remaining = matches.filter((book) => !progress.has(book.id));

	return (
		<main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 sm:px-8 sm:pb-10">
			{openingBook && (
				<div className="fixed inset-0 z-50 grid place-items-center bg-background text-muted-foreground">
					<BookLoader />
				</div>
			)}
			<ShelfHeadline headline={selectedHeadline} fallback={headlines[0]} />
			{!loading && books.length > 0 && (
				<ShelfSearch
					label="Search books"
					placeholder="Search books by title or author"
					query={query}
					onQueryChange={setQuery}
				/>
			)}
			{loading ? null : books.length ? (
				<>
					{continuing.length > 0 && (
						<ContinueShelf title="Continue reading">
							{continuing.map((book) => (
								<BookTile
									key={book.id}
									book={book}
									shelf="read"
									continued
									progress={progress.get(book.id)?.percentage}
									onOpen={() => openBook(book.id)}
									onRemove={() => void deleteBook(book)}
									onClearProgress={() => void clearReadingProgress(book)}
									onChangeCover={(file) => changeCover(book.id, file)}
								/>
							))}
						</ContinueShelf>
					)}
					{remaining.length > 0 && (
						<ShelfGrid
							title="Your books"
							delay={continuing.length ? 0.36 : 0.28}
						>
							{remaining.map((book) => (
								<BookTile
									key={book.id}
									book={book}
									shelf="read"
									onOpen={() => openBook(book.id)}
									onRemove={() => void deleteBook(book)}
									onChangeCover={(file) => changeCover(book.id, file)}
								/>
							))}
						</ShelfGrid>
					)}
					{matches.length === 0 && (
						<p className="mt-8 text-muted-foreground">
							No books match your search.
						</p>
					)}
				</>
			) : (
				<EmptyShelf shelf="read" />
			)}
		</main>
	);
}
