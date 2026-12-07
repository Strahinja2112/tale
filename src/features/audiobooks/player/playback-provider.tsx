"use client";

import type { StoredAudiobook } from "@/lib/storage/audiobooks";
import { usePathname, useRouter } from "next/navigation";
import {
	createContext,
	Suspense,
	useContext,
	useState,
	type Dispatch,
	type PropsWithChildren,
	type SetStateAction,
} from "react";
import AudiobookPlayer from "./player";

const PlaybackContext = createContext<{
	activeBook: StoredAudiobook | null;
	setActiveBook: Dispatch<SetStateAction<StoredAudiobook | null>>;
} | null>(null);

export function useAudiobookPlayback() {
	const playback = useContext(PlaybackContext);
	if (!playback) throw new Error("Audiobook playback requires a provider.");
	return playback;
}

export default function PlaybackProvider({ children }: PropsWithChildren) {
	const [activeBook, setActiveBook] = useState<StoredAudiobook | null>(null);

	return (
		<PlaybackContext.Provider value={{ activeBook, setActiveBook }}>
			{children}
			{activeBook && (
				<Suspense fallback={null}>
					<PlaybackHost book={activeBook} />
				</Suspense>
			)}
		</PlaybackContext.Provider>
	);
}

function PlaybackHost({ book }: { book: StoredAudiobook }) {
	const pathname = usePathname();
	const router = useRouter();

	return (
		<AudiobookPlayer
			key={book.id}
			book={book}
			expanded={pathname === `/listen/${book.id}`}
			showMiniPlayer={pathname === "/" || pathname === "/read"}
			onClose={() => router.replace("/")}
		/>
	);
}
