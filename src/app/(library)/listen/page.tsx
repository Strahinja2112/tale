"use client";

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
import { refreshShelf } from "@/features/library/shelf-updates";
import { useAudiobookPlayback } from "@/hooks/use-audiobook-playback";
import { useShelf } from "@/hooks/use-shelf";
import { readAudioMetadata } from "@/lib/audio-metadata";
import {
	deleteAudioProgress,
	getAudiobook,
	listAudiobooks,
	listAudioProgress,
	removeAudiobook,
	saveAudiobookCover,
	type AudiobookSummary,
} from "@/lib/storage/audiobooks";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { toast } from "sonner";

const headlines = [
	"Stories worth listening to.",
	"Your stories, aloud.",
	"A quiet corner for listening.",
	"Pick up where you left off.",
];
const selectedHeadline =
	headlines[Math.floor(Math.random() * headlines.length)];

export default function AudiobookLibrary() {
	const router = useRouter();
	const { setActiveBook, stopActiveBook } = useAudiobookPlayback();
	const coverJobs = useRef(new Set<string>());
	const manualCovers = useRef(new Set<string>());
	const { books, setBooks, progress, loading } = useShelf(
		"listen",

		listAudiobooks,
		listAudioProgress,
	);
	const { query, setQuery, matches } = useShelfSearch(books);
	const [, startOpeningBook] = useTransition();

	useEffect(() => {
		for (const book of books) {
			if (book.cover !== undefined || coverJobs.current.has(book.id)) continue;
			coverJobs.current.add(book.id);
			void getAudiobook(book.id)
				.then(async (stored) =>
					stored ? (await readAudioMetadata(stored.file)).cover : null,
				)
				.then(async (cover) => {
					if (manualCovers.current.has(book.id)) return;
					await saveAudiobookCover(book.id, cover);
					setBooks((current) =>
						current.map((item) =>
							item.id === book.id ? { ...item, cover } : item,
						),
					);
				})
				.catch(() => {
					if (manualCovers.current.has(book.id)) return;
					setBooks((current) =>
						current.map((item) =>
							item.id === book.id ? { ...item, cover: null } : item,
						),
					);
				})
				.finally(() => coverJobs.current.delete(book.id));
		}
	}, [books, setBooks]);

	async function remove(book: AudiobookSummary) {
		if (
			!window.confirm(
				`Remove “${book.title}” and its listening progress from this device?`,
			)
		)
			return;
		try {
			await stopActiveBook(book.id);
			await removeAudiobook(book.id);
			refreshShelf("listen");
			toast.success("Audiobook removed.");
		} catch {
			toast.error("Could not remove this audiobook.");
		}
	}

	async function clearProgress(book: AudiobookSummary) {
		if (!window.confirm(`Delete listening progress for “${book.title}”?`))
			return;
		try {
			await stopActiveBook(book.id);
			await deleteAudioProgress(book.id);
			refreshShelf("listen");
			toast.success("Listening progress deleted.");
		} catch {
			toast.error("Could not delete listening progress.");
		}
	}

	async function changeCover(id: string, file: File) {
		try {
			if (
				!file.type.startsWith("image/") ||
				!file.size ||
				file.size > 20_000_000
			)
				throw new Error("Choose an image under 20 MB.");
			manualCovers.current.add(id);
			await saveAudiobookCover(id, file);
			setActiveBook((book) =>
				book?.id === id ? { ...book, cover: file } : book,
			);
			setBooks((current) =>
				current.map((book) =>
					book.id === id ? { ...book, cover: file } : book,
				),
			);
			refreshShelf("listen");
			toast.success("Audiobook cover updated.");
			return true;
		} catch (error) {
			manualCovers.current.delete(id);
			toast.error(
				error instanceof Error
					? error.message
					: "Could not update audiobook cover.",
			);
			return false;
		}
	}

	function openBook(id: string) {
		startOpeningBook(() => router.push(`/listen/${id}`));
	}

	const continuing = matches
		.filter((book) => (progress.get(book.id)?.seconds ?? 0) > 0)
		.sort(
			(a, b) =>
				(progress.get(b.id)?.lastListenedAt ?? b.addedAt) -
				(progress.get(a.id)?.lastListenedAt ?? a.addedAt),
		);
	const remaining = matches.filter(
		(book) => (progress.get(book.id)?.seconds ?? 0) <= 0,
	);

	return (
		<main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 sm:px-8 sm:pb-10">
			<ShelfHeadline headline={selectedHeadline} fallback={headlines[0]} />
			{!loading && books.length > 0 && (
				<ShelfSearch
					label="Search audiobooks"
					placeholder="Search audiobooks by title"
					query={query}
					onQueryChange={setQuery}
				/>
			)}
			{loading ? null : books.length ? (
				<>
					{continuing.length > 0 && (
						<ContinueShelf title="Continue listening">
							{continuing.map((book) => {
								const saved = progress.get(book.id);
								return (
									<BookTile
										key={book.id}
										book={book}
										shelf="listen"
										continued
										progress={
											saved?.duration
												? Math.min(100, (saved.seconds / saved.duration) * 100)
												: undefined
										}
										onOpen={() => openBook(book.id)}
										onRemove={() => void remove(book)}
										onClearProgress={() => void clearProgress(book)}
										onChangeCover={(file) => changeCover(book.id, file)}
									/>
								);
							})}
						</ContinueShelf>
					)}
					{remaining.length > 0 && (
						<ShelfGrid
							title="Your audiobooks"
							delay={continuing.length ? 0.36 : 0.28}
						>
							{remaining.map((book) => (
								<BookTile
									key={book.id}
									book={book}
									shelf="listen"
									onOpen={() => openBook(book.id)}
									onRemove={() => void remove(book)}
									onChangeCover={(file) => changeCover(book.id, file)}
								/>
							))}
						</ShelfGrid>
					)}
					{matches.length === 0 && (
						<p className="mt-8 text-muted-foreground">
							No audiobooks match your search.
						</p>
					)}
				</>
			) : (
				<EmptyShelf shelf="listen" />
			)}
		</main>
	);
}
