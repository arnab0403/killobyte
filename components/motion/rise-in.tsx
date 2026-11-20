"use client";

import { motion } from "motion/react";

type RiseInProps = {
  children: React.ReactNode;
  className?: string;
  delaySeconds?: number;
  revealOnScroll?: boolean;
};

// Fades its children in while sliding them up from below, on load or when scrolled into view.
export function RiseIn({
  children,
  className,
  delaySeconds = 0,
  revealOnScroll = false,
}: RiseInProps) {
  const distancePixels = revealOnScroll ? 40 : 80;
  const hiddenState = { opacity: 0, y: distancePixels };
  const visibleState = { opacity: 1, y: 0 };

  return (
    <motion.div
      className={className}
      initial={hiddenState}
      animate={revealOnScroll ? undefined : visibleState}
      whileInView={revealOnScroll ? visibleState : undefined}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.8, delay: delaySeconds, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
