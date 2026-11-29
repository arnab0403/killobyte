"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { BatchRunHeader } from "./batch-run-header";
import { ProgressTelemetryCard } from "./progress-telemetry-card";
import { QueueTableCard } from "./queue-table-card";
import { useBatchSimulation } from "./use-batch-simulation";

const REDIRECT_DELAY_MS = 1500;

// Live progress screen for a running batch; opens the results page once every file is done.
export function BatchProgressView() {
  const router = useRouter();
  const { snapshot, elapsedMs, isPaused, togglePause } = useBatchSimulation();

  // Sends the user to the results page shortly after the batch finishes.
  useEffect(() => {
    if (!snapshot.isComplete) return;

    const redirectTimer = setTimeout(
      () => router.push("/activity"),
      REDIRECT_DELAY_MS,
    );
    return () => clearTimeout(redirectTimer);
  }, [snapshot.isComplete, router]);

  return (
    <div className="flex w-full flex-col gap-8">
      <BatchRunHeader
        isPaused={isPaused}
        isComplete={snapshot.isComplete}
        onTogglePause={togglePause}
      />
      <ProgressTelemetryCard snapshot={snapshot} elapsedMs={elapsedMs} isPaused={isPaused} />
      <QueueTableCard snapshot={snapshot} />
    </div>
  );
}
