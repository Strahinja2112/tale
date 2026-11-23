"use client";

import BookCover from "@/features/library/components/book-cover";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer";
import type { StoredBook } from "@/lib/books";
import { cn } from "cn";
import { useRef, useState } from "react";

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
	const [settingsOpen, setSettingsOpen] = useState(false);
	const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const longPressed = useRef(false);

	function clearPressTimer() {
		if (pressTimer.current) clearTimeout(pressTimer.current);
		pressTimer.current = null;
	}

	return (
		<li className={continued ? "w-28 shrink-0 sm:w-32" : "min-w-0"}>
			<Drawer open={settingsOpen} onOpenChange={setSettingsOpen}>
				<button
					type="button"
					onPointerDown={() => {
						longPressed.current = false;
						pressTimer.current = setTimeout(() => {
							longPressed.current = true;
							setSettingsOpen(true);
						}, 500);
					}}
					onPointerUp={clearPressTimer}
					onPointerLeave={clearPressTimer}
					onPointerCancel={clearPressTimer}
					onContextMenu={(event) => event.preventDefault()}
					onClick={() => {
						if (longPressed.current) {
							longPressed.current = false;
							return;
						}
						onRead();
					}}
					aria-label={`${continued ? "Continue" : "Read"} ${book.title}`}
					className="group block w-full touch-manipulation rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
				>
					<BookCover book={book} compact={false} />
					<span
						className={cn(
							"mt-3 line-clamp-2 wrap-break-word leading-snug group-hover:underline",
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
				</button>
				<DrawerContent className="rounded-t-3xl px-5 pb-8 pt-2">
					<DrawerHeader className="px-0 pb-4">
						<DrawerTitle className="font-serif text-2xl">
							{book.title}
						</DrawerTitle>
						<DrawerDescription>
							{book.author || "Unknown author"}
						</DrawerDescription>
					</DrawerHeader>
					<div className="divide-y divide-border rounded-2xl border border-border">
						<p className="px-4 py-3 text-sm">
							Reading goal{" "}
							<span className="float-right text-muted-foreground">
								Coming soon
							</span>
						</p>
						<p className="px-4 py-3 text-sm">
							Book notes{" "}
							<span className="float-right text-muted-foreground">
								Coming soon
							</span>
						</p>
						<p className="px-4 py-3 text-sm">
							Audio options{" "}
							<span className="float-right text-muted-foreground">
								Coming soon
							</span>
						</p>
					</div>
					<div className="mt-5 grid grid-cols-2 gap-3">
						<button
							type="button"
							onClick={() => {
								setSettingsOpen(false);
								onRead();
							}}
							className="min-h-12 rounded-xl bg-primary px-4 font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-ring"
						>
							Read now
						</button>
						<button
							type="button"
							onClick={() => {
								setSettingsOpen(false);
								onRemove();
							}}
							className="min-h-12 rounded-xl border border-border px-4 font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
						>
							Remove book
						</button>
					</div>
				</DrawerContent>
			</Drawer>
		</li>
	);
}
