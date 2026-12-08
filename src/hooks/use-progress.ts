import { ProgressContext } from "@/providers/progress-context";
import { useContext } from "react";

export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) {
    throw new Error("useProgress must be used within a Progress.");
  }

  return context;
}
