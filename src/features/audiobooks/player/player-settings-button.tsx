import { Button } from "@/components/ui/button";
import {
	Drawer,
	DrawerContent,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";

export type ProgressView = "book" | "chapter";

export default function PlayerSettingsButton({
	progressView,
	onProgressViewChange,
}: {
	progressView: ProgressView;
	onProgressViewChange: (view: ProgressView) => void;
}) {
	const [open, setOpen] = useState(false);

	return (
		<Drawer open={open} onOpenChange={setOpen}>
			<Button
				variant="ghost"
				size="sm"
				className="h-14 flex-col gap-1 px-1"
				aria-label="Open player settings"
				onPress={() => setOpen(true)}
			>
				<HugeiconsIcon
					icon={Settings02Icon}
					strokeWidth={1.7}
					className="size-5"
				/>
				<span className="text-xs">Settings</span>
			</Button>
			<DrawerContent className="px-4 pt-4 pb-5">
				<DrawerHeader className="pb-2">
					<DrawerTitle className="text-2xl">Player settings</DrawerTitle>
				</DrawerHeader>
				<div className="py-3">
					<span className="text-sm font-medium">Progress view</span>
					<Tabs
						selectedKey={progressView}
						onSelectionChange={(value) => {
							if (value === "book" || value === "chapter")
								onProgressViewChange(value);
						}}
						className="mt-3"
					>
						<TabsList aria-label="Progress view" className="w-full">
							<TabsTrigger id="book">Full book</TabsTrigger>
							<TabsTrigger id="chapter">Chapter</TabsTrigger>
						</TabsList>
						<TabsContent id="book" className="text-muted-foreground">
							Scrub anywhere in the audiobook.
						</TabsContent>
						<TabsContent id="chapter" className="text-muted-foreground">
							Scrub within the current chapter.
						</TabsContent>
					</Tabs>
				</div>
			</DrawerContent>
		</Drawer>
	);
}
