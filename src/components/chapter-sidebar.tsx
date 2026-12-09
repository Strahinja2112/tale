"use client";

import { Input } from "@/components/ui/input";
import { SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useCallback, useState } from "react";

type Chapter = {
	id: string;
	label: string;
	detail: string;
};

export function ChapterSidebar({
	open,
	onOpenChange,
	chapters,
	activeIndex,
	onSelect,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	chapters: Chapter[];
	activeIndex: number;
	onSelect: (index: number) => void;
}) {
	const [query, setQuery] = useState("");
	const search = query.trim().toLowerCase();
	const visibleChapters = chapters
		.map((chapter, index) => ({ chapter, index }))
		.filter(({ chapter }) => chapter.label.toLowerCase().includes(search));

	function changeOpen(nextOpen: boolean) {
		if (!nextOpen) setQuery("");
		onOpenChange(nextOpen);
	}

	const revealCurrent = useCallback(
		(list: HTMLDivElement | null) => {
			if (!open || !list) return;
			const frame = requestAnimationFrame(() => {
				list
					.querySelector('[aria-current="true"]')
					?.scrollIntoView({ block: "center", behavior: "instant" });
			});
			return () => cancelAnimationFrame(frame);
		},
		[open],
	);

	return (
		<SheetContent
			isOpen={open}
			onOpenChange={changeOpen}
			showCloseButton={false}
			className="w-full max-w-lg! dark:bg-card/80 backdrop-blur-xs rounded-l-lg border-border/50"
		>
			<SheetHeader className="shrink-0 px-4 py-4">
				<SheetTitle className="sr-only">Chapters</SheetTitle>
				<div className="relative">
					<HugeiconsIcon
						icon={Search01Icon}
						aria-hidden="true"
						className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
					/>
					<Input
						type="search"
						aria-label="Search chapters"
						placeholder="Search chapters"
						value={query}
						onChange={(event) => setQuery(event.target.value)}
						className="h-9 pl-9"
					/>
				</div>
			</SheetHeader>
			<div
				ref={revealCurrent}
				className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-1"
			>
				{visibleChapters.map(({ chapter, index }) => (
					<button
						key={chapter.id}
						type="button"
						onClick={() => {
							changeOpen(false);
							onSelect(index);
						}}
						aria-current={index === activeIndex ? true : undefined}
						className="flex min-h-11 w-full items-center gap-3 rounded-md border border-transparent px-2 py-2 text-left hover:border-border focus-visible:outline-2 focus-visible:outline-ring aria-current:border-primary dark:hover:border-transparent dark:hover:bg-muted dark:aria-current:border-transparent dark:aria-current:bg-accent"
					>
						<span
							className="min-w-0 flex-1 truncate text-base font-medium"
							title={chapter.label}
						>
							{chapter.label}
						</span>
						<span className="shrink-0 tabular-nums text-muted-foreground text-xs">
							{chapter.detail}
						</span>
					</button>
				))}
				{visibleChapters.length === 0 && (
					<p className="px-3 py-6 text-sm text-muted-foreground">
						No chapters found.
					</p>
				)}
			</div>
		</SheetContent>
	);
}
