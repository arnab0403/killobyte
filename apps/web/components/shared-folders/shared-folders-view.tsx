"use client";

import { useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { useStartCompressionJob } from "@/components/compression/use-start-compression-job";
import { AnimatedButton } from "@/components/motion/animated-action";
import { connectDriveForSharedFolders, requestReadySharedImages, type SharedImage } from "@/lib/api/shared-folders";
import { ShareInstructions } from "./share-instructions";
import { SharedImageGrid } from "./shared-image-grid";
import { SharedSelectionBar } from "./shared-selection-bar";
import { useSharedFolders, type SharedFoldersState } from "./use-shared-folders";

// Explains states where the list cannot be shown: signed out, trial off, still loading, or a failure.
function SharedFoldersBlocker({ state }: { state: Exclude<SharedFoldersState, { status: "ready" }> }) {
  if (state.status === "loading") return <p className="text-sm text-secondary">Loading your shared folders…</p>;
  if (state.status === "trial-off") {
    return <p className="ui-panel p-4 text-sm text-secondary">Shared folders are not available right now.</p>;
  }
  if (state.status === "signed-out") {
    return (
      <p className="ui-panel p-4 text-sm text-secondary">
        Your session ended. <Link href="/connect" className="font-semibold ui-accent-ink">Sign in again</Link>
      </p>
    );
  }
  return <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">{state.message}</p>;
}

// Asks the user to connect Drive so Killobyte can save compressed copies next to their originals.
function SaveCopiesPrompt() {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
      <span>Connect Google Drive so Killobyte can save the compressed copies. It only gets access to files it creates.</span>
      <AnimatedButton onClick={connectDriveForSharedFolders}>Connect Drive</AnimatedButton>
    </div>
  );
}

// Lists the images a user shared with Killobyte's service account, and optimizes the ones they select.
export function SharedFoldersView() {
  const { state, isRefreshing, isChangingPage, refreshNotice, refresh, goToPage } = useSharedFolders();
  const { startJob, isStarting, error: jobError } = useStartCompressionJob();
  const [selectedImages, setSelectedImages] = useState<Map<string, string>>(new Map());
  const [isSelectingAll, setIsSelectingAll] = useState(false);
  const [selectionNotice, setSelectionNotice] = useState<string | null>(null);

  // Adds or removes one image, remembering its name for the job.
  function toggleImage(image: SharedImage) {
    setSelectedImages((current) => {
      const next = new Map(current);
      if (next.has(image.id)) next.delete(image.id);
      else next.set(image.id, image.name);
      return next;
    });
  }

  // Selects every ready image on all pages, up to one job's limit.
  async function selectAllReady() {
    setIsSelectingAll(true);
    setSelectionNotice(null);
    try {
      const result = await requestReadySharedImages();
      if (result.status !== "ready") {
        setSelectionNotice("The images could not be selected. Try again.");
        return;
      }
      const { images, readyCount } = result.value;
      setSelectedImages(new Map(images.map((image) => [image.id, image.name])));
      if (readyCount > images.length) setSelectionNotice(`Selected the first ${images.length} of ${readyCount} ready images. One job takes up to ${images.length}.`);
    } catch {
      setSelectionNotice("The images could not be selected. Try again.");
    } finally {
      setIsSelectingAll(false);
    }
  }

  // Starts a shared-folder job with the selected images and opens its progress page.
  function optimizeSelected() {
    void startJob([...selectedImages].map(([id, name]) => ({ id, name })), "shared-folder");
  }

  const lastChecked = state.status === "ready" && state.folder.lastDiscoveredAt
    ? new Date(state.folder.lastDiscoveredAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <>
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[26px] font-bold tracking-tight">Shared folders</h1>
          <p className="text-[13px] text-secondary">
            {isRefreshing ? "Checking your shared folders…" : lastChecked ? `Last checked at ${lastChecked}` : "Share a folder to get started."}
          </p>
        </div>
        <AnimatedButton variant="secondary" onClick={() => void refresh()} disabled={isRefreshing || state.status !== "ready"}>
          <RefreshCw aria-hidden="true" className={`size-4 ${isRefreshing ? "motion-safe:animate-spin" : ""}`} />
          Refresh
        </AnimatedButton>
      </header>

      {state.status !== "ready" ? (
        <SharedFoldersBlocker state={state} />
      ) : (
        <>
          {!state.folder.canSaveCopies && <SaveCopiesPrompt />}
          <ShareInstructions serviceAccountEmail={state.folder.serviceAccountEmail} hasSharedImages={state.imagePage.totalCount > 0} />
          {refreshNotice && <p aria-live="polite" className="text-sm text-secondary">{refreshNotice}</p>}
          {(jobError || selectionNotice) && (
            <p role="alert" className="text-sm text-destructive">{jobError?.message ?? selectionNotice}</p>
          )}
          <SharedSelectionBar
            totalCount={state.imagePage.totalCount}
            selectedCount={selectedImages.size}
            isSelectingAll={isSelectingAll}
            isStarting={isStarting}
            canSaveCopies={state.folder.canSaveCopies}
            onSelectAll={() => void selectAllReady()}
            onClear={() => setSelectedImages(new Map())}
            onOptimize={optimizeSelected}
          />
          <SharedImageGrid
            imagePage={state.imagePage}
            selectedIds={new Set(selectedImages.keys())}
            isChangingPage={isChangingPage}
            onToggle={toggleImage}
            onPageChange={(page) => void goToPage(page)}
          />
        </>
      )}
    </>
  );
}
