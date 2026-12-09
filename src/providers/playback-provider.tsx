"use client";

import { BookLoader } from "@/components/book-loader";
import { getAudiobook, type StoredAudiobook } from "@/lib/storage/audiobooks";
import {
	readPlaybackSession,
	writePlaybackSession,
} from "@/lib/storage/playback-session";
import { usePathname, useRouter } from "next/navigation";
import {
	createContext,
	lazy,
	Suspense,
	useEffect,
	useRef,
	useState,
	type Dispatch,
	type PropsWithChildren,
	type RefObject,
	type SetStateAction,
} from "react";
import type { StopPlayback } from "@/hooks/use-playback-session";

const AudiobookPlayer = lazy(
	() => import("@/features/audiobooks/player/player"),
);

export const PlaybackContext = createContext<{
	activeBook: StoredAudiobook | null;
	setActiveBook: Dispatch<SetStateAction<StoredAudiobook | null>>;
	stopActiveBook: (id: string) => Promise<void>;
} | null>(null);

export default function PlaybackProvider({ children }: PropsWithChildren) {
	const [activeBook, setActiveBook] = useState<StoredAudiobook | null>(null);
	const stopPlaybackRef = useRef<StopPlayback>(null);
	async function stopActiveBook(id: string) {
		const pendingSave = stopPlaybackRef.current?.(id);
		if (readPlaybackSession()?.id === id) writePlaybackSession(null);
		setActiveBook((book) => (book?.id === id ? null : book));
		await pendingSave;
	}

	return (
		<PlaybackContext.Provider
			value={{ activeBook, setActiveBook, stopActiveBook }}
		>
			{children}
			<Suspense fallback={null}>
				<PlaybackHost
					book={activeBook}
					setActiveBook={setActiveBook}
					stopPlaybackRef={stopPlaybackRef}
				/>
			</Suspense>
		</PlaybackContext.Provider>
	);
}

function PlaybackHost({
	book,
	setActiveBook,
	stopPlaybackRef,
}: {
	book: StoredAudiobook | null;
	setActiveBook: Dispatch<SetStateAction<StoredAudiobook | null>>;
	stopPlaybackRef: RefObject<StopPlayback | null>;
}) {
	const router = useRouter();
	const pathname = usePathname();
	const activeId = book?.id;

	useEffect(() => {
		if (activeId) {
			if (readPlaybackSession()?.id !== activeId)
				writePlaybackSession({ id: activeId });
			return;
		}
		// The expanded player route opens the book named in its URL.
		if (pathname?.startsWith("/listen/")) return;
		const session = readPlaybackSession();
		if (!session) return;

		let cancelled = false;
		void getAudiobook(session.id)
			.then((book) => {
				if (cancelled || readPlaybackSession()?.id !== session.id) return;
				if (book) setActiveBook((current) => current ?? book);
				else writePlaybackSession(null);
			})
			.catch(() => {
				// A temporary storage error can be retried on the next refresh.
			});
		return () => {
			cancelled = true;
		};
	}, [activeId, pathname, setActiveBook]);

	if (!book) return null;
	const expanded = pathname === `/listen/${book.id}`;

	return (
		<Suspense
			fallback={
				expanded ? (
					<main className="grid min-h-svh place-items-center bg-background text-muted-foreground">
						<BookLoader label="Opening audiobook…" />
					</main>
				) : null
			}
		>
			<AudiobookPlayer
				key={book.id}
				book={book}
				stopPlaybackRef={stopPlaybackRef}
				expanded={expanded}
				showMiniPlayer={
					pathname === "/" || pathname === "/listen" || pathname === "/read"
				}
				onClose={() => router.replace("/")}
			/>
		</Suspense>
	);
}
