"use client";

import { useRef, useState } from "react";

const KEYBOARD_STEP_PERCENT = 2;

// Keeps a divider position inside the visible 0-100 range.
function clampPercent(value: number) {
  return Math.max(0, Math.min(100, value));
}

// Powers a before/after comparison slider: drag, touch, and keyboard control of a 0-100 divider.
export function useSplitPosition(initialPercent = 50) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [splitPercent, setSplitPercent] = useState(initialPercent);
  const [isDragging, setIsDragging] = useState(false);

  // Converts a pointer's horizontal position into a divider percentage.
  function updateSplitFromPointer(clientX: number) {
    const bounds = containerRef.current?.getBoundingClientRect();
    if (!bounds) return;
    setSplitPercent(clampPercent(((clientX - bounds.left) / bounds.width) * 100));
  }

  // Starts a drag and captures the pointer so the divider follows it outside the box.
  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    updateSplitFromPointer(event.clientX);
  }

  // Moves the divider while the pointer is held down.
  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (isDragging) updateSplitFromPointer(event.clientX);
  }

  // Ends the current drag gesture.
  function handlePointerUp() {
    setIsDragging(false);
  }

  // Lets keyboard users move the divider with the arrow, Home, and End keys.
  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const keyActions: Record<string, number> = {
      ArrowLeft: splitPercent - KEYBOARD_STEP_PERCENT,
      ArrowRight: splitPercent + KEYBOARD_STEP_PERCENT,
      Home: 0,
      End: 100,
    };
    const nextPercent = keyActions[event.key];
    if (nextPercent === undefined) return;

    event.preventDefault();
    setSplitPercent(clampPercent(nextPercent));
  }

  // Props to spread onto the slider container element.
  const containerProps = {
    ref: containerRef,
    role: "slider",
    tabIndex: 0,
    "aria-valuemin": 0,
    "aria-valuemax": 100,
    "aria-valuenow": Math.round(splitPercent),
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerUp,
    onPointerCancel: handlePointerUp,
    onKeyDown: handleKeyDown,
  };

  return { splitPercent, isDragging, containerProps };
}
