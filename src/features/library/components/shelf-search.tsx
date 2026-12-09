"use client";

import { Input } from "@/components/ui/input";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useState } from "react";
import Reveal from "./reveal";

export function useShelfSearch<Book extends { title: string; author?: string }>(
	books: Book[],
) {
	const [query, setQuery] = useState("");
	const [debouncedQuery, setDebouncedQuery] = useState("");

	useEffect(() => {
		const timeout = setTimeout(() => setDebouncedQuery(query), 250);
		return () => clearTimeout(timeout);
	}, [query]);

	const search = debouncedQuery.trim().toLowerCase();
	const matches = books.filter((book) =>
		`${book.title} ${book.author ?? ""}`.toLowerCase().includes(search),
	);

	return { query, setQuery, matches };
}

export function ShelfSearch({
	label,
	placeholder,
	query,
	onQueryChange,
}: {
	label: string;
	placeholder: string;
	query: string;
	onQueryChange: (query: string) => void;
}) {
	return (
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
						aria-label={label}
						placeholder={placeholder}
						value={query}
						onChange={(event) => onQueryChange(event.target.value)}
						className="h-12 pl-12"
					/>
				</div>
			</Reveal>
		</div>
	);
}
