export async function readAudioMetadata(file: File) {
  const { parseBlob, selectCover } = await import("music-metadata");
  const { common } = await parseBlob(file, { duration: false });
  const picture = selectCover(common.picture);
  return {
    title: common.album?.trim() || common.title?.trim(),
    author: common.artist?.trim(),
    cover:
      picture?.format.startsWith("image/") && picture.data.length <= 20_000_000
        ? new Blob([new Uint8Array(picture.data)], { type: picture.format })
        : null,
  };
}

export async function readAudioChapters(file: File) {
  const { parseBlob } = await import("music-metadata");
  const { format } = await parseBlob(file, {
    duration: false,
    skipCovers: true,
    includeChapters: true,
  });
  return (format.chapters ?? [])
    .filter(
      ({ start, timeScale }) =>
        Number.isFinite(start) &&
        start >= 0 &&
        (timeScale === undefined ||
          (Number.isFinite(timeScale) && timeScale > 0)),
    )
    .map(({ title, start, timeScale }) => ({
      title: title.trim(),
      start: start / (timeScale ?? 1),
    }))
    .sort((a, b) => a.start - b.start);
}

export function audioChapterTimeline(
  chapters: { title: string; start: number }[],
  position: number,
  duration: number,
) {
  const index = chapters.findLastIndex(
    ({ start }) => start <= position && start < duration,
  );
  const start = chapters[index]?.start ?? 0;
  const end = Math.min(duration, chapters[index + 1]?.start ?? duration);
  return { title: chapters[index]?.title, start, end };
}
