"use client";

import { Button } from "@/components/ui/button";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { useRef } from "react";

export default function PlaybackSpeedButton({
	rate,
	onRateChange,
}: {
	rate: number;
	onRateChange: (rate: number) => void;
}) {
	const tickRate = useRef<number | null>(null);

	return (
		<PopoverTrigger>
			<Button
				variant="ghost"
				size="sm"
				className="h-14 flex-col gap-1 px-1"
				aria-label={`Playback speed, ${rate} times`}
			>
				<span className="flex flex-col items-center gap-1">
					<span className="font-medium">{rate.toFixed(2)}×</span>
					<span className="text-xs">Speed</span>
				</span>
			</Button>
			<Popover placement="top" className="w-80 items-center gap-3 px-5">
				<Slider
					orientation="horizontal"
					minValue={0.5}
					maxValue={3}
					step={0.05}
					value={[rate]}
					aria-label="Playback speed"
					className="w-full"
					onChange={(values) => {
						const speed = Array.isArray(values) ? values[0] : values;
						onRateChange(speed);
						if (tickRate.current !== speed) {
							tickRate.current = speed;
							const context = new AudioContext();
							const oscillator = context.createOscillator();
							const gain = context.createGain();
							oscillator.frequency.value = 1100;
							gain.gain.setValueAtTime(0.035, context.currentTime);
							gain.gain.exponentialRampToValueAtTime(
								0.001,
								context.currentTime + 0.012,
							);
							oscillator.connect(gain);
							gain.connect(context.destination);
							oscillator.start();
							oscillator.stop(context.currentTime + 0.012);
							oscillator.onended = () => {
								void context.close();
							};
						}
					}}
				/>
				<div className="relative flex h-7 w-full justify-between">
					{[0.5, 1, 1.5, 2, 2.5, 3].map((speed) => (
						<div
							key={speed}
							className="absolute flex -translate-x-1/2 flex-col items-center gap-1 text-[10px] tabular-nums text-muted-foreground"
							style={{ left: `${((speed - 0.5) / 2.5) * 100}%` }}
						>
							<span className="h-2 w-px bg-border" />
							<span>{speed}×</span>
						</div>
					))}
				</div>
			</Popover>
		</PopoverTrigger>
	);
}
