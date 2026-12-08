"use client";

import { Button } from "@/components/ui/button";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { cn, minToH, timeLabel } from "@/lib/utils";
import { Moon02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { motion, useReducedMotion } from "motion/react";

export default function NightTimerButton({
	minutes,
	onMinutesChange,
	sleepUntil,
	timerNow,
	onStart,
	onCancel,
}: {
	minutes: number;
	onMinutesChange: (minutes: number) => void;
	sleepUntil: number | null;
	timerNow: number;
	onStart: (minutes: number) => void;
	onCancel: () => void;
}) {
	const reducedMotion = useReducedMotion();

	return (
		<PopoverTrigger>
			<Button
				variant="ghost"
				size="sm"
				className="h-14 flex-col gap-1 px-1"
				aria-label={sleepUntil ? "Night timer active" : "Night timer"}
			>
				<HugeiconsIcon icon={Moon02Icon} className="size-5" />
				<span className="text-xs">
					{sleepUntil ? "Timer on" : "Night timer"}
				</span>
			</Button>
			<Popover
				placement="top"
				className={cn("gap-4 px-5", sleepUntil ? "w-38" : "w-80")}
			>
				{sleepUntil === null ? (
					<>
						<Slider
							minValue={5}
							maxValue={120}
							step={5}
							value={[minutes]}
							aria-label="Minutes until playback pauses"
							valueTooltip={minToH}
							onChange={(values) =>
								onMinutesChange(Array.isArray(values) ? values[0] : values)
							}
						/>
						<div className="relative flex h-7 w-full justify-between">
							{[5, 30, 60, 120].map((minutes) => (
								<div
									key={minutes}
									className="absolute flex -translate-x-1/2 flex-col items-center gap-1 text-[10px] tabular-nums text-muted-foreground"
									style={{
										left: `${((minutes - 5) / 115) * 100}%`,
									}}
								>
									<span className="h-2 w-px bg-border" />
									<span>{minToH(minutes)}</span>
								</div>
							))}
						</div>
					</>
				) : (
					<motion.div
						key={sleepUntil}
						initial={{
							opacity: 0,
							transform: reducedMotion ? "translateY(0px)" : "translateY(8px)",
						}}
						animate={{ opacity: 1, transform: "translateY(0px)" }}
						transition={{
							duration: reducedMotion ? 0.15 : 0.2,
							ease: [0.23, 1, 0.32, 1],
						}}
						className="flex flex-col items-center gap-1 py-1 text-center"
					>
						<span className="text-xs text-muted-foreground">
							Playback pauses in
						</span>
						<span role="timer" className="text-3xl font-medium tabular-nums">
							{timeLabel(
								Math.max(0, Math.ceil((sleepUntil - timerNow) / 1000)),
							)}
						</span>
					</motion.div>
				)}
				<div className="flex justify-center">
					<Button
						className="flex-1"
						onPress={() => {
							if (sleepUntil === null) onStart(minutes);
							else onCancel();
						}}
					>
						{!sleepUntil ? "Start timer" : "Cancel"}
					</Button>
				</div>
			</Popover>
		</PopoverTrigger>
	);
}
