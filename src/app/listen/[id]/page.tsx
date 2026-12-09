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
	const [failure, setFailure] = useState<{
		id: string;
		message: string;
		retry?: boolean;
	}>();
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
			.catch((error: unknown) => {
				if (!cancelled)
					setFailure({
						id,
						message:
							error instanceof Error
								? error.message
								: "Could not open this audiobook.",
						retry: true,
					});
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
			{failure.retry && (
				<Button
					className="mt-4 mr-2"
					onPress={async () => {
						setFailure(undefined);
						try {
							const book = await getAudiobook(id, true);
							if (book) setActiveBook(book);
							else
								setFailure({
									id,
									message: "This audiobook is no longer in your library.",
								});
						} catch (error) {
							setFailure({
								id,
								message:
									error instanceof Error
										? error.message
										: "Could not open this audiobook.",
								retry: true,
							});
						}
					}}
				>
					Retry file access
				</Button>
			)}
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
