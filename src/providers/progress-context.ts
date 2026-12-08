"use client";

import { createContext } from "react";

export type ProgressContextValue = {
  percentage?: number;
  isIndeterminate: boolean;
  valueText?: string;
};

export const ProgressContext = createContext<ProgressContextValue | null>(null);
