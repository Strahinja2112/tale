import type { AudiobookTrack } from "@/lib/storage/audiobooks";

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
	return { index, title: chapters[index]?.title, start, end };
}

function readTrackDuration(file: File): Promise<number> {
	return new Promise((resolve, reject) => {
		const audio = new Audio();
		const url = URL.createObjectURL(file);

		function finish(duration: number) {
			clearTimeout(timeout);
			audio.onloadedmetadata = null;
			audio.onerror = null;
			audio.removeAttribute("src");
			audio.load();
			URL.revokeObjectURL(url);
			if (Number.isFinite(duration) && duration > 0) resolve(duration);
			else reject(new Error(`Could not read the length of "${file.name}".`));
		}

		const timeout = setTimeout(() => finish(0), 15_000);
		audio.preload = "metadata";
		audio.onloadedmetadata = () => finish(audio.duration);
		audio.onerror = () => finish(0);
		audio.src = url;
	});
}

export async function readAudiobookFolder(files: File[]) {
	const order = new Intl.Collator(undefined, { numeric: true });
	const [first, ...remaining] = files
		.filter((file) => /\.(mp3|m4a|m4b)$/i.test(file.name))
		.sort((a, b) => order.compare(a.webkitRelativePath, b.webkitRelativePath));
	if (!first) throw new Error("Choose a folder containing MP3, M4A, or M4B files.");

	async function readTrack(file: File): Promise<AudiobookTrack> {
		return {
			file,
			path: file.webkitRelativePath,
			duration: await readTrackDuration(file),
		};
	}

	const tracks: [AudiobookTrack, ...AudiobookTrack[]] = [
		await readTrack(first),
	];
	for (const file of remaining) tracks.push(await readTrack(file));
	return { title: first.webkitRelativePath.split("/")[0], tracks };
}
