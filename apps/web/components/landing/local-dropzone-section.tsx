"use client";

import { RiseIn } from "@/components/motion/rise-in";
import { LocalCompressionQueue } from "./local-compression-queue";
import { LocalFileDropzone } from "./local-file-dropzone";
import { SectionEyebrow } from "./section-eyebrow";
import { useLocalCompression } from "./use-local-compression";

// Lets visitors compress images from their own device without signing up.
export function LocalDropzoneSection() {
  const { images, isCompressing, addImages, removeImage, clearImages, compressImages } =
    useLocalCompression();

  return (
    <section
      id="drag-drop-zone"
      className="w-full border-y bg-surface px-6 py-16 md:px-[8%] md:py-28"
    >
      <RiseIn
        revealOnScroll
        className="mx-auto max-w-4xl rounded-xl border bg-background p-4 shadow-sm sm:p-8 md:py-12"
      >
        <div className="mb-6 text-center">
          <SectionEyebrow>Immediate Local Test</SectionEyebrow>
          <h2 className="mt-1 text-[22px] leading-7">
            Compress Local Images Instantly
          </h2>
          <p className="text-[13px]">
            No sign-up required. Images are uploaded to our server for
            compression and are not saved there.
          </p>
        </div>

        <LocalFileDropzone onFilesSelected={addImages} />

        {images.length > 0 && (
          <LocalCompressionQueue
            images={images}
            isCompressing={isCompressing}
            onCompress={compressImages}
            onRemove={removeImage}
            onClear={clearImages}
          />
        )}
      </RiseIn>
    </section>
  );
}
