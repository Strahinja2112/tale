"use client";

import { BookLoader } from "@/components/book-loader";
import { ChapterSidebar } from "@/components/chapter-sidebar";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { pageColors, useEpubSession } from "@/hooks/use-epub-session";
import type { StoredBook } from "@/lib/storage/books";
import {
	ArrowLeft01Icon,
	BookOpen01Icon,
	Moon02Icon,
	Search01Icon,
	Sun02Icon,
	TextFontIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";

type Props = {
	book: StoredBook;
	onClose: () => void;
};

export default function Reader({ book: stored, onClose }: Props) {
	const {
		viewer,
		ready,
		error,
		progress,
		totalPages,
		chapterIndex,
		chapters,
		chapterPages,
		size,
		setSize,
		dark,
		setDark,
		resolvedTheme,
		previousPage,
		nextPage,
		goToChapter,
		goToProgress,
	} = useEpubSession(stored);
	const [controlsVisible, setControlsVisible] = useState(true);
	const [chaptersOpen, setChaptersOpen] = useState(false);
	const reducedMotion = useReducedMotion();
	const chapter = chapters[chapterIndex]?.label.trim();

	return (
		<section
			aria-label={`Reading ${stored.title}`}
			className="fixed inset-0 z-50 flex flex-col bg-card text-card-foreground"
		>
			<motion.header
				initial={false}
				animate={{
					opacity: controlsVisible ? 1 : 0,
					transform:
						controlsVisible || reducedMotion
							? "translateY(0px)"
							: "translateY(-100%)",
					visibility: controlsVisible ? "visible" : "hidden",
				}}
				transition={{
					duration: reducedMotion ? 0.15 : 0.2,
					ease: [0.23, 1, 0.32, 1],
				}}
				className="absolute inset-x-0 top-0 z-20 flex flex-wrap items-center gap-2 bg-card/95 px-3 py-2"
			>
				<Button
					variant="ghost"
					size="icon"
					aria-label="Back to library"
					onPress={onClose}
				>
					<HugeiconsIcon
						icon={ArrowLeft01Icon}
						strokeWidth={1.8}
						className="size-5"
					/>
				</Button>
				<div className="min-w-0 flex-1">
					<h1 className="truncate font-serif text-xl font-semibold">
						{stored.title}
						{stored.author ? ` - ${stored.author}` : ""}
					</h1>
					{chapter && (
						<p className="truncate text-sm text-muted-foreground">{chapter}</p>
					)}
				</div>
			</motion.header>
			{error && (
				<p role="alert" className="px-4 py-2 text-sm text-destructive">
					{error}
				</p>
			)}
			{!ready && !error && (
				<div className="absolute inset-0 z-30 grid place-items-center bg-card">
					<BookLoader />
				</div>
			)}
			<div
				className="absolute inset-0 pb-4"
				style={{
					backgroundColor: dark
						? resolvedTheme === "light"
							? pageColors.dark.background
							: "var(--card)"
						: pageColors.light.background,
				}}
			>
				<div ref={viewer} className="pointer-events-none size-full" />
				<div className="absolute inset-0 z-10 grid grid-cols-[25%_50%_25%]">
					<button
						type="button"
						aria-label="Previous page"
						disabled={!ready}
						onClick={() => void previousPage()}
						className="cursor-w-resize disabled:cursor-default"
					/>
					<button
						type="button"
						aria-label={
							controlsVisible
								? "Hide reading controls"
								: "Show reading controls"
						}
						onClick={() => setControlsVisible((visible) => !visible)}
						className="cursor-pointer"
					/>
					<button
						type="button"
						aria-label="Next page"
						disabled={!ready}
						onClick={() => void nextPage()}
						className="cursor-e-resize disabled:cursor-default"
					/>
				</div>
			</div>
			<footer className="absolute inset-x-0 bottom-0 z-20 bg-card/95 px-4 py-2">
				{totalPages > 0 && (
					<div
						className={cn(
							"flex items-center gap-3",
							controlsVisible && " pb-2",
						)}
					>
						<Slider
							minValue={0}
							maxValue={100}
							step={0.1}
							value={[progress]}
							isDisabled={!ready || !totalPages}
							aria-label="Book progress"
							onChange={(values) => {
								const percentage = Array.isArray(values) ? values[0] : values;
								void goToProgress(percentage);
							}}
							className="min-w-0 flex-1"
						/>
						<div
							className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-muted-foreground"
							aria-live="polite"
						>
							<span>{`${Math.min(totalPages, Math.floor((progress / 100) * totalPages) + 1)} / ${totalPages}`}</span>
							<span>{Math.round(progress)}%</span>
						</div>
					</div>
				)}
				<motion.div
					initial={false}
					animate={{
						height: controlsVisible ? "auto" : 0,
						opacity: controlsVisible ? 1 : 0,
					}}
					transition={{
						duration: reducedMotion ? 0.15 : 0.2,
						ease: [0.23, 1, 0.32, 1],
					}}
					className="overflow-hidden"
				>
					<div className="grid grid-cols-5 border-t border-border pt-2">
						<Button
							variant="ghost"
							size="sm"
							className="h-14 flex-col gap-1 px-1"
							isDisabled
							aria-label="Search, coming soon"
						>
							<HugeiconsIcon icon={Search01Icon} className="size-5" />
							<span className="text-xs">Search</span>
						</Button>
						<Button
							variant="ghost"
							size="sm"
							className="h-14 flex-col gap-1 px-1"
							isDisabled={!ready || size <= 75}
							onPress={() => setSize((current) => Math.max(75, current - 10))}
							aria-label={`Decrease text size, currently ${size}%`}
						>
							<HugeiconsIcon icon={TextFontIcon} className="size-5" />
							<span className="text-xs">Text −</span>
						</Button>
						<Button
							variant="ghost"
							size="sm"
							className="h-14 flex-col gap-1 px-1"
							isDisabled={!ready || size >= 180}
							onPress={() => setSize((current) => Math.min(180, current + 10))}
							aria-label={`Increase text size, currently ${size}%`}
						>
							<HugeiconsIcon icon={TextFontIcon} className="size-5" />
							<span className="text-xs">Text +</span>
						</Button>
						<Button
							variant="ghost"
							size="sm"
							className="h-14 flex-col gap-1 px-1"
							isDisabled={!ready || chapters.length === 0}
							aria-label="Chapters"
							onPress={() => setChaptersOpen(true)}
						>
							<HugeiconsIcon icon={BookOpen01Icon} className="size-5" />
							<span className="text-xs">Chapters</span>
						</Button>
						<Button
							variant="ghost"
							size="sm"
							className="h-14 flex-col gap-1 px-1"
							onPress={() => setDark((current) => !current)}
							aria-label={`Switch to ${dark ? "light" : "dark"} reader theme`}
						>
							<HugeiconsIcon
								icon={dark ? Sun02Icon : Moon02Icon}
								className="size-5"
							/>
							<span className="text-xs">Theme</span>
						</Button>
					</div>
				</motion.div>
			</footer>
			<ChapterSidebar
				open={chaptersOpen}
				onOpenChange={setChaptersOpen}
				chapters={chapters.map(({ href, label }, index) => ({
					id: `${href}-${index}`,
					label: label.trim(),
					detail: chapterPages[index] ? `p. ${chapterPages[index]}` : "—",
				}))}
				activeIndex={chapterIndex}
				onSelect={(index) => {
					void goToChapter(index);
				}}
			/>
		</section>
	);
}
