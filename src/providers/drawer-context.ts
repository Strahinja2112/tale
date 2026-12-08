"use client";

import type { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import { createContext } from "react";

type DrawerContextProps = {
  hasSnapPoints: boolean;
  modal: DrawerPrimitive.Root.Props["modal"];
  showSwipeHandle: boolean;
  swipeDirection: NonNullable<DrawerPrimitive.Root.Props["swipeDirection"]>;
};

export const DrawerContext = createContext<DrawerContextProps | null>(null);
