"use client";

import { createContext, useContext } from "react";

export type AppShellActions = {
  defaultFolder: FileSystemDirectoryHandle | null;
  setDefaultFolder: (folder: FileSystemDirectoryHandle | null) => Promise<void>;
};

export const AppShellContext = createContext<AppShellActions | null>(null);

export function useAppShell() {
  const context = useContext(AppShellContext);
  if (!context) throw new Error("App shell is unavailable.");
  return context;
}
