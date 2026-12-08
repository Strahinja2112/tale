"use client";

import { BookLoader } from "@/components/book-loader";
import { Button } from "@/components/ui/button";
import { useAudiobookPlayback } from "@/hooks/use-audiobook-playback";
import { getAudiobook } from "@/lib/storage/audiobooks";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

export default function Page() {
	return (
		<Suspense fallback={<ListeningLoadingScreen />}>
			<ListenPage />
		</Suspense>
	);
}

function ListenPage() {
	const { id } = useParams<{ id: string }>();
	const router = useRouter();
	const { activeBook, setActiveBook } = useAudiobookPlayback();
	const [failure, setFailure] = useState<{ id: string; message: string }>();
	const active = activeBook?.id === id;

	useEffect(() => {
		if (active) return;
		let cancelled = false;
		void getAudiobook(id)
			.then((stored) => {
				if (cancelled) return;
				if (stored) setActiveBook(stored);
				else
					setFailure({
						id,
						message: "This audiobook is no longer in your library.",
					});
			})
			.catch(() => {
				if (!cancelled)
					setFailure({ id, message: "Could not open this audiobook." });
			});
		return () => {
			cancelled = true;
		};
	}, [active, id, setActiveBook]);

	if (active) return null;
	if (failure?.id !== id) return <ListeningLoadingScreen />;

	return (
		<main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
			<p role="alert">{failure.message}</p>
			<Button className="mt-4" onPress={() => router.push("/")}>
				Back to audiobooks
			</Button>
		</main>
	);
}

function ListeningLoadingScreen() {
	return (
		<main className="grid min-h-svh place-items-center bg-background text-muted-foreground">
			<BookLoader label="Opening audiobook…" />
		</main>
	);
}
