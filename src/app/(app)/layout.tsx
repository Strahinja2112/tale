"use client";

import { Button } from "@/components/ui/button";
import { AppShellContext } from "@/features/library/app-shell-context";
import {
	Add01Icon,
	BookHeadphonesIcon,
	BookOpen01Icon,
	Moon02Icon,
	Search01Icon,
	Sun02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type PropsWithChildren } from "react";

export default function AppLayout({ children }: PropsWithChildren) {
	const { resolvedTheme, setTheme } = useTheme();
	const pathname = usePathname();
	const fileInput = useRef<HTMLInputElement>(null);
	const [searchOpen, setSearchOpen] = useState(false);

	return (
		<AppShellContext.Provider value={{ fileInput, searchOpen, setSearchOpen }}>
			<div className="flex flex-1 flex-col pb-24 sm:pb-0">
				<div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-7 sm:px-8">
					<span
						className="flex size-10 items-center justify-center rounded-full bg-accent font-serif text-xl text-accent-foreground"
						aria-label="Tale"
					>
						SP
					</span>
					<Button
						variant="ghost"
						size="icon"
						aria-label={
							resolvedTheme === "dark"
								? "Switch to light mode"
								: "Switch to dark mode"
						}
						onPress={() =>
							setTheme(resolvedTheme === "dark" ? "light" : "dark")
						}
					>
						<HugeiconsIcon
							icon={resolvedTheme === "dark" ? Sun02Icon : Moon02Icon}
							strokeWidth={1.7}
							className="size-5"
						/>
					</Button>
				</div>
				{children}
			</div>
			<nav
				aria-label="App navigation"
				className="fixed inset-x-0 bottom-0 z-40 rounded-t-2xl bg-linear-to-b from-transparent via-background to-background px-5 pb-4 pt-3 backdrop-blur-[2px] sm:hidden"
			>
				<div className="mx-auto flex max-w-sm items-center justify-around">
					<Link
						href="/"
						onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
						aria-current={pathname === "/" ? "page" : undefined}
						className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-4 text-sm font-medium text-primary transition-colors hover:bg-accent/70 focus-visible:outline-2 focus-visible:outline-ring"
					>
						<HugeiconsIcon
							icon={BookOpen01Icon}
							strokeWidth={1.7}
							className="size-5"
						/>
						Read
					</Link>
					<button
						type="button"
						disabled
						aria-label="Listen, audio books coming soon"
						className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-4 text-sm font-medium text-muted-foreground opacity-60"
					>
						<HugeiconsIcon
							icon={BookHeadphonesIcon}
							strokeWidth={1.7}
							className="size-5"
						/>
						Listen
					</button>
					<button
						type="button"
						onClick={() => fileInput.current?.click()}
						className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
					>
						<HugeiconsIcon
							icon={Add01Icon}
							strokeWidth={1.7}
							className="size-5"
						/>
						Add book
					</button>
					<button
						type="button"
						onClick={() => setSearchOpen((open) => !open)}
						aria-expanded={searchOpen}
						className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
					>
						<HugeiconsIcon
							icon={Search01Icon}
							strokeWidth={1.7}
							className="size-5"
						/>
						Search
					</button>
				</div>
			</nav>
		</AppShellContext.Provider>
	);
}
