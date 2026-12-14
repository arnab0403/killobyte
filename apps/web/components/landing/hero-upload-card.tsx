"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AnimatedButton } from "@/components/motion/animated-action";
import { ACCEPTED_FILE_TYPES } from "./local-compression-files";
import { LocalCompressionQueue } from "./local-compression-queue";
import { useFileDrop } from "./use-file-drop";
import { useLocalCompression } from "./use-local-compression";
import { DailyLimitToast } from "@/components/compression/daily-limit-toast";
import { hasReachedDailyLimit, useFreeAllowance } from "@/components/compression/use-free-allowance";

const tileClasses = "flex min-h-28 flex-col items-center justify-center gap-2 rounded-xl bg-[color-mix(in_srgb,var(--accent)_10%,white)] py-5 text-sm font-medium text-foreground transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_16%,white)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none";

// Lets visitors choose, drop, compress, and download local images from the hero.
export function HeroUploadCard() {
  const { images, isCompressing, addImages, removeImage, clearImages, compressImages } = useLocalCompression();
  const { allowance, refreshAllowance } = useFreeAllowance();
  const [isLimitToastVisible, setIsLimitToastVisible] = useState(false);
  const isLimitReached = hasReachedDailyLimit(allowance);

  // Queues the chosen images, and reminds visitors who have no free compressions left today.
  function addImagesOrWarn(files: File[]) {
    addImages(files);
    if (isLimitReached) setIsLimitToastVisible(true);
  }

  const { fileInputRef, isDragActive, openFilePicker, dropHandlers, handleFileChange } = useFileDrop(addImagesOrWarn);

  // Compresses the queue, then shows the daily-limit toast if that used up today's free compressions.
  async function compressAndRefresh() {
    await compressImages();
    if (hasReachedDailyLimit(await refreshAllowance())) setIsLimitToastVisible(true);
  }

  // Hides the daily-limit toast; kept stable so the toast's auto-hide timer is not restarted on every render.
  const hideLimitToast = useCallback(() => setIsLimitToastVisible(false), []);

  return (
    <div id="drag-drop-zone" {...dropHandlers} className={`max-h-[45svh] w-full overflow-y-auto rounded-2xl bg-background p-2.5 shadow-xl max-lg:[scrollbar-width:none] max-lg:[&::-webkit-scrollbar]:hidden lg:max-h-[75svh] ${isDragActive ? "ring-2 ring-accent" : ""}`}>
      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" onClick={openFilePicker} className={tileClasses}>
          <span className="flex size-7 items-center justify-center rounded-full bg-accent text-accent-foreground"><Plus aria-hidden="true" className="size-4" /></span>
          Add images
        </button>
        <Link href="/connect" className={tileClasses}>
          <span className="flex size-7 items-center justify-center rounded-full bg-background">
            <Image src="/google-drive.png" alt="" aria-hidden="true" width={512} height={512} className="size-4" />
          </span>
          From Drive
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-2 py-3 text-center text-xs text-secondary">
        <span>Free · No sign-up · Up to 50 MB each</span>
        <Link href="/connect" className="font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">Connect Drive</Link>
      </div>

      <div className="border-t pt-2">
        {images.length > 0 ? (
          <div className="lg:max-h-72 lg:overflow-y-auto">
            <LocalCompressionQueue
              images={images}
              isCompressing={isCompressing}
              onCompress={compressAndRefresh}
              isLimitReached={isLimitReached}
              onRemove={removeImage}
              onClear={clearImages}
            />
          </div>
        ) : (
          <AnimatedButton onClick={openFilePicker} className="min-h-12 w-full text-base">Choose images</AnimatedButton>
        )}
      </div>

      <input ref={fileInputRef} type="file" multiple accept={ACCEPTED_FILE_TYPES} onChange={handleFileChange} className="hidden" />
      <DailyLimitToast isVisible={isLimitToastVisible} onDismiss={hideLimitToast} />
    </div>
  );
}
