import { useId, type ReactNode } from "react";
import Reveal from "./reveal";

export default function ContinueShelf({
	title,
	children,
}: {
	title: string;
	children: ReactNode;
}) {
	const headingId = useId();

	return (
		<Reveal delay={0.28}>
			<section
				className="relative left-1/2 mt-8 w-screen -translate-x-1/2 border-y bg-card dark:border-none"
				aria-labelledby={headingId}
			>
				<div className="mx-auto max-w-6xl px-5 py-5 sm:px-8 sm:py-6">
					<h2 id={headingId} className="mb-4 text-lg font-semibold">
						{title}
					</h2>
					<ul className="flex gap-2 overflow-x-auto pb-2">{children}</ul>
				</div>
			</section>
		</Reveal>
	);
}
