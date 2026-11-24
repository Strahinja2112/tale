"use client";

import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import BookCover from "@/features/library/components/book-cover";
import type { StoredBook } from "@/lib/books";
import { cn } from "cn";
import { useRef, useState } from "react";

type Props = {
	book: StoredBook;
	onRead: () => void;
	onRemove: () => void;
	onClearProgress?: () => void;
	continued?: boolean;
	progress?: number;
};

export default function BookTile({
	book,
	onRead,
	onRemove,
	onClearProgress,
	continued = false,
	progress,
}: Props) {
	const [settingsOpen, setSettingsOpen] = useState(false);
	const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const longPressed = useRef(false);

	function clearPressTimer() {
		if (pressTimer.current) clearTimeout(pressTimer.current);
		pressTimer.current = null;
	}

	return (
		<li
			className={cn(
				"select-none **:select-none",
				continued ? "w-40 shrink-0 sm:w-48 lg:w-52" : "min-w-0",
			)}
		>
			<Drawer open={settingsOpen} onOpenChange={setSettingsOpen}>
				<button
					type="button"
					onPointerDown={(event) => {
						longPressed.current = false;
						const touch = event.pointerType !== "mouse";
						pressTimer.current = setTimeout(() => {
							longPressed.current = true;
							if (touch) navigator.vibrate?.(20);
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
					className="group cursor-pointer block w-full touch-manipulation rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
				>
					<BookCover book={book} compact={false} />
					<span
						className={cn(
							"mt-3 line-clamp-1 wrap-break-word font-serif text-lg leading-snug",
						)}
					>
						{book.title}
					</span>
					<span
						className={cn(
							"mt-1 block line-clamp-1 text-sm text-muted-foreground",
						)}
					>
						{book.author || "Unknown author"}
					</span>
					{continued && progress !== undefined && (
						<div className="mt-2" aria-label={`${Math.round(progress)}% read`}>
							<div className="h-1 overflow-hidden rounded-full bg-muted">
								<div
									className="h-full bg-primary"
									style={{ width: `${progress}%` }}
								/>
							</div>
							<span className="mt-1 block text-xs tabular-nums text-muted-foreground">
								{Math.round(progress)}% read
							</span>
						</div>
					)}
				</button>
				<DrawerContent className="px-4 pb-4 pt-4">
					<DrawerHeader className="pb-3">
						<DrawerTitle className="font-serif text-xl">
							{book.title}
						</DrawerTitle>
						<DrawerDescription>
							{book.author || "Unknown author"}
						</DrawerDescription>
					</DrawerHeader>
					<div className="divide-y divide-border/70">
						<p className="flex min-h-11 items-center justify-between gap-4 py-2 text-sm">
							Reading goal
							<span className="text-muted-foreground">Coming soon</span>
						</p>
						<p className="flex min-h-11 items-center justify-between gap-4 py-2 text-sm">
							Book notes
							<span className="text-muted-foreground">Coming soon</span>
						</p>
						<p className="flex min-h-11 items-center justify-between gap-4 py-2 text-sm">
							Audio options
							<span className="text-muted-foreground">Coming soon</span>
						</p>
					</div>
					<div className="mt-3 grid grid-cols-2 gap-2">
						<Button
							className="min-h-11 rounded-lg"
							onPress={() => {
								setSettingsOpen(false);
								onRead();
							}}
						>
							Read now
						</Button>
						<Button
							variant="destructive"
							className="min-h-11 rounded-lg"
							onPress={() => {
								setSettingsOpen(false);
								onRemove();
							}}
						>
							Remove book
						</Button>
						{onClearProgress && (
							<Button
								variant="destructive"
								className="col-span-2 min-h-11 rounded-lg"
								onPress={() => {
									setSettingsOpen(false);
									onClearProgress();
								}}
							>
								Delete reading progress
							</Button>
						)}
					</div>
				</DrawerContent>
			</Drawer>
		</li>
	);
}
