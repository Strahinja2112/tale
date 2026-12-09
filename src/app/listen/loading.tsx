import { BookLoader } from "@/components/book-loader";

export default function AudiobookLoadingScreen() {
	return (
		<main className="grid min-h-svh place-items-center bg-background text-muted-foreground">
			<BookLoader label="Opening audiobook…" />
		</main>
	);
}
