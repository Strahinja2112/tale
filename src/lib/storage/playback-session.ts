const sessionKey = "tale-playback-session";

type PlaybackSession = { id: string; seconds?: number };

export function readPlaybackSession(): PlaybackSession | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey) ?? "null");
    if (typeof saved?.id !== "string") return null;
    const seconds =
      Number.isFinite(saved.seconds) && saved.seconds >= 0
        ? saved.seconds
        : undefined;
    return { id: saved.id, seconds };
  } catch {
    return null;
  }
}

export function writePlaybackSession(session: PlaybackSession | null) {
  try {
    if (session) sessionStorage.setItem(sessionKey, JSON.stringify(session));
    else sessionStorage.removeItem(sessionKey);
  } catch {
    // IndexedDB still saves listening progress if session storage is disabled.
  }
}
