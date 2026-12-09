import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { RadioGroup } from "@/components/ui/radio-group";
import {
	SettingsContent,
	SettingsGroup,
} from "@/features/settings/settings-layout";
import {
	BookOpen01Icon,
	ListViewIcon,
	Settings02Icon,
	Tick02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import { Radio } from "react-aria-components";

export type ProgressView = "book" | "chapter";

const progressViews = [
	{ value: "book", label: "Full book", icon: BookOpen01Icon },
	{ value: "chapter", label: "Chapter", icon: ListViewIcon },
] as const;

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
			<SettingsContent title="Player settings">
				<SettingsGroup title="Progress view">
					<RadioGroup
						aria-label="Progress view"
						value={progressView}
						onChange={(value) => {
							if (value === "book" || value === "chapter")
								onProgressViewChange(value);
						}}
						className="gap-0 divide-y divide-border/70"
					>
						{progressViews.map(({ value, label, icon }) => (
							<Radio
								key={value}
								value={value}
								className="group/radio flex min-h-10 cursor-pointer items-center gap-3 px-3 py-1.5 text-sm outline-none data-focus-visible:outline-2 data-focus-visible:-outline-offset-2 data-focus-visible:outline-ring dark:hover:bg-muted/50 dark:data-focus-visible:bg-muted"
							>
								<span className="grid size-6 shrink-0 place-items-center rounded-md border border-border bg-muted text-muted-foreground dark:border-transparent">
									<HugeiconsIcon
										icon={icon}
										className="size-4"
										aria-hidden="true"
									/>
								</span>
								<span className="flex-1">{label}</span>
								<HugeiconsIcon
									icon={Tick02Icon}
									className="size-4 text-primary opacity-0 group-data-selected/radio:opacity-100"
									aria-hidden="true"
								/>
							</Radio>
						))}
					</RadioGroup>
				</SettingsGroup>
			</SettingsContent>
		</Drawer>
	);
}
