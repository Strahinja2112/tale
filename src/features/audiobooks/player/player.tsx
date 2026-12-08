"use client";

import { ChapterList } from "@/components/chapter-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import { SheetContent, SheetHeader } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import BookCover from "@/features/library/components/book-cover";
import { audioChapterTimeline, readAudioChapters } from "@/lib/audio-metadata";
import {
	getAudioProgress,
	saveAudioProgress,
	type StoredAudiobook,
} from "@/lib/storage/audiobooks";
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
import {
	useCallback,
	useEffect,
	useEffectEvent,
	useMemo,
	useRef,
	useState,
	type RefObject,
} from "react";
import PlayerHeader from "./header";
import MiniPlayer from "./mini-player";
import PlaybackIcon from "./playback-icon";
import type { StopPlayback } from "./playback-provider";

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
	const audio = useRef<HTMLAudioElement>(null);
	const tickRate = useRef<number | null>(null);
	const resumeAt = useRef(0);
	const trackIndex = useRef(0);
	const objectUrl = useRef<string | null>(null);
	const resumePlayback = useRef(false);
	const tracks = useMemo(() => {
		let start = 0;
		return book.tracks?.map((track) => {
			const part = { ...track, start };
			start += track.duration;
			return part;
		});
	}, [book.tracks]);
	const lastTrack = tracks?.at(-1);
	const bookDuration = lastTrack ? lastTrack.start + lastTrack.duration : 0;
	const durationRef = useRef(0);
	const ready = useRef(false);
	const lastSavedAt = useRef(0);
	const saveQueue = useRef(Promise.resolve());
	const [duration, setDuration] = useState(0);
	const [position, setPosition] = useState(0);
	const [chapters, setChapters] = useState<
		Awaited<ReturnType<typeof readAudioChapters>>
	>([]);
	const [playing, setPlaying] = useState(false);
	const [rate, setRate] = useState(1);
	const [sleepMinutes, setSleepMinutes] = useState(30);
	const [sleepUntil, setSleepUntil] = useState<number | null>(null);
	const [timerNow, setTimerNow] = useState(() => Date.now());
	const [timerOpen, setTimerOpen] = useState(false);
	const [chaptersOpen, setChaptersOpen] = useState(false);
	const [chapterQuery, setChapterQuery] = useState("");
	const [error, setError] = useState("");
	const [coverGlow, setCoverGlow] = useState("");
	const reducedMotion = useReducedMotion();
	const dragControls = useDragControls();
	const chapterList = tracks
		? tracks.map(({ file, start }) => ({
				title: file.name.replace(/\.(mp3|m4b)$/i, ""),
				start,
			}))
		: chapters;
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

	const save = useCallback(
		(seconds: number) => {
			saveQueue.current = saveQueue.current
				.catch(() => {})
				.then(() => saveAudioProgress(book.id, seconds, durationRef.current))
				.catch(() => setError("Could not save listening progress."));
			return saveQueue.current;
		},
		[book.id],
	);

	const currentPosition = useCallback(
		(element: HTMLAudioElement) =>
			(tracks?.[trackIndex.current]?.start ?? 0) + element.currentTime,
		[tracks],
	);

	const loadTrack = useCallback(
		(index: number, seconds: number, autoplay: boolean) => {
			const element = audio.current;
			if (!element) return;
			ready.current = false;
			resumeAt.current = seconds;
			resumePlayback.current = autoplay;
			trackIndex.current = index;
			const track = tracks?.[index];
			const url = URL.createObjectURL(track?.file ?? book.file);
			if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
			objectUrl.current = url;
			element.src = url;
			element.load();
		},
		[book.file, tracks],
	);

	useEffect(() => {
		stopPlaybackRef.current = (id) => {
			if (id !== book.id) return;
			const element = audio.current;
			if (ready.current && element) void save(currentPosition(element));
			ready.current = false;
			resumePlayback.current = false;
			element?.pause();
			return saveQueue.current;
		};
		return () => {
			stopPlaybackRef.current = null;
		};
	}, [book.id, currentPosition, save, stopPlaybackRef]);

	useEffect(() => {
		if (sleepUntil === null) return;
		const tick = window.setInterval(() => setTimerNow(Date.now()), 1000);
		const timer = window.setTimeout(
			() => {
				resumePlayback.current = false;
				audio.current?.pause();
				setSleepUntil(null);
			},
			Math.max(0, sleepUntil - Date.now()),
		);
		return () => {
			window.clearInterval(tick);
			window.clearTimeout(timer);
		};
	}, [sleepUntil]);

	useEffect(() => {
		if (tracks) return;
		let cancelled = false;
		void readAudioChapters(book.file)
			.then((found) => {
				if (!cancelled) setChapters(found);
			})
			.catch(() => {
				// Playback still works when chapter metadata is unreadable.
			});
		return () => {
			cancelled = true;
		};
	}, [book.file, tracks]);

	useEffect(() => {
		const element = audio.current;
		if (!element) return;
		ready.current = false;
		let cancelled = false;
		void getAudioProgress(book.id)
			.catch(() => {
				setError("Could not load saved position.");
				return null;
			})
			.then((seconds) => {
				if (cancelled || seconds === null) return;
				const index = Math.max(
					0,
					tracks?.findLastIndex(({ start }) => start <= seconds) ?? 0,
				);
				loadTrack(index, seconds - (tracks?.[index]?.start ?? 0), false);
			});
		return () => {
			cancelled = true;
			if (ready.current) save(currentPosition(element));
			ready.current = false;
			element.pause();
			element.removeAttribute("src");
			element.load();
			if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
			objectUrl.current = null;
		};
	}, [book.id, currentPosition, loadTrack, save, tracks]);

	useEffect(() => {
		const persist = () => {
			if (document.visibilityState === "visible") return;
			const element = audio.current;
			if (ready.current && element) save(currentPosition(element));
		};
		window.addEventListener("pagehide", persist);
		document.addEventListener("visibilitychange", persist);
		return () => {
			window.removeEventListener("pagehide", persist);
			document.removeEventListener("visibilitychange", persist);
		};
	}, [currentPosition, save]);

	useEffect(() => {
		if (!navigator.mediaSession || typeof MediaMetadata === "undefined") return;
		const coverUrl = book.cover ? URL.createObjectURL(book.cover) : null;
		navigator.mediaSession.metadata = new MediaMetadata({
			title: book.title,
			artist: book.author,
			artwork: coverUrl
				? [{ src: coverUrl, type: book.cover?.type }]
				: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
		});
		return () => {
			navigator.mediaSession.metadata = null;
			if (coverUrl) URL.revokeObjectURL(coverUrl);
		};
	}, [book.title, book.author, book.cover]);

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

	function seek(seconds: number, autoplay = false) {
		const element = audio.current;
		if (!element || !duration) return;
		const target = Math.max(0, Math.min(duration, seconds));
		const index = Math.max(
			0,
			tracks?.findLastIndex(({ start }) => start <= target) ?? 0,
		);
		const offset = target - (tracks?.[index]?.start ?? 0);
		if (index !== trackIndex.current || !ready.current) {
			loadTrack(
				index,
				offset,
				autoplay ||
					resumePlayback.current ||
					(!element.paused && !element.ended),
			);
		} else {
			element.currentTime = offset;
		}
		setPosition(target);
		save(target);
	}

	async function toggle() {
		const element = audio.current;
		if (!element) return;
		if (!ready.current) {
			resumePlayback.current = !resumePlayback.current;
			return;
		}
		if (!element.paused) {
			element.pause();
			return;
		}
		try {
			await element.play();
			setError("");
		} catch {
			setError(
				"Could not start playback. Check that this browser supports the file.",
			);
		}
	}

	const handleMediaAction = useEffectEvent(
		({ action, seekTime }: MediaSessionActionDetails) => {
			const element = audio.current;
			if (!element) return;
			const seconds = ready.current ? currentPosition(element) : position;

			switch (action) {
				case "play":
					if (!ready.current) resumePlayback.current = true;
					else if (element.paused) void toggle();
					break;
				case "pause":
					resumePlayback.current = false;
					element.pause();
					break;
				case "previoustrack":
				case "seekbackward":
					seek(seconds - 15);
					break;
				case "nexttrack":
				case "seekforward":
					seek(seconds + 15);
					break;
				case "seekto":
					if (seekTime !== undefined && Number.isFinite(seekTime))
						seek(seekTime);
					break;
			}
		},
	);

	useEffect(() => {
		const session = navigator.mediaSession;
		if (!session) return;

		const actions: MediaSessionAction[] = [
			"play",
			"pause",
			"seekbackward",
			"seekforward",
			"seekto",
		];
		// Android's compact media card uses the previous and next action slots.
		if (/Android/i.test(navigator.userAgent))
			actions.push("previoustrack", "nexttrack");
		const registered = actions.filter((action) => {
			try {
				session.setActionHandler(action, (details) =>
					handleMediaAction(details),
				);
				return true;
			} catch {
				// Action availability varies by browser and device.
				return false;
			}
		});
		return () => {
			for (const action of registered) session.setActionHandler(action, null);
			session.playbackState = "none";
			session.setPositionState?.();
		};
	}, []);

	useEffect(() => {
		if (navigator.mediaSession) {
			navigator.mediaSession.playbackState = playing ? "playing" : "paused";
		}
	}, [playing]);

	useEffect(() => {
		if (!Number.isFinite(duration) || duration <= 0) return;
		navigator.mediaSession?.setPositionState?.({
			duration,
			position: Math.max(0, Math.min(position, duration)),
			playbackRate: rate,
		});
	}, [duration, position, rate]);

	function restore(element: HTMLAudioElement) {
		const length = Number.isFinite(element.duration) ? element.duration : 0;
		if (!length || ready.current) return;
		const total = bookDuration || length;
		setDuration(total);
		durationRef.current = total;
		element.currentTime = Math.min(
			resumeAt.current,
			tracks ? length : Math.max(0, length - 1),
		);
		setPosition(currentPosition(element));
		ready.current = true;
		element.playbackRate = rate;
		if (resumePlayback.current) {
			resumePlayback.current = false;
			void element.play().catch(() => setPlaying(false));
		}
	}

	const media = (
		<audio
			ref={audio}
			preload="metadata"
			onLoadedMetadata={(event) => restore(event.currentTarget)}
			onDurationChange={(event) => restore(event.currentTarget)}
			onTimeUpdate={(event) => {
				if (!ready.current) return;
				const seconds = currentPosition(event.currentTarget);
				setPosition(seconds);
				if (Date.now() - lastSavedAt.current >= 5000) {
					lastSavedAt.current = Date.now();
					save(seconds);
				}
			}}
			onPlay={() => setPlaying(true)}
			onPause={(event) => {
				setPlaying(false);
				if (ready.current) save(currentPosition(event.currentTarget));
			}}
			onEnded={() => {
				if (!ready.current) return;
				const next = tracks?.[trackIndex.current + 1];
				if (next) seek(next.start, true);
				else seek(0);
			}}
			onError={() => setError("This browser could not play this audio file.")}
		/>
	);

	function changeRate(speed: number) {
		setRate(speed);
		if (audio.current) audio.current.playbackRate = speed;
	}

	function persistPosition() {
		const element = audio.current;
		if (ready.current && element) return save(currentPosition(element));
	}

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
										if (!sleepUntil) {
											const now = Date.now();
											setTimerNow(now);
											setSleepUntil(now + sleepMinutes * 60_000);

											return;
										}

										setSleepUntil(null);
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
			{media}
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
