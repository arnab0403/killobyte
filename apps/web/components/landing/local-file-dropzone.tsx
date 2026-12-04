"use client";

import { CloudUpload } from "lucide-react";
import { ACCEPTED_FILE_TYPES } from "./local-compression-files";
import { useFileDrop } from "./use-file-drop";

type LocalFileDropzoneProps = {
  onFilesSelected: (files: File[]) => void;
};

// Area that accepts images by drag and drop or through the file picker.
export function LocalFileDropzone({ onFilesSelected }: LocalFileDropzoneProps) {
  const { fileInputRef, isDragActive, openFilePicker, dropHandlers, handleFileChange } = useFileDrop(onFilesSelected);

  // Lets keyboard users activate the dropzone with Enter or Space.
  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    openFilePicker();
  }

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={openFilePicker}
        onKeyDown={handleKeyDown}
        {...dropHandlers}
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
        <p className="text-xs">Supports JPEG, PNG, WebP and TIFF up to 50 MB each</p>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_FILE_TYPES}
        multiple
        onChange={handleFileChange}
        className="hidden"
      />
    </>
  );
}
