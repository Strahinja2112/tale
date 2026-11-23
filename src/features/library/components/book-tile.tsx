"use client";

import BookCover from "@/features/library/components/book-cover";
import type { StoredBook } from "@/lib/books";
import { cn } from "cn";

export default function BookTile({
	book,
	onRead,
	onRemove,
	continued = false,
}: {
	book: StoredBook;
	onRead: () => void;
	onRemove: () => void;
	continued?: boolean;
}) {
	return (
		<li className={continued ? "w-28 shrink-0 sm:w-32" : "min-w-0"}>
			<button
				type="button"
				onClick={onRead}
				aria-label={`${continued ? "Continue" : "Read"} ${book.title}`}
				className="group block w-full rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
			>
				<BookCover book={book} compact={false} />
				<span
					className={cn(
						"mt-3 line-clamp-2 break-words leading-snug group-hover:underline",
						continued ? "text-sm font-medium" : "font-serif text-lg",
					)}
				>
					{book.title}
				</span>
				<span
					className={cn(
						"mt-1 block truncate text-muted-foreground",
						continued ? "text-xs" : "text-sm",
					)}
				>
					{book.author || "Unknown author"}
				</span>
				{!continued && (
					<span className="mt-2 block text-sm font-medium text-primary">
						Read book
					</span>
				)}
			</button>
		</li>
	);
}
