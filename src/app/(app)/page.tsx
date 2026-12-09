"use client";

import { Input } from "@/components/ui/input";
import AudiobookTile from "@/features/audiobooks/tile";
import AddBookButton from "@/features/library/components/add-book-button";
import Reveal from "@/features/library/components/reveal";
import { refreshShelf } from "@/features/library/shelf-updates";
import { useAudiobookPlayback } from "@/hooks/use-audiobook-playback";
import { useShelf } from "@/hooks/use-shelf";
import { readAudioMetadata } from "@/lib/audio-metadata";
import {
	deleteAudioProgress,
	fillAudiobookDetails,
	getAudiobook,
	listAudiobooks,
	listAudioProgress,
	removeAudiobook,
	saveAudiobookCover,
	type AudiobookSummary,
} from "@/lib/storage/audiobooks";
import { cn } from "@/lib/utils";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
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
	const reducedMotion = useReducedMotion();
	const coverJobs = useRef(new Set<string>());
	const manualCovers = useRef(new Set<string>());
	const { books, setBooks, progress, loading } = useShelf(
		"listen",

		listAudiobooks,
		listAudioProgress,
	);
	const [headline, setHeadline] = useState<string | null>(null);
	const [query, setQuery] = useState("");
	const [debouncedQuery, setDebouncedQuery] = useState("");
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

	useEffect(() => {
		const frame = requestAnimationFrame(() => {
			setHeadline(selectedHeadline);
		});
		return () => cancelAnimationFrame(frame);
	}, []);

	useEffect(() => {
		const timeout = setTimeout(() => setDebouncedQuery(query), 250);
		return () => clearTimeout(timeout);
	}, [query]);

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

	async function retryDetails(id: string) {
		const toastId = toast.loading("Reading audiobook details…");
		try {
			const book = await getAudiobook(id, true);
			if (!book)
				throw new Error("This audiobook is no longer in your library.");
			const { author, cover } = await readAudioMetadata(book.file);
			if (!(author && !book.author) && !(cover && !book.cover)) {
				toast.info("No additional author or cover found in the audio file.", {
					id: toastId,
				});
				return;
			}
			await fillAudiobookDetails(id, { author, cover });
			setActiveBook((active) =>
				active?.id === id
					? {
							...active,
							author: active.author || author,
							cover: active.cover ?? cover,
						}
					: active,
			);
			refreshShelf("listen");
			toast.success("Audiobook details updated.", { id: toastId });
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: "Could not read audiobook details.",
				{ id: toastId },
			);
		}
	}

	function openBook(id: string) {
		startOpeningBook(() => router.push(`/listen/${id}`));
	}

	const matches = books.filter((book) =>
		`${book.title} ${book.author ?? ""}`
			.toLowerCase()
			.includes(debouncedQuery.trim().toLowerCase()),
	);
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
			<header>
				<motion.h1
					className={cn(
						"mt-8 max-w-[13ch] font-serif text-[clamp(2.75rem,10vw,5rem)] leading-[1.05] tracking-[-0.035em]",
						!headline && "invisible",
					)}
					initial={false}
					animate={{
						opacity: headline ? 1 : 0,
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
			</header>
			{!loading && books.length > 0 && (
				<div className="sticky top-0 z-30 -mx-5 mt-5 bg-background/80 px-5 py-3 backdrop-blur-xs sm:-mx-8 sm:px-8">
					<Reveal delay={0.22}>
						<div className="relative">
							<HugeiconsIcon
								icon={Search01Icon}
								aria-hidden="true"
								className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
							/>
							<Input
								type="search"
								aria-label="Search audiobooks"
								placeholder="Search audiobooks by title"
								value={query}
								onChange={(event) => setQuery(event.target.value)}
								className="h-12 pl-12"
							/>
						</div>
					</Reveal>
				</div>
			)}
			{loading ? null : books.length ? (
				<>
					{continuing.length > 0 && (
						<Reveal delay={0.28}>
							<section
								className="relative left-1/2 mt-8 w-screen -translate-x-1/2 bg-card"
								aria-labelledby="continue-listening-heading"
							>
								<div className="mx-auto max-w-6xl px-5 py-5 sm:px-8 sm:py-6">
									<h2
										id="continue-listening-heading"
										className="mb-4 text-lg font-semibold"
									>
										Continue listening
									</h2>
									<ul className="flex gap-2 overflow-x-auto pb-2">
										{continuing.map((book) => {
											const saved = progress.get(book.id);
											return (
												<AudiobookTile
													key={book.id}
													book={book}
													continued
													progress={
														saved?.duration
															? Math.min(
																	100,
																	(saved.seconds / saved.duration) * 100,
																)
															: undefined
													}
													onListen={() => openBook(book.id)}
													onRemove={() => void remove(book)}
													onClearProgress={() => void clearProgress(book)}
													onChangeCover={(file) => changeCover(book.id, file)}
													onRetryDetails={() => void retryDetails(book.id)}
												/>
											);
										})}
									</ul>
								</div>
							</section>
						</Reveal>
					)}
					{remaining.length > 0 && (
						<Reveal delay={continuing.length ? 0.36 : 0.28}>
							<section className="mt-8" aria-labelledby="audiobooks-heading">
								<h2
									id="audiobooks-heading"
									className="mb-4 text-lg font-semibold"
								>
									Your audiobooks
								</h2>
								<ul className="grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5">
									{remaining.map((book) => (
										<AudiobookTile
											key={book.id}
											book={book}
											onListen={() => openBook(book.id)}
											onRemove={() => void remove(book)}
											onChangeCover={(file) => changeCover(book.id, file)}
											onRetryDetails={() => void retryDetails(book.id)}
										/>
									))}
								</ul>
							</section>
						</Reveal>
					)}
					{matches.length === 0 && (
						<p className="mt-8 text-muted-foreground">
							No audiobooks match your search.
						</p>
					)}
				</>
			) : (
				<Reveal delay={0.28}>
					<section className="mt-8 rounded-xl border border-dashed border-border px-6 py-16 text-center">
						<h2 className="font-serif text-2xl">Your shelf is ready.</h2>
						<p className="mt-3 text-muted-foreground">
							Import an MP3, M4A, or M4B to start listening.
						</p>
						<div className="mt-6 flex justify-center">
							<AddBookButton shelf="listen" />
						</div>
					</section>
				</Reveal>
			)}
		</main>
	);
}
