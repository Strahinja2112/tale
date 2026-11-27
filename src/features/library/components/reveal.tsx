"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

export default function Reveal({
  children,
  delay,
}: {
  children: ReactNode;
  delay: number;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={{
        opacity: 0,
        transform: reducedMotion ? "translateY(0px)" : "translateY(12px)",
      }}
      animate={{ opacity: 1, transform: "translateY(0px)" }}
      transition={{
        duration: reducedMotion ? 0.15 : 0.6,
        delay: reducedMotion ? 0 : delay,
        ease: [0.23, 1, 0.32, 1],
      }}
    >
      {children}
    </motion.div>
  );
}
