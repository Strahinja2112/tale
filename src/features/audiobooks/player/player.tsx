"use client";

import { ChapterSidebar } from "@/components/chapter-sidebar";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import BookCover from "@/features/library/components/book-cover";
import { refreshShelf } from "@/features/library/shelf-updates";
import {
	usePlaybackSession,
	type StopPlayback,
} from "@/hooks/use-playback-session";
import { audioChapterTimeline } from "@/lib/audio-metadata";
import type { StoredAudiobook } from "@/lib/storage/audiobooks";
import { timeLabel } from "@/lib/utils";
import { BookOpen01Icon, MinusIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { motion, useDragControls, useReducedMotion } from "motion/react";
import { useEffect, useState, type CSSProperties, type RefObject } from "react";
import MiniPlayer from "./mini-player";
import NightTimerButton from "./night-timer-button";
import PlaybackIcon from "./playback-icon";
import PlaybackSpeedButton from "./playback-speed-button";
import PlayerSettingsButton, {
	type ProgressView,
} from "./player-settings-button";
import SkipIcon from "./skip-icon";

const progressViewKey = "tale-player-progress-view";

export default function AudiobookPlayer({
	book,
	stopPlaybackRef,
	expanded,
	showMiniPlayer,
	onClose,
}: {
	book: StoredAudiobook;
	stopPlaybackRef: RefObject<StopPlayback | null>;
	expanded: boolean;
	showMiniPlayer: boolean;
	onClose: () => void;
}) {
	const {
		audioProps,
		chapterList,
		duration,
		position,
		skipSeconds,
		playing,
		rate,
		sleepUntil,
		timerNow,
		error,
		seek,
		toggle,
		changeRate,
		persistPosition,
		startSleepTimer,
		cancelSleepTimer,
	} = usePlaybackSession(book, stopPlaybackRef);
	const [sleepMinutes, setSleepMinutes] = useState(30);
	const [chaptersOpen, setChaptersOpen] = useState(false);
	const [progressView, setProgressView] = useState<ProgressView>(() => {
		try {
			return localStorage.getItem(progressViewKey) === "chapter"
				? "chapter"
				: "book";
		} catch {
			return "book";
		}
	});
	const [coverGlow, setCoverGlow] = useState("");
	const reducedMotion = useReducedMotion();
	const dragControls = useDragControls();
	const timeline = audioChapterTimeline(chapterList, position, duration);
	const chapter = timeline.title;
	const chapterDuration = timeline.end - timeline.start;
	const chapterPosition = Math.max(
		0,
		Math.min(position - timeline.start, chapterDuration),
	);
	const showChapterProgress =
		progressView === "chapter" && chapterList.length > 0;
	const progressDuration = showChapterProgress ? chapterDuration : duration;
	const progressPosition = showChapterProgress ? chapterPosition : position;

	function changeProgressView(view: ProgressView) {
		setProgressView(view);
		try {
			localStorage.setItem(progressViewKey, view);
		} catch {
			// Keep the setting for this session when storage is unavailable.
		}
	}

	function seekProgress(value: number) {
		if (!showChapterProgress) {
			seek(value);
			return;
		}

		// Keep a drag to the end from switching the slider to the next chapter.
		const end =
			timeline.end < duration
				? Math.max(timeline.start, timeline.end - 0.001)
				: timeline.end;
		seek(Math.min(timeline.start + value, end));
	}

	useEffect(() => {
		if (!book.cover) return;
		const url = URL.createObjectURL(book.cover);
		const image = new Image();
		image.onload = () => {
			const canvas = document.createElement("canvas");
			canvas.width = canvas.height = 1;
			const context = canvas.getContext("2d");
			if (!context) return;
			context.drawImage(image, 0, 0, 1, 1);
			const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
			setCoverGlow(`rgb(${r} ${g} ${b})`);
			URL.revokeObjectURL(url);
		};
		image.onerror = () => URL.revokeObjectURL(url);
		image.src = url;
		return () => URL.revokeObjectURL(url);
	}, [book.cover]);

	function collapse() {
		setChaptersOpen(false);
		void persistPosition()?.then(() => {
			refreshShelf("listen");
		});
		onClose();
	}

	const fullPlayer = (
		<motion.section
			aria-label={`Listening to ${book.title}`}
			className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-card text-card-foreground dark:[background-image:var(--cover-glow)]"
			drag="y"
			dragControls={dragControls}
			dragListener={false}
			dragConstraints={{ top: 0, bottom: 0 }}
			dragElastic={{ top: 0, bottom: reducedMotion ? 0 : 0.55 }}
			dragMomentum={false}
			onDragEnd={(_, { offset, velocity }) => {
				if (offset.y >= 80 || (offset.y >= 24 && velocity.y >= 600)) collapse();
			}}
			style={
				{
					"--cover-glow": coverGlow
						? `radial-gradient(ellipse at 50% 28%, color-mix(in srgb, ${coverGlow} 42%, transparent), transparent 65%)`
						: undefined,
				} as CSSProperties
			}
		>
			{/* <PlayerHeader
				book={book}
				onClose={collapse}
				onPointerDown={(event) => {
					if (event.pointerType === "mouse" || !event.isPrimary) return;
					if (event.target instanceof Element && event.target.closest("button"))
						return;
					dragControls.start(event);
				}}
			/> */}
			<main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto px-6 py-5 sm:gap-6 sm:py-8">
				<motion.div
					initial={{
						opacity: 0,
						transform: reducedMotion ? "translateY(0px)" : "translateY(12px)",
					}}
					animate={{ opacity: 1, transform: "translateY(0px)" }}
					transition={{
						duration: reducedMotion ? 0.15 : 0.6,
						delay: reducedMotion ? 0 : 0.12,
						ease: [0.23, 1, 0.32, 1],
					}}
					className="w-[min(82vw,30rem)] shrink-0 overflow-hidden rounded-xl shadow-2xl shadow-black/35 ring-1 ring-border/50"
				>
					<BookCover book={book} square />
				</motion.div>
				<motion.div
					initial={{
						opacity: 0,
						transform: reducedMotion ? "translateY(0px)" : "translateY(12px)",
					}}
					animate={{ opacity: 1, transform: "translateY(0px)" }}
					transition={{
						duration: reducedMotion ? 0.15 : 0.6,
						delay: reducedMotion ? 0 : 0.2,
						ease: [0.23, 1, 0.32, 1],
					}}
					className="max-w-xl text-center my-5"
				>
					<h2 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
						{book.title}
					</h2>
					<p className="mt-5 tabular-nums text-muted-foreground">
						{chapter
							? `${chapter} ${progressView === "book" ? timeLabel(chapterPosition) + "/" + timeLabel(chapterDuration) : ""}`
							: book.author}
					</p>
				</motion.div>
				<motion.div
					initial={{
						opacity: 0,
						transform: reducedMotion ? "translateY(0px)" : "translateY(12px)",
					}}
					animate={{ opacity: 1, transform: "translateY(0px)" }}
					transition={{
						duration: reducedMotion ? 0.15 : 0.6,
						delay: reducedMotion ? 0 : 0.28,
						ease: [0.23, 1, 0.32, 1],
					}}
					className="w-full max-w-2xl px-1"
				>
					<div>
						<Slider
							minValue={0}
							maxValue={progressDuration || 1}
							step={
								showChapterProgress ? Math.min(1, progressDuration || 1) : 1
							}
							value={progressPosition}
							isDisabled={!progressDuration}
							aria-label={
								showChapterProgress
									? "Chapter playback position"
									: "Playback position"
							}
							onChange={seekProgress}
						/>
						<div
							className="mt-2 flex justify-between text-xs tabular-nums text-muted-foreground"
							aria-live="polite"
						>
							<span>{timeLabel(progressPosition)}</span>
							<span>
								{timeLabel(
									Math.max(0, progressDuration - progressPosition) / rate,
								)}{" "}
								left
							</span>
							<span>{timeLabel(progressDuration)}</span>
						</div>
					</div>
					<div className="flex items-center justify-center gap-5 py-4 pt-12">
						<Button
							variant="ghost"
							size="sm"
							className="size-18 flex-col gap-1 px-1 text-muted-foreground"
							aria-label={`Back ${skipSeconds} seconds`}
							isDisabled={!duration}
							onPress={() => seek(position - skipSeconds)}
						>
							<SkipIcon
								seconds={skipSeconds}
								direction="back"
								className="size-9"
							/>
						</Button>
						<Button
							variant="ghost"
							size="sm"
							className="size-20 rounded-2xl border-border bg-muted text-foreground hover:border-primary dark:border-transparent dark:shadow-lg dark:hover:bg-muted/80"
							aria-label={playing ? "Pause" : "Play"}
							isDisabled={!duration}
							onPress={() => void toggle()}
						>
							<PlaybackIcon playing={playing} className="size-9" />
						</Button>
						<Button
							variant="ghost"
							size="sm"
							className="size-18 flex-col gap-1 px-1 text-muted-foreground"
							aria-label={`Forward ${skipSeconds} seconds`}
							isDisabled={!duration}
							onPress={() => seek(position + skipSeconds)}
						>
							<SkipIcon
								seconds={skipSeconds}
								direction="forward"
								className="size-9"
							/>
						</Button>
					</div>
				</motion.div>
				{error && (
					<p
						role="alert"
						className="max-w-lg text-center text-sm text-destructive"
					>
						{error}
					</p>
				)}
			</main>
			<motion.footer
				initial={{
					opacity: 0,
					transform: reducedMotion ? "translateY(0px)" : "translateY(12px)",
				}}
				animate={{ opacity: 1, transform: "translateY(0px)" }}
				transition={{
					duration: reducedMotion ? 0.15 : 0.2,
					ease: [0.23, 1, 0.32, 1],
				}}
				className="z-20 w-full shrink-0 px-4 py-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
			>
				<motion.div
					initial={{
						opacity: 0,
						transform: reducedMotion ? "translateY(0px)" : "translateY(12px)",
					}}
					animate={{ opacity: 1, transform: "translateY(0px)" }}
					transition={{
						duration: reducedMotion ? 0.15 : 0.6,
						delay: reducedMotion ? 0 : 0.36,
						ease: [0.23, 1, 0.32, 1],
					}}
					className="grid grid-cols-4"
				>
					<PlaybackSpeedButton rate={rate} onRateChange={changeRate} />
					<NightTimerButton
						minutes={sleepMinutes}
						onMinutesChange={setSleepMinutes}
						sleepUntil={sleepUntil}
						timerNow={timerNow}
						onStart={startSleepTimer}
						onCancel={cancelSleepTimer}
					/>
					<Button
						variant="ghost"
						size="sm"
						className="h-14 flex-col gap-1 px-1"
						aria-label="Chapters"
						isDisabled={!duration || chapterList.length === 0}
						onPress={() => setChaptersOpen(true)}
					>
						<HugeiconsIcon icon={BookOpen01Icon} className="size-5" />
						<span className="text-xs">Chapters</span>
					</Button>
					<PlayerSettingsButton
						progressView={progressView}
						onProgressViewChange={changeProgressView}
					/>
				</motion.div>
			</motion.footer>
			<ChapterSidebar
				open={chaptersOpen}
				onOpenChange={setChaptersOpen}
				chapters={chapterList.map(({ title, start }, index) => ({
					id: `${start}-${index}`,
					label: title || `Chapter ${index + 1}`,
					detail: timeLabel(start),
				}))}
				activeIndex={timeline.index}
				onSelect={(index) => seek(chapterList[index].start)}
			/>
		</motion.section>
	);

	return (
		<>
			<audio {...audioProps} />
			{expanded && fullPlayer}
			{showMiniPlayer && (
				<MiniPlayer
					book={book}
					chapter={chapter}
					elapsed={timeLabel(position, true)}
					playing={playing}
					position={position}
					duration={duration}
					skipSeconds={skipSeconds}
					onToggle={() => void toggle()}
					onSkip={(seconds) => seek(position + seconds)}
				/>
			)}
		</>
	);
}
