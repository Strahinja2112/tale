import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
	SettingsContent,
	SettingsGroup,
} from "@/features/settings/settings-layout";
import {
	BookOpen01Icon,
	ListViewIcon,
	Settings02Icon,
} from "@hugeicons/core-free-icons";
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
			<SettingsContent title="Player settings">
				<SettingsGroup title="Progress view">
					<Tabs
						selectedKey={progressView}
						onSelectionChange={(value) => {
							if (value === "book" || value === "chapter")
								onProgressViewChange(value);
						}}
						className="p-2"
					>
						<TabsList aria-label="Progress view" className="w-full">
							<TabsTrigger id="book">
								<HugeiconsIcon icon={BookOpen01Icon} aria-hidden="true" />
								Full book
							</TabsTrigger>
							<TabsTrigger id="chapter">
								<HugeiconsIcon icon={ListViewIcon} aria-hidden="true" />
								Chapter
							</TabsTrigger>
						</TabsList>
					</Tabs>
				</SettingsGroup>
			</SettingsContent>
		</Drawer>
	);
}
