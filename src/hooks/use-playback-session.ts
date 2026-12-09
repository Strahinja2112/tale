import { useAudiobookSkipSeconds } from "@/hooks/use-audiobook-skip";
import { readAudioChapters } from "@/lib/audio-metadata";
import {
	getAudioProgress,
	saveAudioProgress,
	type StoredAudiobook,
} from "@/lib/storage/audiobooks";
import {
	readPlaybackSession,
	writePlaybackSession,
} from "@/lib/storage/playback-session";
import {
	useCallback,
	useEffect,
	useEffectEvent,
	useMemo,
	useRef,
	useState,
	type ComponentPropsWithRef,
	type RefObject,
} from "react";

export type StopPlayback = (id: string) => Promise<void> | undefined;

export function usePlaybackSession(
	book: StoredAudiobook,
	stopPlaybackRef: RefObject<StopPlayback | null>,
) {
	const skipSeconds = useAudiobookSkipSeconds();
	const audio = useRef<HTMLAudioElement>(null);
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
	const [sleepUntil, setSleepUntil] = useState<number | null>(null);
	const [timerNow, setTimerNow] = useState(() => Date.now());
	const [error, setError] = useState("");
	const chapterList = tracks
		? tracks.map(({ file, start }) => ({
				title: file.name.replace(/\.(mp3|m4a|m4b)$/i, ""),
				start,
			}))
		: chapters;

	const save = useCallback(
		(seconds: number) => {
			if (readPlaybackSession()?.id === book.id)
				writePlaybackSession({ id: book.id, seconds });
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
				if (cancelled) return;
				const session = readPlaybackSession();
				if (session?.id === book.id && session.seconds !== undefined)
					seconds = session.seconds;
				if (seconds === null) return;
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
		function persist() {
			const element = audio.current;
			if (ready.current && element) save(currentPosition(element));
		}
		function onVisibilityChange() {
			if (document.visibilityState === "hidden") persist();
		}
		function onPageHide() {
			const element = audio.current;
			if (!element || !objectUrl.current) return;
			const seconds = ready.current
				? currentPosition(element)
				: (tracks?.[trackIndex.current]?.start ?? 0) + resumeAt.current;
			if (ready.current) save(seconds);
			else if (readPlaybackSession()?.id === book.id)
				writePlaybackSession({ id: book.id, seconds });
		}
		window.addEventListener("pagehide", onPageHide);
		document.addEventListener("visibilitychange", onVisibilityChange);
		return () => {
			window.removeEventListener("pagehide", onPageHide);
			document.removeEventListener("visibilitychange", onVisibilityChange);
		};
	}, [book.id, currentPosition, save, tracks]);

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
					seek(seconds - skipSeconds);
					break;
				case "nexttrack":
				case "seekforward":
					seek(seconds + skipSeconds);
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

	const audioProps: ComponentPropsWithRef<"audio"> = {
		ref: audio,
		preload: "metadata",
		onLoadedMetadata: (event) => restore(event.currentTarget),
		onDurationChange: (event) => restore(event.currentTarget),
		onTimeUpdate: (event) => {
			if (!ready.current) return;
			const seconds = currentPosition(event.currentTarget);
			setPosition(seconds);
			if (Date.now() - lastSavedAt.current >= 5000) {
				lastSavedAt.current = Date.now();
				save(seconds);
			}
		},
		onPlay: () => setPlaying(true),
		onPause: (event) => {
			setPlaying(false);
			if (ready.current) save(currentPosition(event.currentTarget));
		},
		onEnded: () => {
			if (!ready.current) return;
			const next = tracks?.[trackIndex.current + 1];
			if (next) seek(next.start, true);
			else seek(0);
		},
		onError: () => setError("This browser could not play this audio file."),
	};

	function changeRate(speed: number) {
		setRate(speed);
		if (audio.current) audio.current.playbackRate = speed;
	}

	function persistPosition() {
		const element = audio.current;
		if (ready.current && element) return save(currentPosition(element));
	}

	function startSleepTimer(minutes: number) {
		const now = Date.now();
		setTimerNow(now);
		setSleepUntil(now + minutes * 60_000);
	}

	function cancelSleepTimer() {
		setSleepUntil(null);
	}

	return {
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
	};
}
