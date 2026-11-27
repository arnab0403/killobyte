"use client";

import { useEffect, useState } from "react";
import { getBatchSnapshot } from "./batch-progress-data";

const TICK_INTERVAL_MS = 100;

// Runs the fake batch: advances a clock while unpaused and exposes the live stats and pause control.
export function useBatchSimulation() {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const snapshot = getBatchSnapshot(elapsedMs);
  const isRunning = !isPaused && !snapshot.isComplete;

  // Ticks the clock forward every 100 ms while the batch is running.
  useEffect(() => {
    if (!isRunning) return;

    const timerId = setInterval(
      () => setElapsedMs((currentMs) => currentMs + TICK_INTERVAL_MS),
      TICK_INTERVAL_MS,
    );
    return () => clearInterval(timerId);
  }, [isRunning]);

  // Switches between paused and running.
  function togglePause() {
    setIsPaused((currentlyPaused) => !currentlyPaused);
  }

  return { snapshot, elapsedMs, isPaused, togglePause };
}
