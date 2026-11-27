"use client";

import { useRef, useState } from "react";
import { CloudUpload, Image as ImageIcon } from "lucide-react";
import { CodeChip } from "./landing-card";
import { RiseIn } from "@/components/motion/rise-in";
import { SectionEyebrow } from "./section-eyebrow";

const DEMO_QUEUE = [
  {
    fileName: "Yosemite_Backcountry_2023.jpg",
    summary: "18.4 MB → 3.2 MB (WebP)",
    reclaimed: "-82.6%",
  },
  {
    fileName: "Tokyo_Nightscape_RAW.png",
    summary: "24.1 MB → 3.8 MB (AVIF)",
    reclaimed: "-84.2%",
  },
];

// Drag-and-drop area plus a preview of how the local compression queue will look.
export function LocalDropzoneSection() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragActive, setIsDragActive] = useState(false);

  // Opens the native file picker when the dropzone is clicked.
  function openFilePicker() {
    fileInputRef.current?.click();
  }

  // Lets keyboard users activate the dropzone with the Enter key.
  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter") openFilePicker();
  }

  // Highlights the dropzone while files are dragged over it.
  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragActive(true);
  }

  // Removes the highlight when files leave the dropzone.
  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragActive(false);
  }

  // Accepts the drop without navigating the browser to the dropped file.
  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragActive(false);
  }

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
            No sign-up required. Your files remain exclusively in browser
            memory.
          </p>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={openFilePicker}
          onKeyDown={handleKeyDown}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-9 text-center transition-colors duration-200 hover:border-accent hover:bg-accent/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent motion-reduce:transition-none ${
            isDragActive ? "border-accent bg-accent/10" : "border-accent/35 bg-surface/55"
          }`}
        >
          <div className="mb-2 flex size-12 items-center justify-center rounded-full border border-accent/15 bg-accent/10">
            <CloudUpload className="size-6 ui-accent-ink" />
          </div>
          <p className="mb-1 text-[15px] font-medium text-foreground">
            Drop high-res photos here or click to browse
          </p>
          <p className="text-xs">
            Supports JPEG, PNG, WEBP, and HEIC up to 100MB each
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
          />
        </div>

        <div className="mt-6 flex flex-col gap-2">
          <div className="flex items-center justify-between pb-2 font-mono text-[11px] text-secondary">
            <span>Demo Queue Preview</span>
            <span>WASM Threads: 8 Active</span>
          </div>
          {DEMO_QUEUE.map((item) => (
            <QueueItemRow key={item.fileName} {...item} />
          ))}
        </div>
      </RiseIn>
    </section>
  );
}

type QueueItemRowProps = {
  fileName: string;
  summary: string;
  reclaimed: string;
};

// One finished file in the demo compression queue.
function QueueItemRow({ fileName, summary, reclaimed }: QueueItemRowProps) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-surface p-2">
      <div className="flex min-w-0 items-center gap-2">
        <ImageIcon className="size-[18px] shrink-0 text-secondary" />
        <div className="min-w-0">
          <span className="block truncate text-[13px] font-semibold text-foreground">
            {fileName}
          </span>
          <span className="font-mono text-[11px] text-secondary">{summary}</span>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 sm:gap-3">
        <span className="font-mono text-[11px] font-semibold text-foreground">
          {reclaimed}
        </span>
        <CodeChip className="text-foreground">Ready</CodeChip>
      </div>
    </div>
  );
}
