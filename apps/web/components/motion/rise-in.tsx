"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

type RiseInProps = {
  children: React.ReactNode;
  className?: string;
  delaySeconds?: number;
  revealOnScroll?: boolean;
  riseFromViewportBottom?: boolean;
};

const viewportEntrance = {
  initial: { opacity: 0, transform: "translateY(100svh)" },
  animate: {
    opacity: 1,
    transform: "translateY(0svh)",
    transitionEnd: { transform: "none" },
  },
};

const scrollEntrance = {
  initial: { opacity: 0, y: 10 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.08 },
};

// Gives content a choice of an entrance on mount or a one-time reveal on scroll.
export function RiseIn({
  children,
  className,
  delaySeconds = 0,
  revealOnScroll = false,
  riseFromViewportBottom = false,
}: RiseInProps) {
  const reduceMotion = useReducedMotion();
  const entrance = riseFromViewportBottom
    ? viewportEntrance
    : revealOnScroll
      ? scrollEntrance
      : { initial: false as const };
  const durationSeconds = riseFromViewportBottom ? 0.8 : 0.28;

  return (
    <motion.div
      {...entrance}
      className={cn("focus-within:transform-none! focus-within:opacity-100! motion-reduce:transform-none! motion-reduce:opacity-100!", className)}
      transition={{
        duration: reduceMotion ? 0 : durationSeconds,
        delay: reduceMotion ? 0 : Math.min(delaySeconds, 0.12),
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}
