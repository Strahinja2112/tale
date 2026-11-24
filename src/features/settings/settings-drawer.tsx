"use client";

import { Button } from "@/components/ui/button";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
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
						<div className="flex min-h-11 items-center justify-between gap-4 py-2">
						<span className="text-sm font-medium">Appearance</span>
						<Select
							aria-label="Theme"
							selectedKey={resolvedTheme ?? "dark"}
							onSelectionChange={(key) => key && setTheme(String(key))}
						>
							<SelectTrigger className="w-36">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem id="light">Light</SelectItem>
								<SelectItem id="dark">Dark</SelectItem>
								<SelectItem id="sepia">Paper</SelectItem>
								<SelectItem id="midnight">Midnight</SelectItem>
							</SelectContent>
						</Select>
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
