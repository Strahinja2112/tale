import { Button } from "@/components/ui/button";
import { StoredAudiobook } from "@/lib/storage/audiobooks";
import { ChevronDownIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { motion } from "motion/react";
import type { PointerEventHandler } from "react";

type Props = {
	onClose(): void;
	onPointerDown: PointerEventHandler<HTMLElement>;
	book: StoredAudiobook;
};

export default function PlayerHeader({ book, onClose, onPointerDown }: Props) {
	return (
		<motion.header
			initial={{
				opacity: 0,
				transform: "translateY(-12px)",
			}}
			animate={{ opacity: 1, transform: "translateY(0px)" }}
			transition={{
				duration: 0.2,
				ease: [0.23, 1, 0.32, 1],
			}}
			onPointerDown={onPointerDown}
			className="z-20 flex shrink-0 touch-pan-x items-center gap-2 px-3 py-2"
		>
			<Button
				variant="ghost"
				size="icon"
				onPress={onClose}
				aria-label="Collapse audiobook player"
			>
				<HugeiconsIcon icon={ChevronDownIcon} className="size-5" />
			</Button>
			<div className="min-w-0 flex-1">
				<h1 className="truncate font-serif text-xl font-semibold">
					{book.title}
					{book.author ? ` - ${book.author}` : ""}
				</h1>
			</div>
		</motion.header>
	);
}
