import { useSyncExternalStore } from "react";

export const audiobookSkipOptions = [5, 10, 15, 30, 60] as const;
export type AudiobookSkipSeconds = (typeof audiobookSkipOptions)[number];

const defaultSkipSeconds = 15;
const storageKey = "tale-audiobook-skip-seconds";
const changeEvent = "tale-audiobook-skip-change";
let unsavedSkipSeconds: AudiobookSkipSeconds | undefined;

function parseSkipSeconds(value: string | null) {
	return audiobookSkipOptions.find((seconds) => String(seconds) === value);
}

function getSkipSeconds() {
	if (unsavedSkipSeconds !== undefined) return unsavedSkipSeconds;

	try {
		return (
			parseSkipSeconds(localStorage.getItem(storageKey)) ?? defaultSkipSeconds
		);
	} catch {
		return defaultSkipSeconds;
	}
}

function subscribe(onChange: () => void) {
	window.addEventListener(changeEvent, onChange);
	window.addEventListener("storage", onChange);
	return () => {
		window.removeEventListener(changeEvent, onChange);
		window.removeEventListener("storage", onChange);
	};
}

export function useAudiobookSkipSeconds() {
	return useSyncExternalStore<AudiobookSkipSeconds>(
		subscribe,
		getSkipSeconds,
		() => defaultSkipSeconds,
	);
}

export function setAudiobookSkipSeconds(value: string) {
	const seconds = parseSkipSeconds(value);
	if (seconds === undefined) return;

	try {
		localStorage.setItem(storageKey, value);
		unsavedSkipSeconds = undefined;
	} catch {
		unsavedSkipSeconds = seconds;
	}
	window.dispatchEvent(new Event(changeEvent));
}
