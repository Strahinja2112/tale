import { PlaybackContext } from "@/providers/playback-provider";
import { useContext } from "react";

export function useAudiobookPlayback() {
	const playback = useContext(PlaybackContext);
	if (!playback) throw new Error("Audiobook playback requires a provider.");
	return playback;
}
