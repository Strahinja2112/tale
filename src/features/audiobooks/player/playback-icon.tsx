import { PauseIcon, PlayIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "@/lib/utils";

const iconClass =
	"col-start-1 row-start-1 motion-safe:transition-[opacity,scale] motion-safe:duration-150 motion-safe:ease-out";

export default function PlaybackIcon({
	playing,
	className,
}: {
	playing: boolean;
	className: string;
}) {
	return (
		<span aria-hidden="true" className="inline-grid place-items-center">
			<HugeiconsIcon
				icon={PlayIcon}
				className={cn(iconClass, className, playing && "scale-75 opacity-0")}
			/>
			<HugeiconsIcon
				icon={PauseIcon}
				className={cn(iconClass, className, !playing && "scale-75 opacity-0")}
			/>
		</span>
	);
}
