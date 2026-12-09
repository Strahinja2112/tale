import { linkFile } from "./storage/linked-file";

export async function readAudioMetadata(file: File) {
	const { parseBlob, selectCover } = await import("music-metadata");
	const { common } = await parseBlob(file, { duration: false });
	const picture = selectCover(common.picture);
	return {
		title: common.album?.trim() || common.title?.trim(),
		author: common.artist?.trim() || common.albumArtist?.trim(),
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

export async function readAudiobookFolder(
	directory: FileSystemDirectoryHandle,
) {
	const entries: { handle: FileSystemFileHandle; path: string }[] = [];
	async function collect(folder: FileSystemDirectoryHandle, path: string) {
		const children = folder as FileSystemDirectoryHandle & {
			values(): AsyncIterable<FileSystemHandle>;
		};
		for await (const child of children.values()) {
			const childPath = `${path}/${child.name}`;
			if (child.kind === "directory") {
				await collect(child as FileSystemDirectoryHandle, childPath);
			} else if (/\.(mp3|m4a|m4b)$/i.test(child.name)) {
				entries.push({
					handle: child as FileSystemFileHandle,
					path: childPath,
				});
			}
		}
	}
	await collect(directory, directory.name);
	const order = new Intl.Collator(undefined, { numeric: true });
	const [first, ...remaining] = entries.sort((a, b) =>
		order.compare(a.path, b.path),
	);
	if (!first)
		throw new Error("Choose a folder containing MP3, M4A, or M4B files.");

	async function readTrack({ handle, path }: (typeof entries)[number]) {
		const file = await handle.getFile();
		return {
			file: linkFile(handle, file),
			path,
			duration: await readTrackDuration(file),
		};
	}

	const firstTrack = await readTrack(first);
	const tracks: [typeof firstTrack, ...(typeof firstTrack)[]] = [firstTrack];
	for (const entry of remaining) tracks.push(await readTrack(entry));
	return { title: directory.name, tracks };
}
