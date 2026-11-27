"use client";

import { motion, useReducedMotion } from "motion/react";

export function BookLoader({ label = "Opening book…" }: { label?: string }) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="flex flex-col items-center gap-4" role="status">
      <div
        aria-hidden="true"
        className="relative h-14 w-20"
        style={{ perspective: "28rem" }}
      >
        <div className="absolute inset-y-1 left-0 w-1/2 rounded-l-md border border-border bg-secondary" />
        <div className="absolute inset-y-1 right-0 w-1/2 rounded-r-md border border-border bg-card" />
        <motion.div
          className="absolute inset-y-1 left-1/2 flex w-1/2 origin-left flex-col justify-center gap-1 rounded-r-md border border-border bg-primary p-1.5 shadow-sm"
          style={{ transformStyle: "preserve-3d" }}
          animate={{
            transform: reducedMotion
              ? "rotateY(-150deg)"
              : [
                  "rotateY(0deg)",
                  "rotateY(-150deg)",
                  "rotateY(-150deg)",
                  "rotateY(0deg)",
                ],
          }}
          transition={{
            duration: 2.2,
            ease: [0.23, 1, 0.32, 1],
            times: [0, 0.35, 0.7, 1],
            repeat: Infinity,
          }}
        >
          <span className="h-0.5 w-3/4 rounded-full bg-primary-foreground/70" />
          <span className="h-0.5 w-1/2 rounded-full bg-primary-foreground/70" />
        </motion.div>
      </div>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
