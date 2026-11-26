"use client";

import { createContext, useContext, type RefObject } from "react";

export type AppShellActions = {
  fileInput: RefObject<HTMLInputElement | null>;
  defaultFolder: FileSystemDirectoryHandle | null;
  setDefaultFolder: (folder: FileSystemDirectoryHandle | null) => Promise<void>;
  openBookPicker: () => void;
};

export const AppShellContext = createContext<AppShellActions | null>(null);

export function useAppShell() {
  const context = useContext(AppShellContext);
  if (!context) throw new Error("App shell is unavailable.");
  return context;
}
