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
	const dark = resolvedTheme === "dark";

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
					<div className="flex min-h-11 items-center justify-between gap-4 py-2">
						<span className="text-sm font-medium">Appearance</span>
						<Button
							variant="ghost"
							size="sm"
							onPress={() => setTheme(dark ? "light" : "dark")}
							aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
						>
							{dark ? "Dark" : "Light"}
						</Button>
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
