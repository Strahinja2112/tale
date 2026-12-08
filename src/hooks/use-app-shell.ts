import { AppShellContext } from "@/providers/app-shell-context";
import { useContext } from "react";

export function useAppShell() {
  const context = useContext(AppShellContext);
  if (!context) throw new Error("App shell is unavailable.");
  return context;
}
