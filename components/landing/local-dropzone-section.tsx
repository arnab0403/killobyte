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
      className="w-full border-y bg-surface px-6 py-24 md:px-[20%] md:py-40"
    >
      <RiseIn
        revealOnScroll
        className="mx-auto max-w-4xl rounded-xl border bg-background p-8 shadow-sm md:py-14"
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
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--border-strong)] p-12 text-center transition-colors hover:bg-surface-muted ${
            isDragActive ? "bg-surface-muted" : "bg-surface"
          }`}
        >
          <div className="mb-2 flex size-12 items-center justify-center rounded-full border bg-background shadow-sm">
            <CloudUpload className="size-6 text-foreground" />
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
    <div className="flex items-center justify-between rounded border bg-surface p-2">
      <div className="flex items-center gap-2">
        <ImageIcon className="size-[18px] text-secondary" />
        <div>
          <span className="block text-[13px] font-semibold text-foreground">
            {fileName}
          </span>
          <span className="font-mono text-[11px] text-secondary">{summary}</span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="font-mono text-[11px] font-semibold text-foreground">
          {reclaimed}
        </span>
        <CodeChip className="text-foreground">Ready</CodeChip>
      </div>
    </div>
  );
}
