"use client";

import { createContext } from "react";

export type AppShellActions = {
  defaultFolder: FileSystemDirectoryHandle | null;
  setDefaultFolder: (folder: FileSystemDirectoryHandle | null) => Promise<void>;
};

export const AppShellContext = createContext<AppShellActions | null>(null);
