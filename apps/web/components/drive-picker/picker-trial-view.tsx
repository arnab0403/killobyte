"use client";

import { useState } from "react";
import Script from "next/script";
import { AnimatedButton } from "@/components/motion/animated-action";
import { useStartCompressionJob } from "@/components/compression/use-start-compression-job";
import { connectGoogleDriveFileOnly, requestPickedImageDetails, type PickedImage } from "@/lib/api/drive-picker";
import type { DrivePickerConfig } from "@/lib/drive-picker-config";
import { PickedImageReview } from "./picked-image-review";
import { TrialDiagnostics, type LastPickStats } from "./trial-diagnostics";
import { useGooglePicker, type PickerOutcome } from "./use-google-picker";

type TrialProblem = { message: string; needsReconnect: boolean };

// Turns a failed Picker or server step into the message shown above the review list.
function describeProblem(outcome: Exclude<PickerOutcome, { status: "picked" } | { status: "cancelled" }>): TrialProblem {
  if (outcome.status === "needs-connection") {
    return { message: "Connect Google Drive with per-file access to pick images.", needsReconnect: true };
  }
  return { message: outcome.message, needsReconnect: false };
}

// Runs the drive.file trial: pick images in Google's Picker, review them, and start a normal compression job.
export function PickerTrialView({ config }: { config: DrivePickerConfig }) {
  const picker = useGooglePicker(config);
  const { startJob, isStarting, error: jobError } = useStartCompressionJob();
  const [pickedImages, setPickedImages] = useState<PickedImage[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [problem, setProblem] = useState<TrialProblem | null>(null);
  const [lastPick, setLastPick] = useState<LastPickStats | null>(null);
  const [allowFolderSelection, setAllowFolderSelection] = useState(false);
  const isBusy = isChecking || isStarting;

  // Opens the Picker, then has the server check only the files not already in the list.
  async function pickImages() {
    setProblem(null);
    const openedAt = performance.now();
    const outcome = await picker.openPicker(allowFolderSelection);
    if (outcome.status === "cancelled") return;
    if (outcome.status !== "picked") {
      setProblem(describeProblem(outcome));
      return;
    }

    setLastPick({ pickedCount: outcome.documents.length, seconds: (performance.now() - openedAt) / 1000 });
    const knownIds = new Set(pickedImages.map((image) => image.id));
    const newIds = [...new Set(outcome.documents.map((document) => document.id))].filter((id) => !knownIds.has(id));
    if (newIds.length === 0) return;

    setIsChecking(true);
    try {
      const details = await requestPickedImageDetails(newIds);
      if (details.status === "ready") setPickedImages((current) => [...current, ...details.value]);
      else setProblem(describeProblem(details));
    } catch {
      setProblem({ message: "The picked images could not be checked. Try again.", needsReconnect: false });
    } finally {
      setIsChecking(false);
    }
  }

  // Drops one image from the review list.
  function removeImage(imageId: string) {
    setPickedImages((current) => current.filter((image) => image.id !== imageId));
  }

  // Sends the eligible images to the same job flow the gallery uses.
  function optimizeImages(readyImages: PickedImage[]) {
    void startJob(readyImages.map(({ id, name }) => ({ id, name })));
  }

  const visibleProblem = problem ?? jobError;
  const pickLabel = pickedImages.length > 0 ? "Pick more from Drive" : "Choose from Drive";

  return (
    <>
      <Script src="https://apis.google.com/js/api.js" onReady={picker.loadPickerModule} onError={picker.reportScriptError} />
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[26px] font-bold tracking-tight">Pick images from Drive</h1>
          <p className="text-[13px] text-secondary">Trial: Killobyte only sees the images you pick here.</p>
        </div>
        <AnimatedButton onClick={() => void pickImages()} disabled={!picker.isPickerReady || isBusy}>
          {isChecking ? "Checking images…" : pickLabel}
        </AnimatedButton>
      </header>

      {picker.loadError && <p role="alert" className="text-sm text-destructive">{picker.loadError}</p>}
      {visibleProblem && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">
          <span>{visibleProblem.message}</span>
          {visibleProblem.needsReconnect && (
            <AnimatedButton onClick={connectGoogleDriveFileOnly}>Connect Drive (per-file access)</AnimatedButton>
          )}
        </div>
      )}

      <TrialDiagnostics
        session={picker.session}
        lastPick={lastPick}
        allowFolderSelection={allowFolderSelection}
        onFolderSelectionChange={setAllowFolderSelection}
        onReconnectFileOnly={connectGoogleDriveFileOnly}
      />

      <PickedImageReview
        images={pickedImages}
        isBusy={isBusy}
        isStarting={isStarting}
        onRemove={removeImage}
        onClear={() => setPickedImages([])}
        onOptimize={optimizeImages}
      />
    </>
  );
}
