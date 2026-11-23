"use client";

import { Button } from "@/components/ui/button";
import { Moon02Icon, Sun02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useTheme } from "next-themes";
import type { PropsWithChildren } from "react";

export default function AppLayout({ children }: PropsWithChildren) {
	const { resolvedTheme, setTheme } = useTheme();

	return (
		<>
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
					onPress={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
				>
					<HugeiconsIcon
						icon={resolvedTheme === "dark" ? Sun02Icon : Moon02Icon}
						strokeWidth={1.7}
						className="size-5"
					/>
				</Button>
			</div>
			{children}
		</>
	);
}
