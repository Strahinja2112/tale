"use client";

import { Button } from "@/components/ui/button";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer";
import { Settings02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useTheme } from "next-themes";
import { useState } from "react";

export default function SettingsDrawer() {
	const [open, setOpen] = useState(false);
	const { resolvedTheme, setTheme } = useTheme();

	return (
		<Drawer open={open} onOpenChange={setOpen}>
			<Button
				variant="ghost"
				size="icon"
				aria-label="Open settings"
				onPress={() => setOpen(true)}
			>
				<HugeiconsIcon icon={Settings02Icon} strokeWidth={1.7} className="size-5" />
			</Button>
			<DrawerContent className="px-4 pb-5 pt-4">
				<DrawerHeader className="pb-2">
					<DrawerTitle className="text-lg font-semibold">Settings</DrawerTitle>
					<DrawerDescription className="sr-only">App settings.</DrawerDescription>
				</DrawerHeader>
				<div className="divide-y divide-border/70">
						<div className="py-3">
							<span className="text-sm font-medium">Appearance</span>
							<div
								className="mt-3 grid grid-cols-2 gap-2"
								role="group"
								aria-label="Theme"
							>
								{([
									["light", "Light", "#f9f6fb", "#764b90"],
									["dark", "Dark", "#292334", "#d8c7e3"],
									["sepia", "Paper", "#f4ead1", "#8b5730"],
									["midnight", "Midnight", "#182438", "#8ac8e0"],
								] as const).map(([value, label, background, foreground]) => (
									<Button
										key={value}
										variant="outline"
										aria-pressed={resolvedTheme === value}
										onPress={() => setTheme(value)}
										className="h-14 justify-start gap-3 rounded-xl px-3 aria-pressed:border-primary aria-pressed:ring-2 aria-pressed:ring-primary/40"
									>
										<span
											className="size-7 shrink-0 rounded-full border border-black/10"
											style={{ background, color: foreground }}
											aria-hidden="true"
										>
											<span className="flex h-full items-center justify-center font-serif text-lg leading-none">
												A
											</span>
										</span>
										{label}
									</Button>
								))}
							</div>
					</div>
					<div className="flex min-h-11 items-center justify-between gap-4 py-2 text-sm">
						<span>Reading defaults</span>
						<span className="text-muted-foreground">Coming soon</span>
					</div>
					<div className="flex min-h-11 items-center justify-between gap-4 py-2 text-sm">
						<span>Storage &amp; sync</span>
						<span className="text-muted-foreground">Coming soon</span>
					</div>
				</div>
			</DrawerContent>
		</Drawer>
	);
}
