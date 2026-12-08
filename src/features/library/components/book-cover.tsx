"use client";

import type { BookSummary } from "@/lib/storage/books";
import { cn } from "@/lib/utils";
import { useEffect, useRef } from "react";

function CoverImage({ cover }: { cover: Blob }) {
	const image = useRef<HTMLImageElement>(null);
	useEffect(() => {
		const url = URL.createObjectURL(cover);
		if (image.current) image.current.src = url;
		return () => URL.revokeObjectURL(url);
	}, [cover]);
	return (
		// eslint-disable-next-line @next/next/no-img-element
		<img ref={image} alt="" className={cn("h-full w-full object-cover")} />
	);
}

export default function BookCover({
	book,
	compact = false,
	square = false,
	className,
}: {
	book: Pick<BookSummary, "title" | "cover">;
	compact?: boolean;
	square?: boolean;
	className?: string;
}) {
	return (
		<div
			className={cn(
				"flex w-full items-center justify-center overflow-hidden rounded-lg bg-muted text-center font-serif text-xl text-foreground",
				square ? "aspect-square" : compact ? "aspect-[3/4]" : "aspect-[2/3]",
				!book.cover && "p-4",
				className,
			)}
		>
			{book.cover ? <CoverImage cover={book.cover} /> : book.title}
		</div>
	);
}
