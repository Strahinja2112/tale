"use client";

import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { refreshShelf } from "@/features/library/shelf-updates";
import { useAppShell } from "@/hooks/use-app-shell";
import { readAudioMetadata, readAudiobookFolder } from "@/lib/audio-metadata";
import { readEpubMetadata } from "@/lib/epub-metadata";
import { addAudiobook } from "@/lib/storage/audiobooks";
import { addBook } from "@/lib/storage/books";
import { linkFile } from "@/lib/storage/linked-file";
import {
	Add01Icon,
	FileAddIcon,
	FolderAddIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

const ebookTypes = {
	"application/epub+zip": [".epub"],
	"application/pdf": [".pdf"],
};

const audiobookTypes = {
	"audio/mpeg": [".mp3"],
	"audio/mp4": [".m4a", ".m4b"],
};

type FilePickerWindow = Window & {
	showDirectoryPicker?: (options: {
		startIn?: FileSystemDirectoryHandle;
	}) => Promise<FileSystemDirectoryHandle>;
	showOpenFilePicker?: (options: {
		startIn?: FileSystemDirectoryHandle;
		excludeAcceptAllOption: boolean;
		types: { accept: Record<string, string[]> }[];
	}) => Promise<FileSystemFileHandle[]>;
};

export default function AddBookButton({
	shelf,
	mobile = false,
}: {
	shelf: "listen" | "read";
	mobile?: boolean;
}) {
	const { defaultFolder } = useAppShell();
	const router = useRouter();
	const [busy, setBusy] = useState(false);
	const isListenShelf = shelf === "listen";
	const accepted = isListenShelf ? audiobookTypes : ebookTypes;
	const extensions = Object.values(accepted).flat();

	function finishImport(
		message: string,
		toastId: string | number,
		route: string,
	) {
		toast.success(message, { id: toastId });
		refreshShelf(shelf);
		void navigator.storage?.persist?.().catch(() => {});
		router.push(route);
	}

	async function importFolder(directory: FileSystemDirectoryHandle) {
		setBusy(true);
		const toastId = toast.loading("Reading audiobook tracks…");
		try {
			const { title, tracks } = await readAudiobookFolder(directory);
			const metadata = await tracks[0].file.handle
				.getFile()
				.then(readAudioMetadata)
				.catch(() => undefined);
			toast.loading("Saving audiobook to your library…", { id: toastId });
			await addAudiobook(tracks, { ...metadata, title }, directory);
			finishImport(`Added ${title}.`, toastId, "/");
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: "Could not import this folder.",
				{ id: toastId },
			);
		} finally {
			setBusy(false);
		}
	}

	async function importFile(handle: FileSystemFileHandle) {
		setBusy(true);
		const toastId = toast.loading(`Preparing ${handle.name}…`);
		try {
			const file = await handle.getFile();
			const linked = linkFile(handle, file);
			const format = file.name
				.toLowerCase()
				.match(/\.(epub|pdf|mp3|m4a|m4b)$/)?.[1];
			if (!format || !file.size || !extensions.includes(`.${format}`)) {
				throw new Error(
					isListenShelf
						? "Choose a nonempty MP3, M4A, or M4B file."
						: "Choose a nonempty EPUB or PDF file.",
				);
			}

			if (format === "epub") {
				toast.loading("Checking EPUB file…", { id: toastId });
				const signature = new Uint8Array(await file.slice(0, 4).arrayBuffer());
				if (
					signature[0] !== 0x50 ||
					signature[1] !== 0x4b ||
					signature[2] !== 0x03 ||
					signature[3] !== 0x04
				)
					throw new Error("This file is not a valid EPUB archive.");
				toast.loading("Reading book details…", { id: toastId });
				const metadata = await readEpubMetadata(file);
				toast.loading("Saving book to your library…", { id: toastId });
				await addBook(
					linked,
					metadata.title || file.name.replace(/\.epub$/i, ""),
					metadata.author,
					metadata.cover,
				);
			} else if (format === "pdf") {
				toast.loading("Checking PDF file…", { id: toastId });
				const signature = new TextDecoder().decode(
					await file.slice(0, 5).arrayBuffer(),
				);
				if (signature !== "%PDF-")
					throw new Error("This file is not a valid PDF.");
				toast.loading("Saving book to your library…", { id: toastId });
				await addBook(
					linked,
					file.name.replace(/\.pdf$/i, ""),
					undefined,
					null,
					"pdf",
				);
			} else {
				toast.loading("Reading audiobook details and cover…", { id: toastId });
				const metadata = await readAudioMetadata(file).catch(() => undefined);
				toast.loading("Saving audiobook to your library…", { id: toastId });
				await addAudiobook(linked, metadata);
			}
			finishImport(
				`Added ${file.name}.`,
				toastId,
				isListenShelf ? "/" : "/read",
			);
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Could not import this file.",
				{ id: toastId },
			);
		} finally {
			setBusy(false);
		}
	}

	function pickerError(error: unknown) {
		if (error instanceof DOMException && error.name === "AbortError") return;
		toast.error("Could not open picker for linking.");
	}

	function openPicker() {
		if (busy) return;
		const picker = (window as FilePickerWindow).showOpenFilePicker;
		if (!picker) {
			toast.error("This browser cannot link local files.");
			return;
		}
		void picker
			.call(window, {
				startIn: defaultFolder ?? undefined,
				excludeAcceptAllOption: true,
				types: [{ accept: accepted }],
			})
			.then(async ([handle]) => {
				if (handle) await importFile(handle);
			})
			.catch(pickerError);
	}

	function openFolderPicker() {
		if (busy) return;
		const picker = (window as FilePickerWindow).showDirectoryPicker;
		if (!picker) {
			toast.error("This browser cannot link local folders.");
			return;
		}
		void picker
			.call(window, { startIn: defaultFolder ?? undefined })
			.then(importFolder)
			.catch(pickerError);
	}

	const addButton = (
		<Button
			variant={mobile ? "ghost" : "default"}
			size={mobile ? "sm" : "default"}
			className={
				mobile
					? "min-h-14 flex-col gap-1 rounded-xl px-4 text-muted-foreground"
					: undefined
			}
			isDisabled={busy}
			aria-label={isListenShelf ? "Add audiobook" : "Add ebook"}
			onPress={isListenShelf ? undefined : openPicker}
		>
			{mobile && (
				<HugeiconsIcon icon={Add01Icon} strokeWidth={1.7} className="size-5" />
			)}
			{busy ? "Adding…" : "Add"}
		</Button>
	);

	return isListenShelf ? (
		<DropdownMenuTrigger>
			{addButton}
			<DropdownMenu
				aria-label="Add to library"
				placement={"bottom"}
				className={
					"[&_[role=menu]]:grid [&_[role=menu]]:grid-cols-2 bg-background/80! backdrop-blur-xs"
				}
			>
				<DropdownMenuItem
					className={"min-h-14 flex-col justify-center gap-2"}
					textValue="Audiobook file"
					onAction={openPicker}
				>
					<HugeiconsIcon
						icon={FileAddIcon}
						strokeWidth={1.7}
						className="size-5"
					/>
					File
				</DropdownMenuItem>
				<DropdownMenuItem
					className={"min-h-14 flex-col justify-center gap-2"}
					textValue="Audiobook folder"
					onAction={openFolderPicker}
				>
					<HugeiconsIcon
						icon={FolderAddIcon}
						strokeWidth={1.7}
						className="size-5"
					/>
					Folder
				</DropdownMenuItem>
			</DropdownMenu>
		</DropdownMenuTrigger>
	) : (
		addButton
	);
}
