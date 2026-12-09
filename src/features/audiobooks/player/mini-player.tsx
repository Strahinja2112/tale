"use client";

import { Button } from "@/components/ui/button";
import BookCover from "@/features/library/components/book-cover";
import type { AudiobookSkipSeconds } from "@/hooks/use-audiobook-skip";
import type { StoredAudiobook } from "@/lib/storage/audiobooks";
import { timeLabel } from "@/lib/utils";
import { BookHeadphonesIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import PlaybackIcon from "./playback-icon";
import SkipIcon from "./skip-icon";

export default function MiniPlayer({
	book,
	chapter,
	elapsed,
	playing,
	position,
	duration,
	skipSeconds,
	onToggle,
	onSkip,
}: {
	book: StoredAudiobook;
	chapter?: string;
	elapsed: string;
	playing: boolean;
	position: number;
	duration: number;
	skipSeconds: AudiobookSkipSeconds;
	onToggle: () => void;
	onSkip: (seconds: number) => void;
}) {
	const progress = duration ? Math.min(100, (position / duration) * 100) : 0;

	return (
		<section
			aria-label="Mini player"
			className="fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-sm overflow-hidden rounded-sm border bg-card/80 backdrop-blur-xs text-card-foreground shadow-lg sm:bottom-4 sm:max-w-lg"
		>
			<div className="flex min-h-13 items-center">
				<Link
					href={`/listen/${book.id}`}
					aria-label={`Expand player for ${book.title}`}
					aria-description={chapter}
					className="flex min-h-13 min-w-0 flex-1 items-center gap-2 rounded-lg p-1.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
				>
					<div className="grid size-12 shrink-0 place-items-center rounded overflow-hidden bg-muted text-muted-foreground">
						{book.cover ? (
							<BookCover book={book} square className="rounded!" />
						) : (
							<HugeiconsIcon icon={BookHeadphonesIcon} className="size-5" />
						)}
					</div>
					<div className="min-w-0 flex flex-col">
						<div className="truncate text-sm font-medium">
							{book.title} {chapter && " - " + chapter}
						</div>
						<div className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0 tabular-nums">
							{elapsed} / {timeLabel(duration)}
						</div>
					</div>
				</Link>
				<Button
					variant="ghost"
					size="icon"
					aria-label={`Back ${skipSeconds} seconds`}
					isDisabled={!duration}
					onPress={() => onSkip(-skipSeconds)}
				>
					<SkipIcon seconds={skipSeconds} direction="back" className="size-5" />
				</Button>
				<Button
					variant="ghost"
					size="icon"
					aria-label={playing ? "Pause audiobook" : "Play audiobook"}
					isDisabled={!duration}
					onPress={onToggle}
				>
					<PlaybackIcon playing={playing} className="size-5" />
				</Button>
				<Button
					variant="ghost"
					size="icon"
					aria-label={`Forward ${skipSeconds} seconds`}
					isDisabled={!duration}
					onPress={() => onSkip(skipSeconds)}
				>
					<SkipIcon
						seconds={skipSeconds}
						direction="forward"
						className="size-5"
					/>
				</Button>
			</div>
			<div
				role="progressbar"
				aria-label="Audiobook progress"
				aria-valuenow={Math.round(progress)}
				aria-valuetext={`${elapsed} elapsed`}
				className="h-0.5 bg-muted"
			>
				<div className="h-full bg-primary" style={{ width: `${progress}%` }} />
			</div>
		</section>
	);
}
