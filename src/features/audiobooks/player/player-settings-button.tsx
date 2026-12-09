import { Button } from "@/components/ui/button";
import {
	Drawer,
	DrawerContent,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer";
import { RadioGroup } from "@/components/ui/radio-group";
import { Settings02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import { Radio } from "react-aria-components";

const progressViews = [
	{ value: "book", label: "Full book" },
	{ value: "chapter", label: "Chapter" },
] as const;

export type ProgressView = (typeof progressViews)[number]["value"];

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
					<RadioGroup
						aria-label="Progress view"
						value={progressView}
						onChange={(value) => {
							if (value === "book" || value === "chapter")
								onProgressViewChange(value);
						}}
						className="mt-3 grid-cols-2 gap-2"
					>
						{progressViews.map(({ value, label }) => (
							<Radio
								key={value}
								value={value}
								className="group/radio flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-border bg-card p-3 text-sm font-medium outline-none transition-colors hover:border-primary/50 data-focus-visible:ring-2 data-focus-visible:ring-ring"
							>
								{label}
								<HugeiconsIcon
									icon={Tick02Icon}
									className="size-4 text-primary opacity-0 group-data-selected/radio:opacity-100"
								/>
							</Radio>
						))}
					</RadioGroup>
				</div>
			</DrawerContent>
		</Drawer>
	);
}
