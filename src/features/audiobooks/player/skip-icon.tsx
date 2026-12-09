import type { AudiobookSkipSeconds } from "@/hooks/use-audiobook-skip";
import {
	GoBackward5SecIcon,
	GoBackward10SecIcon,
	GoBackward15SecIcon,
	GoBackward30SecIcon,
	GoBackward60SecIcon,
	GoForward5SecIcon,
	GoForward10SecIcon,
	GoForward15SecIcon,
	GoForward30SecIcon,
	GoForward60SecIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

const skipIcons = {
	5: { back: GoBackward5SecIcon, forward: GoForward5SecIcon },
	10: { back: GoBackward10SecIcon, forward: GoForward10SecIcon },
	15: { back: GoBackward15SecIcon, forward: GoForward15SecIcon },
	30: { back: GoBackward30SecIcon, forward: GoForward30SecIcon },
	60: { back: GoBackward60SecIcon, forward: GoForward60SecIcon },
};

export default function SkipIcon({
	seconds,
	direction,
	className,
}: {
	seconds: AudiobookSkipSeconds;
	direction: "back" | "forward";
	className: string;
}) {
	return (
		<HugeiconsIcon
			icon={skipIcons[seconds][direction]}
			className={className}
			aria-hidden="true"
		/>
	);
}
