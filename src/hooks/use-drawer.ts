import { DrawerContext } from "@/providers/drawer-context";
import { useContext } from "react";

export function useDrawer() {
  const context = useContext(DrawerContext);

  if (!context) {
    throw new Error("useDrawer must be used within a Drawer.");
  }

  return context;
}
