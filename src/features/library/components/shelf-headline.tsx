"use client";

import { cn } from "@/lib/utils";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

export default function ShelfHeadline({
	headline,
	fallback,
}: {
	headline: string;
	fallback: string;
}) {
	const reducedMotion = useReducedMotion();
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const frame = requestAnimationFrame(() => setVisible(true));
		return () => cancelAnimationFrame(frame);
	}, []);

	return (
		<header>
			<motion.h1
				className={cn(
					"mt-8 max-w-[13ch] font-serif text-[clamp(2.75rem,10vw,5rem)] leading-[1.05] tracking-[-0.035em]",
					!visible && "invisible",
				)}
				initial={false}
				animate={{
					opacity: visible ? 1 : 0,
					transform:
						visible || reducedMotion ? "translateY(0px)" : "translateY(12px)",
				}}
				transition={{
					duration: reducedMotion ? 0.15 : 0.6,
					ease: [0.23, 1, 0.32, 1],
				}}
			>
				{visible ? headline : fallback}
			</motion.h1>
		</header>
	);
}
