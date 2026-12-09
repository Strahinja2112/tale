"use client";

import { useAudiobookPlayback } from "@/hooks/use-audiobook-playback";
import { AppShellContext } from "@/providers/app-shell-context";
import AddBookButton from "@/features/library/components/add-book-button";
import SettingsDrawer from "@/features/settings/settings-drawer";
import {
	getDefaultFolder,
	setDefaultFolder,
} from "@/lib/storage/default-folder";
import { BookHeadphonesIcon, BookOpen01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type PropsWithChildren } from "react";
import { toast } from "sonner";

export default function AppLayout({ children }: PropsWithChildren) {
	const pathname = usePathname();
	const shelf = pathname === "/read" ? "read" : "listen";
	const { activeBook } = useAudiobookPlayback();
	const [defaultFolder, updateDefaultFolder] =
		useState<FileSystemDirectoryHandle | null>(null);

	useEffect(() => {
		void getDefaultFolder()
			.then(updateDefaultFolder)
			.catch(() => toast.error("Could not load default folder."));
	}, []);

	async function saveDefaultFolder(folder: FileSystemDirectoryHandle | null) {
		await setDefaultFolder(folder);
		updateDefaultFolder(folder);
	}

	return (
		<AppShellContext.Provider
			value={{
				defaultFolder,
				setDefaultFolder: saveDefaultFolder,
			}}
		>
			<div
				className={cn(
					"flex flex-1 flex-col",
					activeBook
						? "pb-[calc(9.5rem+env(safe-area-inset-bottom))] sm:pb-20"
						: "pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-0",
				)}
			>
				<div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-5 sm:px-8 sm:py-8">
					<span
						className="flex size-10 items-center justify-center rounded-full border border-border bg-accent font-serif dark:border-transparent text-xl text-accent-foreground"
						aria-label="Tale"
					>
						SP
					</span>
					<nav
						aria-label="Library"
						className="hidden items-center gap-2 sm:flex"
					>
						<Link
							href="/"
							aria-current={pathname === "/" ? "page" : undefined}
							className="rounded-lg border border-transparent px-4 py-2 text-sm font-medium hover:border-border aria-[current=page]:border-primary dark:hover:border-transparent dark:hover:bg-accent dark:aria-[current=page]:border-transparent dark:aria-[current=page]:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
						>
							Listen
						</Link>
						<Link
							href="/read"
							aria-current={pathname === "/read" ? "page" : undefined}
							className="rounded-lg border border-transparent px-4 py-2 text-sm font-medium hover:border-border aria-[current=page]:border-primary dark:hover:border-transparent dark:hover:bg-accent dark:aria-[current=page]:border-transparent dark:aria-[current=page]:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
						>
							Read
						</Link>
					</nav>
					<div className="flex items-center gap-2">
						<div className="hidden sm:block">
							<AddBookButton shelf={shelf} />
						</div>
						<SettingsDrawer />
					</div>
				</div>
				{children}
			</div>
			<nav
				aria-label="App navigation"
				className="fixed inset-x-0 bottom-0 z-40 rounded-t-2xl bg-linear-to-b from-background/50 via-background to-background px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur-[2px] sm:hidden"
			>
				<div className="mx-auto flex max-w-sm items-center justify-around">
					<Link
						href="/"
						aria-current={pathname === "/" ? "page" : undefined}
						className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-4 text-sm font-medium text-primary transition-colors hover:bg-accent/70 focus-visible:outline-2 focus-visible:outline-ring"
					>
						<HugeiconsIcon
							icon={BookHeadphonesIcon}
							strokeWidth={1.7}
							className="size-5"
						/>
						Listen
					</Link>
					<Link
						href="/read"
						onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
						aria-current={pathname === "/read" ? "page" : undefined}
						className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-4 text-sm font-medium text-primary transition-colors hover:bg-accent/70 focus-visible:outline-2 focus-visible:outline-ring"
					>
						<HugeiconsIcon
							icon={BookOpen01Icon}
							strokeWidth={1.7}
							className="size-5"
						/>
						Read
					</Link>
					{/* <button
            type="button"
            disabled
            aria-label="Listen, audio books coming soon"
            className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-4 text-sm font-medium text-muted-foreground opacity-60"
          >
            <HugeiconsIcon
              icon={ChartIcon}
              strokeWidth={1.7}
              className="size-5"
            />
            Stats
          </button> */}
					<AddBookButton shelf={shelf} mobile />
				</div>
			</nav>
		</AppShellContext.Provider>
	);
}
