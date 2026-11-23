"use client";

import Reader from "@/components/reader";
import { Button } from "@/components/ui/button";
import { getBook, type StoredBook } from "@/lib/books";
import { useParams, useRouter } from "next/navigation";
import { Suspense, ViewTransition, useEffect, useState } from "react";

export default function Page() {
	return (
		<ViewTransition default="page">
			<Suspense
				fallback={
					<p role="status" className="p-5">
						Opening book…
					</p>
				}
			>
				<ReadPage />
			</Suspense>
		</ViewTransition>
	);
}

function ReadPage() {
	const { id } = useParams<{ id: string }>();
	const router = useRouter();
	const [book, setBook] = useState<StoredBook | null>(null);
	const [error, setError] = useState("");

	useEffect(() => {
		let cancelled = false;
		void getBook(id)
			.then((stored) => {
				if (cancelled) return;
				if (stored) setBook(stored);
				else setError("This book is no longer in your library.");
			})
			.catch(() => {
				if (!cancelled) setError("Could not open this book.");
			});
		return () => {
			cancelled = true;
		};
	}, [id]);

	if (book) {
		return <Reader book={book} onClose={() => router.push("/")} />;
	}

	return (
		<main className="p-5">
			<p role={error ? "alert" : "status"}>{error || "Opening book…"}</p>
			{error && (
				<Button onPress={() => router.push("/")} className="mt-4">
					Back to library
				</Button>
			)}
		</main>
	);
}
