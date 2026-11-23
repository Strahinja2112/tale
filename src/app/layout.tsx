import Providers from "@/components/providers/providers";
import ServiceWorker from "@/components/service-worker";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
	title: "Tale — your reading space",
	description: "A personal EPUB reading app.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
	return (
		<html
			lang="en"
			className="h-full antialiased font-sans"
			suppressHydrationWarning
		>
			<body className="min-h-full flex flex-col">
				<Providers>
					{children}
					<ServiceWorker />
				</Providers>
			</body>
		</html>
	);
}
