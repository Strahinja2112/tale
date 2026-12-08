"use client";

import { useCallback, type PropsWithChildren } from "react";

export function ChapterList({
	open,
	children,
}: PropsWithChildren<{ open: boolean }>) {
	const revealCurrent = useCallback(
		(list: HTMLDivElement | null) => {
			if (!open || !list) return;
			const frame = requestAnimationFrame(() => {
				list
					.querySelector('[aria-current="true"]')
					?.scrollIntoView({ block: "center", behavior: "instant" });
			});
			return () => cancelAnimationFrame(frame);
		},
		[open],
	);

	return (
		<div
			ref={revealCurrent}
			className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-1"
		>
			{children}
		</div>
	);
}
