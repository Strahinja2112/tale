"use client";

import { Button } from "@/components/ui/button";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer";
import { RadioGroup } from "@/components/ui/radio-group";
import { Settings02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useTheme } from "next-themes";
import { useState } from "react";
import { Radio } from "react-aria-components";

const themes = [
	{ value: "light", label: "Light", background: "#f7f4f9", page: "#ffffff", ink: "#382e42" },
	{ value: "dark", label: "Dark", background: "#25202d", page: "#302a38", ink: "#eee8f3" },
	{ value: "sepia", label: "Paper", background: "#f7f3e9", page: "#fffdf8", ink: "#3b352d" },
	{ value: "midnight", label: "Midnight", background: "#1d2028", page: "#292d37", ink: "#e4e8ed" },
] as const;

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
						<RadioGroup
							aria-label="Appearance"
							value={resolvedTheme ?? "dark"}
							onChange={setTheme}
							className="mt-3 grid grid-cols-2 gap-2"
						>
							{themes.map(({ value, label, background, page, ink }) => (
								<Radio
									key={value}
									value={value}
									className="group/radio cursor-pointer rounded-2xl border border-border bg-card p-2 outline-none transition-colors hover:border-primary/50 data-selected:border-primary data-selected:ring-1 data-selected:ring-primary focus-visible:ring-3 focus-visible:ring-ring/50"
								>
									<div
										className="flex h-18 items-center justify-center rounded-xl"
										style={{ background }}
										aria-hidden="true"
									>
										<div
											className="w-24 rounded-sm px-3 py-2 shadow-sm"
											style={{ background: page, color: ink }}
										>
											<p className="font-serif text-[10px] leading-tight">A quiet place to read</p>
											<div className="mt-2 h-px w-full bg-current opacity-20" />
											<div className="mt-1 h-px w-2/3 bg-current opacity-20" />
										</div>
									</div>
									<div className="flex items-center justify-between px-1 pt-2 text-sm font-medium">
										{label}
										<HugeiconsIcon
											icon={Tick02Icon}
											className="size-4 text-primary opacity-0 group-data-selected/radio:opacity-100"
										/>
									</div>
								</Radio>
							))}
						</RadioGroup>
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
