"use client";

import PlaybackProvider from "@/features/audiobooks/player/playback-provider";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider, useTheme } from "next-themes";
import { PropsWithChildren, useEffect } from "react";

function MigratePaperTheme() {
  const { theme, setTheme } = useTheme();
  useEffect(() => {
    if (theme === "sepia") setTheme("olive");
  }, [theme, setTheme]);
  return null;
}

export default function Providers({ children }: PropsWithChildren) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      themes={["light", "dark", "olive", "midnight"]}
      enableSystem
      disableTransitionOnChange
    >
      <PlaybackProvider>{children}</PlaybackProvider>
      <MigratePaperTheme />
      <Toaster position="top-center" />
    </ThemeProvider>
  );
}
