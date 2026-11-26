"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

type RiseInProps = {
  children: React.ReactNode;
  className?: string;
  delaySeconds?: number;
  revealOnScroll?: boolean;
};

// Reveals below-the-fold content once while keeping first-screen content visible immediately.
export function RiseIn({
  children,
  className,
  delaySeconds = 0,
  revealOnScroll = false,
}: RiseInProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className={cn("focus-within:transform-none! focus-within:opacity-100! motion-reduce:transform-none! motion-reduce:opacity-100!", className)}
      initial={revealOnScroll ? { opacity: 0, y: 10 } : false}
      whileInView={revealOnScroll ? { opacity: 1, y: 0 } : undefined}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: reduceMotion ? 0 : 0.28,
        delay: reduceMotion ? 0 : Math.min(delaySeconds, 0.12),
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}
