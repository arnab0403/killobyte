"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

type ProgressFillProps = {
  label: string;
  value: number;
  trackClassName?: string;
  fillClassName?: string;
  duration?: number;
};

// Animates the fill independently of the track and exposes the current value to assistive technology.
export function ProgressFill({ label, value, trackClassName, fillClassName, duration = 0.24 }: ProgressFillProps) {
  const reduceMotion = useReducedMotion();
  const percent = Math.max(0, Math.min(value, 100));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(percent * 10) / 10}
      className={cn("overflow-hidden rounded-full bg-surface-muted", trackClassName)}
    >
      <motion.div
        initial={false}
        animate={{ scaleX: percent / 100 }}
        transition={{ duration: reduceMotion ? 0 : duration, ease: "linear" }}
        className={cn("h-full w-full origin-left rounded-full bg-accent", fillClassName)}
      />
    </div>
  );
}
