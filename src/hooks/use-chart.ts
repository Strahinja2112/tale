import { ChartContext } from "@/providers/chart-context";
import { useContext } from "react";

export function useChart() {
  const context = useContext(ChartContext);

  if (!context) {
    throw new Error("useChart must be used within a <ChartContainer />");
  }

  return context;
}
