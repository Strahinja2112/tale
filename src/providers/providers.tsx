"use client";

import PlaybackProvider from "@/providers/playback-provider";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider, useTheme } from "next-themes";
import { PropsWithChildren, useEffect } from "react";

function MigrateSavedTheme() {
  const { theme, setTheme } = useTheme();
  useEffect(() => {
    if (theme && theme !== "light" && theme !== "dark") setTheme("dark");
  }, [theme, setTheme]);
  return null;
}

export default function Providers({ children }: PropsWithChildren) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      themes={["light", "dark"]}
      value={{
        light: "light",
        dark: "dark",
        midnight: "dark",
        olive: "dark",
        sepia: "dark",
        system: "dark",
      }}
      enableSystem={false}
      disableTransitionOnChange
    >
      <PlaybackProvider>{children}</PlaybackProvider>
      <MigrateSavedTheme />
      <Toaster position="top-center" />
    </ThemeProvider>
  );
}
