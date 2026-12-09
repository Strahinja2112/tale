import { useId, type ReactNode } from "react";
import AddBookButton from "./add-book-button";
import Reveal from "./reveal";

export function ShelfGrid({
	title,
	delay,
	children,
}: {
	title: string;
	delay: number;
	children: ReactNode;
}) {
	const headingId = useId();

	return (
		<Reveal delay={delay}>
			<section className="mt-8" aria-labelledby={headingId}>
				<h2 id={headingId} className="mb-4 text-lg font-semibold">
					{title}
				</h2>
				<ul className="grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5">
					{children}
				</ul>
			</section>
		</Reveal>
	);
}

export function EmptyShelf({ shelf }: { shelf: "read" | "listen" }) {
	return (
		<Reveal delay={0.28}>
			<section className="mt-8 rounded-xl border border-dashed border-border px-6 py-16 text-center">
				<h2 className="font-serif text-2xl">Your shelf is ready.</h2>
				<p className="mt-3 text-muted-foreground">
					{shelf === "read"
						? "Add an EPUB or PDF to start your collection."
						: "Import an MP3, M4A, or M4B to start listening."}
				</p>
				<div className="mt-6 flex justify-center">
					<AddBookButton shelf={shelf} />
				</div>
			</section>
		</Reveal>
	);
}
