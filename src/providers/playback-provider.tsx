"use client";

import { BookLoader } from "@/components/book-loader";
import type { StoredAudiobook } from "@/lib/storage/audiobooks";
import { usePathname, useRouter } from "next/navigation";
import {
	createContext,
	lazy,
	Suspense,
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
		setActiveBook((book) => (book?.id === id ? null : book));
		await pendingSave;
	}

	return (
		<PlaybackContext.Provider
			value={{ activeBook, setActiveBook, stopActiveBook }}
		>
			{children}
			{activeBook && (
				<Suspense fallback={null}>
					<PlaybackHost book={activeBook} stopPlaybackRef={stopPlaybackRef} />
				</Suspense>
			)}
		</PlaybackContext.Provider>
	);
}

function PlaybackHost({
	book,
	stopPlaybackRef,
}: {
	book: StoredAudiobook;
	stopPlaybackRef: RefObject<StopPlayback | null>;
}) {
	const pathname = usePathname();
	const router = useRouter();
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
				showMiniPlayer={pathname === "/" || pathname === "/read"}
				onClose={() => router.replace("/")}
			/>
		</Suspense>
	);
}
