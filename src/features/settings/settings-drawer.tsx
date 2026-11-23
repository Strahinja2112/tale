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
		<Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
			<Button
				variant="ghost"
				size="icon"
				aria-label="Open settings"
				onPress={() => setOpen(true)}
			>
				<HugeiconsIcon icon={Settings02Icon} strokeWidth={1.7} className="size-5" />
			</Button>
			<DrawerContent
				className="rounded-t-3xl rounded-b-none px-5 pb-8 pt-2"
				style={{ "--drawer-inset": "0px" } as React.CSSProperties}
			>
				<DrawerHeader className="px-0 pb-5">
					<DrawerTitle className="font-serif text-2xl">Settings</DrawerTitle>
					<DrawerDescription>Make this space yours.</DrawerDescription>
				</DrawerHeader>
				<div className="divide-y divide-border rounded-2xl border border-border">
					<div className="flex min-h-16 items-center justify-between gap-4 px-4 py-3">
						<span className="text-sm font-medium">Appearance</span>
						<Button
							variant="outline"
							size="sm"
							onPress={() => setTheme(dark ? "light" : "dark")}
							aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
						>
							{dark ? "Dark" : "Light"}
						</Button>
					</div>
					<div className="flex min-h-14 items-center justify-between gap-4 px-4 py-3 text-sm">
						<span>Reading defaults</span>
						<span className="text-muted-foreground">Coming soon</span>
					</div>
					<div className="flex min-h-14 items-center justify-between gap-4 px-4 py-3 text-sm">
						<span>Storage &amp; sync</span>
						<span className="text-muted-foreground">Coming soon</span>
					</div>
				</div>
			</DrawerContent>
		</Drawer>
	);
}
