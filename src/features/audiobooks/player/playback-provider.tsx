"use client";

import type { StoredAudiobook } from "@/lib/storage/audiobooks";
import { usePathname, useRouter } from "next/navigation";
import {
	createContext,
	Suspense,
	useContext,
	useRef,
	useState,
	type Dispatch,
	type PropsWithChildren,
	type RefObject,
	type SetStateAction,
} from "react";
import type { StopPlayback } from "../../../lib/hooks/use-playback-session";
import AudiobookPlayer from "./player";

const PlaybackContext = createContext<{
	activeBook: StoredAudiobook | null;
	setActiveBook: Dispatch<SetStateAction<StoredAudiobook | null>>;
	stopActiveBook: (id: string) => Promise<void>;
} | null>(null);

export function useAudiobookPlayback() {
	const playback = useContext(PlaybackContext);
	if (!playback) throw new Error("Audiobook playback requires a provider.");
	return playback;
}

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

	return (
		<AudiobookPlayer
			key={book.id}
			book={book}
			stopPlaybackRef={stopPlaybackRef}
			expanded={pathname === `/listen/${book.id}`}
			showMiniPlayer={pathname === "/" || pathname === "/read"}
			onClose={() => router.replace("/")}
		/>
	);
}
