"use client";

import { Button } from "@/components/ui/button";
import { useAppShell } from "@/features/library/app-shell-context";
import {
	DropdownMenu,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

const accepted = {
	"application/epub+zip": [".epub"],
	"application/pdf": [".pdf"],
	"audio/mpeg": [".mp3"],
	"audio/mp4": [".m4b"],
};

const mobileMenuItemClass = "min-h-14 flex-col justify-center gap-1";

type FilePickerWindow = Window & {
	showOpenFilePicker?: (options: {
		startIn: FileSystemDirectoryHandle;
		types: { accept: Record<string, string[]> }[];
	}) => Promise<FileSystemFileHandle[]>;
};

export default function AddBookButton({
	mobile = false,
}: {
	mobile?: boolean;
}) {
	const { defaultFolder } = useAppShell();
	const router = useRouter();
	const input = useRef<HTMLInputElement>(null);
	const folderInput = useRef<HTMLInputElement>(null);
	const [busy, setBusy] = useState(false);

	function finishImport(
		message: string,
		toastId: string | number,
		route: string,
	) {
		toast.success(message, { id: toastId });
		window.dispatchEvent(new Event("tale:library-updated"));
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
			finishImport(`Added ${title}.`, toastId, "/listen");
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
				.match(/\.(epub|pdf|mp3|m4b)$/)?.[1];
			if (!format || !file.size)
				throw new Error("Choose a nonempty EPUB, PDF, MP3, or M4B file.");

			let route: string;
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
				route = `/`;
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
				route = `/`;
			} else {
				toast.loading("Reading audiobook details and cover…", { id: toastId });
				const metadata = await readAudioMetadata(file).catch(() => undefined);
				toast.loading("Saving audiobook to your library…", { id: toastId });
				await addAudiobook(file, metadata);
				route = `/listen`;
			}
			finishImport(`Added ${file.name}.`, toastId, route);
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

	return (
		<>
			<input
				ref={input}
				type="file"
				accept=".epub,.pdf,.mp3,.m4b,application/epub+zip,application/pdf,audio/mpeg,audio/mp4"
				className="sr-only"
				aria-label="Choose book or audiobook file"
				disabled={busy}
				onChange={(event) => {
					const file = event.target.files?.[0];
					if (file) void importFile(file);
				}}
			/>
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
				<Button
					variant={mobile ? "ghost" : "default"}
					size={mobile ? "sm" : "default"}
					className={
						mobile
							? "min-h-14 flex-col gap-1 rounded-xl px-4 text-muted-foreground"
							: undefined
					}
					isDisabled={busy}
					aria-label="Add to library"
				>
					{mobile && (
						<HugeiconsIcon
							icon={Add01Icon}
							strokeWidth={1.7}
							className="size-5"
						/>
					)}
					{busy ? "Adding…" : "Add"}
				</Button>
				<DropdownMenu
					aria-label="Add to library"
					placement={mobile ? "top end" : "bottom end"}
					className={
						mobile
							? "[&_[role=menu]]:grid [&_[role=menu]]:grid-cols-2"
							: undefined
					}
				>
					<DropdownMenuItem
						className={mobile ? mobileMenuItemClass : undefined}
						textValue="Book or audiobook file"
						onAction={openPicker}
					>
						{mobile && (
							<HugeiconsIcon
								icon={FileAddIcon}
								strokeWidth={1.7}
								className="size-5"
							/>
						)}
						{mobile ? "File" : "Book or audiobook file"}
					</DropdownMenuItem>
					<DropdownMenuItem
						className={mobile ? mobileMenuItemClass : undefined}
						textValue="Audiobook folder"
						onAction={() => folderInput.current?.click()}
					>
						{mobile && (
							<HugeiconsIcon
								icon={FolderAddIcon}
								strokeWidth={1.7}
								className="size-5"
							/>
						)}
						{mobile ? "Folder" : "Audiobook folder"}
					</DropdownMenuItem>
				</DropdownMenu>
			</DropdownMenuTrigger>
		</>
	);
}
