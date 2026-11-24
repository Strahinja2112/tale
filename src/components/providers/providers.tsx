import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "next-themes";
import { PropsWithChildren } from "react";

export default function Providers({ children }: PropsWithChildren) {
	return (
		<ThemeProvider
			attribute="class"
			defaultTheme="dark"
			themes={["light", "dark", "sepia", "midnight"]}
			enableSystem
			disableTransitionOnChange
		>
			{children}
			<Toaster position="top-center" />
		</ThemeProvider>
	);
}
