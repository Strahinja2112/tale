"use client";

import { BookLoader } from "@/components/book-loader";
import { Button } from "@/components/ui/button";
import BookCover from "@/features/library/components/book-cover";
import {
  getAudioProgress,
  saveAudioProgress,
  type StoredAudiobook,
} from "@/lib/storage/audiobooks";
import {
  ArrowLeft01Icon,
  GoBackward15SecIcon,
  GoForward15SecIcon,
  PauseIcon,
  PlayIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

function timeLabel(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00";
  const whole = Math.floor(seconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = String(whole % 60).padStart(2, "0");
  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}`
    : `${minutes}:${rest}`;
}

export default function AudiobookPlayer({
  book,
  onClose,
}: {
  book: StoredAudiobook;
  onClose: () => void;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const resumeAt = useRef(0);
  const durationRef = useRef(0);
  const ready = useRef(false);
  const lastSavedAt = useRef(0);
  const saveQueue = useRef(Promise.resolve());
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [rate, setRate] = useState(1);
  const [error, setError] = useState("");
  const reducedMotion = useReducedMotion();

  const save = useCallback(
    (seconds: number) => {
      saveQueue.current = saveQueue.current
        .catch(() => {})
        .then(() => saveAudioProgress(book.id, seconds, durationRef.current))
        .catch(() => setError("Could not save listening progress."));
    },
    [book.id],
  );

  useEffect(() => {
    const element = audio.current;
    if (!element) return;
    let cancelled = false;
    const url = URL.createObjectURL(book.file);
    void getAudioProgress(book.id)
      .catch(() => {
        setError("Could not load saved position.");
        return 0;
      })
      .then((seconds) => {
        if (cancelled) return;
        resumeAt.current = seconds;
        element.src = url;
        element.load();
      });
    return () => {
      cancelled = true;
      if (ready.current) save(element.currentTime);
      element.pause();
      element.removeAttribute("src");
      element.load();
      URL.revokeObjectURL(url);
    };
  }, [book, save]);

  function seek(seconds: number) {
    const element = audio.current;
    if (!element || !Number.isFinite(duration)) return;
    element.currentTime = Math.max(0, Math.min(duration, seconds));
    setPosition(element.currentTime);
    save(element.currentTime);
  }

  async function toggle() {
    const element = audio.current;
    if (!element) return;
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

  return (
    <section
      aria-label={`Listening to ${book.title}`}
      className="fixed inset-0 z-50 flex flex-col bg-card text-card-foreground"
    >
      <motion.header
        initial={{
          opacity: 0,
          transform: reducedMotion ? "translateY(0px)" : "translateY(-12px)",
        }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{
          duration: reducedMotion ? 0.15 : 0.2,
          ease: [0.23, 1, 0.32, 1],
        }}
        className="z-20 flex shrink-0 items-center gap-2 border-b border-border bg-card/95 px-3 py-2"
      >
        <Button
          variant="ghost"
          size="icon"
          onPress={onClose}
          aria-label="Back to audiobooks"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} className="size-5" />
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-serif text-xl font-semibold">
            {book.title}
            {book.author ? ` - ${book.author}` : ""}
          </h1>
        </div>
      </motion.header>
      {!loaded && !error && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-card">
          <BookLoader label="Opening audiobook…" />
        </div>
      )}
      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 overflow-y-auto px-6 py-8">
        <div className="w-48 shrink-0 sm:w-64">
          <BookCover book={book} square />
        </div>
        <p className="max-w-lg text-center font-serif text-2xl">{book.title}</p>
        <audio
          ref={audio}
          preload="metadata"
          onLoadedMetadata={(event) => {
            const element = event.currentTarget;
            const length = Number.isFinite(element.duration)
              ? element.duration
              : 0;
            setDuration(length);
            durationRef.current = length;
            element.currentTime = Math.min(
              resumeAt.current,
              Math.max(0, length - 1),
            );
            setPosition(element.currentTime);
            ready.current = true;
            setLoaded(true);
          }}
          onTimeUpdate={(event) => {
            const seconds = event.currentTarget.currentTime;
            setPosition(seconds);
            if (ready.current && Date.now() - lastSavedAt.current >= 5000) {
              lastSavedAt.current = Date.now();
              save(seconds);
            }
          }}
          onPlay={() => setPlaying(true)}
          onPause={(event) => {
            setPlaying(false);
            if (ready.current) save(event.currentTarget.currentTime);
          }}
          onEnded={() => {
            if (audio.current) audio.current.currentTime = 0;
            setPosition(0);
            save(0);
          }}
          onError={() =>
            setError("This browser could not play this audio file.")
          }
        />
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
        className="z-20 shrink-0 bg-card/95 px-4 py-2"
      >
        <div className="flex items-center gap-3 pb-2">
          <input
            type="range"
            min="0"
            max={duration || 0}
            step="1"
            value={position}
            disabled={!duration}
            aria-label="Playback position"
            onChange={(event) => seek(Number(event.target.value))}
            className="min-w-0 flex-1 cursor-pointer accent-primary disabled:cursor-default"
          />
          <div
            className="flex shrink-0 gap-2 text-xs tabular-nums text-muted-foreground"
            aria-live="polite"
          >
            <span>{timeLabel(position)}</span>
            <span>/</span>
            <span>{timeLabel(duration)}</span>
          </div>
        </div>
        <div className="grid grid-cols-4 border-t border-border pt-2">
          <Button
            variant="ghost"
            size="sm"
            className="h-14 flex-col gap-1 px-1"
            aria-label="Back 15 seconds"
            isDisabled={!duration}
            onPress={() => seek((audio.current?.currentTime ?? 0) - 15)}
          >
            <HugeiconsIcon icon={GoBackward15SecIcon} className="size-5" />
            <span className="text-xs">Back</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-14 flex-col gap-1 px-1"
            aria-label={playing ? "Pause" : "Play"}
            isDisabled={!duration}
            onPress={() => void toggle()}
          >
            <HugeiconsIcon
              icon={playing ? PauseIcon : PlayIcon}
              className="size-5"
            />
            <span className="text-xs">{playing ? "Pause" : "Play"}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-14 flex-col gap-1 px-1"
            aria-label="Forward 15 seconds"
            isDisabled={!duration}
            onPress={() => seek((audio.current?.currentTime ?? 0) + 15)}
          >
            <HugeiconsIcon icon={GoForward15SecIcon} className="size-5" />
            <span className="text-xs">Forward</span>
          </Button>
          <label className="flex h-14 flex-col items-center justify-center gap-1 text-xs">
            <span>Speed</span>
            <select
              value={rate}
              aria-label="Playback speed"
              onChange={(event) => {
                const speed = Number(event.target.value);
                setRate(speed);
                if (audio.current) audio.current.playbackRate = speed;
              }}
              className="rounded-lg border border-border bg-background px-1 py-0.5 text-xs"
            >
              {[0.75, 1, 1.25, 1.5, 2].map((speed) => (
                <option key={speed} value={speed}>
                  {speed}×
                </option>
              ))}
            </select>
          </label>
        </div>
      </motion.footer>
    </section>
  );
}
