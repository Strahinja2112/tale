"use client";

import { ChapterList } from "@/components/chapter-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import { SheetContent, SheetHeader } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import BookCover from "@/features/library/components/book-cover";
import { audioChapterTimeline } from "@/lib/audio-metadata";
import type { StoredAudiobook } from "@/lib/storage/audiobooks";
import { cn, minToH, timeLabel } from "@/lib/utils";
import {
	BookOpen01Icon,
	GoBackward15SecIcon,
	GoForward15SecIcon,
	Moon02Icon,
	Search01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { motion, useDragControls, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type RefObject } from "react";
import MiniPlayer from "./mini-player";
import PlaybackIcon from "./playback-icon";
import { usePlaybackSession, type StopPlayback } from "./use-playback-session";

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
	const tickRate = useRef<number | null>(null);
	const [sleepMinutes, setSleepMinutes] = useState(30);
	const [timerOpen, setTimerOpen] = useState(false);
	const [chaptersOpen, setChaptersOpen] = useState(false);
	const [chapterQuery, setChapterQuery] = useState("");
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
	const visibleChapters = chapterList
		.map((item, index) => ({
			item,
			index,
			label: item.title || `Chapter ${index + 1}`,
		}))
		.filter(({ label }) =>
			label.toLowerCase().includes(chapterQuery.trim().toLowerCase()),
		);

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
		setTimerOpen(false);
		void persistPosition()?.then(() => {
			window.dispatchEvent(new Event("tale:library-updated"));
		});
		onClose();
	}

	const fullPlayer = (
		<motion.section
			aria-label={`Listening to ${book.title}`}
			className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-card text-card-foreground"
			drag="y"
			dragControls={dragControls}
			dragListener={false}
			dragConstraints={{ top: 0, bottom: 0 }}
			dragElastic={{ top: 0, bottom: reducedMotion ? 0 : 0.55 }}
			dragMomentum={false}
			onDragEnd={(_, { offset, velocity }) => {
				if (offset.y >= 80 || (offset.y >= 24 && velocity.y >= 600)) collapse();
			}}
			style={{
				backgroundImage: coverGlow
					? `radial-gradient(ellipse at 50% 28%, color-mix(in srgb, ${coverGlow} 42%, transparent), transparent 65%)`
					: undefined,
			}}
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
							? `${chapter} (${timeLabel(chapterPosition)} / ${timeLabel(chapterDuration)})`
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
							maxValue={duration || 1}
							step={1}
							value={[position]}
							isDisabled={!duration}
							aria-label="Playback position"
							onChange={(values) =>
								seek(Array.isArray(values) ? values[0] : values)
							}
						/>
						<div
							className="mt-2 flex justify-between text-xs tabular-nums text-muted-foreground"
							aria-live="polite"
						>
							<span>{timeLabel(position)}</span>
							<span>
								{timeLabel(Math.max(0, duration - position) / rate)} left
							</span>
							<span>{timeLabel(duration)}</span>
						</div>
					</div>
					<div className="flex items-center justify-center gap-5 py-4 pt-12">
						<Button
							variant="ghost"
							size="sm"
							className="size-18 flex-col gap-1 px-1 text-muted-foreground"
							aria-label="Back 15 seconds"
							isDisabled={!duration}
							onPress={() => seek(position - 15)}
						>
							<HugeiconsIcon icon={GoBackward15SecIcon} className="size-9" />
						</Button>
						<Button
							variant="ghost"
							size="sm"
							className="size-20 rounded-2xl bg-muted text-foreground shadow-lg hover:bg-muted/80"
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
							aria-label="Forward 15 seconds"
							isDisabled={!duration}
							onPress={() => seek(position + 15)}
						>
							<HugeiconsIcon icon={GoForward15SecIcon} className="size-9" />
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
					className="grid grid-cols-3"
				>
					<PopoverTrigger>
						<Button
							variant="ghost"
							size="sm"
							className="h-14 flex-col gap-1 px-1"
							aria-label={`Playback speed, ${rate} times`}
						>
							<span className="flex flex-col items-center gap-1">
								<span className="font-medium">{rate.toFixed(2)}×</span>
								<span className="text-xs">Speed</span>
							</span>
						</Button>
						<Popover placement="top" className="w-80 items-center gap-3 px-5">
							<Slider
								orientation="horizontal"
								minValue={0.5}
								maxValue={3}
								step={0.05}
								value={[rate]}
								aria-label="Playback speed"
								className="w-full"
								onChange={(values) => {
									const speed = Array.isArray(values) ? values[0] : values;
									changeRate(speed);
									if (tickRate.current !== speed) {
										tickRate.current = speed;
										const context = new AudioContext();
										const oscillator = context.createOscillator();
										const gain = context.createGain();
										oscillator.frequency.value = 1100;
										gain.gain.setValueAtTime(0.035, context.currentTime);
										gain.gain.exponentialRampToValueAtTime(
											0.001,
											context.currentTime + 0.012,
										);
										oscillator.connect(gain);
										gain.connect(context.destination);
										oscillator.start();
										oscillator.stop(context.currentTime + 0.012);
										oscillator.onended = () => {
											void context.close();
										};
									}
								}}
							/>
							<div className="relative flex h-7 w-full justify-between">
								{[0.5, 1, 1.5, 2, 2.5, 3].map((speed) => (
									<div
										key={speed}
										className="absolute flex -translate-x-1/2 flex-col items-center gap-1 text-[10px] tabular-nums text-muted-foreground"
										style={{ left: `${((speed - 0.5) / 2.5) * 100}%` }}
									>
										<span className="h-2 w-px bg-border" />
										<span>{speed}×</span>
									</div>
								))}
							</div>
						</Popover>
					</PopoverTrigger>
					<PopoverTrigger isOpen={timerOpen} onOpenChange={setTimerOpen}>
						<Button
							variant="ghost"
							size="sm"
							className="h-14 flex-col gap-1 px-1"
							aria-label={sleepUntil ? "Night timer active" : "Night timer"}
						>
							<HugeiconsIcon icon={Moon02Icon} className="size-5" />
							<span className="text-xs">
								{sleepUntil ? "Timer on" : "Night timer"}
							</span>
						</Button>
						<Popover
							placement="top"
							className={cn("gap-4 px-5", sleepUntil ? "w-38" : "w-80")}
						>
							{sleepUntil === null ? (
								<>
									<Slider
										minValue={5}
										maxValue={120}
										step={5}
										value={[sleepMinutes]}
										aria-label="Minutes until playback pauses"
										valueTooltip={minToH}
										onChange={(values) =>
											setSleepMinutes(
												Array.isArray(values) ? values[0] : values,
											)
										}
									/>
									<div className="relative flex h-7 w-full justify-between">
										{[5, 30, 60, 120].map((minutes) => (
											<div
												key={minutes}
												className="absolute flex -translate-x-1/2 flex-col items-center gap-1 text-[10px] tabular-nums text-muted-foreground"
												style={{
													left: `${((minutes - 5) / 115) * 100}%`,
												}}
											>
												<span className="h-2 w-px bg-border" />
												<span>{minToH(minutes)}</span>
											</div>
										))}
									</div>
								</>
							) : (
								<motion.div
									key={sleepUntil}
									initial={{
										opacity: 0,
										transform: reducedMotion
											? "translateY(0px)"
											: "translateY(8px)",
									}}
									animate={{ opacity: 1, transform: "translateY(0px)" }}
									transition={{
										duration: reducedMotion ? 0.15 : 0.2,
										ease: [0.23, 1, 0.32, 1],
									}}
									className="flex flex-col items-center gap-1 py-1 text-center"
								>
									<span className="text-xs text-muted-foreground">
										Playback pauses in
									</span>
									<span
										role="timer"
										className="text-3xl font-medium tabular-nums"
									>
										{timeLabel(
											Math.max(0, Math.ceil((sleepUntil - timerNow) / 1000)),
										)}
									</span>
								</motion.div>
							)}
							<div className="flex justify-center">
								<Button
									className="flex-1"
									onPress={() => {
										if (sleepUntil === null) startSleepTimer(sleepMinutes);
										else cancelSleepTimer();
									}}
								>
									{!sleepUntil ? "Start timer" : "Cancel"}
								</Button>
							</div>
						</Popover>
					</PopoverTrigger>
					<Button
						variant="ghost"
						size="sm"
						className="h-14 flex-col gap-1 px-1"
						aria-label="Chapters"
						isDisabled={!duration || chapterList.length === 0}
						onPress={() => {
							setChapterQuery("");
							setChaptersOpen(true);
						}}
					>
						<HugeiconsIcon icon={BookOpen01Icon} className="size-5" />
						<span className="text-xs">Chapters</span>
					</Button>
				</motion.div>
			</motion.footer>
			<SheetContent
				isOpen={chaptersOpen}
				onOpenChange={setChaptersOpen}
				showCloseButton={false}
				className="w-full max-w-lg! bg-card/80 backdrop-blur-xs rounded-l-lg border-border/50"
			>
				<SheetHeader className="shrink-0 px-4 py-4">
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
							value={chapterQuery}
							onChange={(event) => setChapterQuery(event.target.value)}
							className="h-9 pl-9"
						/>
					</div>
				</SheetHeader>
				<ChapterList open={chaptersOpen}>
					{visibleChapters.map(({ item, index, label }) => (
						<button
							key={`${item.start}-${index}`}
							type="button"
							onClick={() => {
								setChaptersOpen(false);
								seek(item.start);
							}}
							aria-current={index === timeline.index ? true : undefined}
							className="flex min-h-11 w-full items-center gap-3 rounded border-l-2 border-transparent px-2 py-2 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring aria-[current=true]:bg-accent"
						>
							<span
								className="min-w-0 flex-1 truncate text-base font-medium"
								title={label}
							>
								{label}
							</span>
							<span className="shrink-0 tabular-nums text-muted-foreground">
								{timeLabel(item.start)}
							</span>
						</button>
					))}
					{visibleChapters.length === 0 && (
						<p className="px-3 py-6 text-sm text-muted-foreground">
							No chapters found.
						</p>
					)}
				</ChapterList>
			</SheetContent>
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
					onToggle={() => void toggle()}
					onSkip={(seconds) => seek(position + seconds)}
				/>
			)}
		</>
	);
}
