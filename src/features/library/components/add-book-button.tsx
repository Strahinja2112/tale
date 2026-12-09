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
import {
	Add01Icon,
	FileAddIcon,
	FolderAddIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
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
	showOpenFilePicker?: (options: {
		startIn: FileSystemDirectoryHandle;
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
	const input = useRef<HTMLInputElement>(null);
	const folderInput = useRef<HTMLInputElement>(null);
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

	async function importFolder(files: File[]) {
		setBusy(true);
		const toastId = toast.loading("Reading audiobook tracks…");
		try {
			const { title, tracks } = await readAudiobookFolder(files);
			const metadata = await readAudioMetadata(tracks[0].file).catch(
				() => undefined,
			);
			toast.loading("Saving audiobook to your library…", { id: toastId });
			await addAudiobook(tracks, { ...metadata, title });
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
			if (folderInput.current) folderInput.current.value = "";
		}
	}

	async function importFile(file: File) {
		setBusy(true);
		const toastId = toast.loading(`Preparing ${file.name}…`);
		try {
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
					file,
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
					file,
					file.name.replace(/\.pdf$/i, ""),
					undefined,
					null,
					"pdf",
				);
			} else {
				toast.loading("Reading audiobook details and cover…", { id: toastId });
				const metadata = await readAudioMetadata(file).catch(() => undefined);
				toast.loading("Saving audiobook to your library…", { id: toastId });
				await addAudiobook(file, metadata);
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
			if (input.current) input.current.value = "";
		}
	}

	function openPicker() {
		if (busy) return;
		const picker = (window as FilePickerWindow).showOpenFilePicker;
		if (defaultFolder && picker) {
			void picker
				.call(window, {
					startIn: defaultFolder,
					excludeAcceptAllOption: true,
					types: [{ accept: accepted }],
				})
				.then(async ([handle]) => {
					if (handle) await importFile(await handle.getFile());
				})
				.catch((error: unknown) => {
					if (error instanceof DOMException && error.name === "AbortError")
						return;
					toast.error("Could not open file picker.");
				});
			return;
		}
		input.current?.click();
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

	return (
		<>
			<input
				ref={input}
				type="file"
				accept={[...extensions, ...Object.keys(accepted)].join(",")}
				className="sr-only"
				aria-label={
					isListenShelf ? "Choose audiobook file" : "Choose ebook file"
				}
				disabled={busy}
				onChange={(event) => {
					const file = event.target.files?.[0];
					if (file) void importFile(file);
				}}
			/>
			{isListenShelf ? (
				<>
					<input
						ref={(element) => {
							folderInput.current = element;
							element?.setAttribute("webkitdirectory", "");
						}}
						type="file"
						hidden
						disabled={busy}
						onChange={(event) => {
							const files = Array.from(event.target.files ?? []);
							if (files.length) void importFolder(files);
						}}
					/>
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
								onAction={() => folderInput.current?.click()}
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
				</>
			) : (
				addButton
			)}
		</>
	);
}
