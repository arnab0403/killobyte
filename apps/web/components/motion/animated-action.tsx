"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";
import { cn } from "@/lib/utils";

const MotionLink = motion.create(Link);

const actionStyles = {
  primary: "ui-action-primary",
  secondary: "ui-action-secondary",
  icon: "ui-action-icon",
  plain: "ui-action-plain",
};

type ActionVariant = keyof typeof actionStyles;

type AnimatedButtonProps = HTMLMotionProps<"button"> & { variant?: ActionVariant };
type AnimatedLinkProps = ComponentProps<typeof MotionLink> & { variant?: ActionVariant };

// Gives actions consistent gesture feedback while respecting reduced-motion and disabled states.
function useActionMotion(variant: ActionVariant, isDisabled = false) {
  const reduceMotion = useReducedMotion();

  if (isDisabled) return {};

  return {
    whileHover: reduceMotion || variant === "icon" ? undefined : { y: -1 },
    // Keep Motion's generated tab index identical during server and client rendering.
    whileTap: reduceMotion ? {} : { scale: 0.98 },
    transition: { duration: 0.16 },
  };
}

// Animates a native button while forwarding its form, accessibility, and event props.
export function AnimatedButton({ className, variant = "primary", type = "button", ...props }: AnimatedButtonProps) {
  const feedback = useActionMotion(variant, props.disabled);

  return (
    <motion.button {...feedback} {...props} type={type} className={cn(actionStyles[variant], className)} />
  );
}

// Adds the same feedback to Next.js links while preserving anchor navigation and prefetching.
export function AnimatedLink({ className, variant = "primary", ...props }: AnimatedLinkProps) {
  const feedback = useActionMotion(variant);

  return <MotionLink {...feedback} {...props} className={cn(actionStyles[variant], className)} />;
}
