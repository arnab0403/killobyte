"use client";

import { useRef, useState } from "react";
import { CloudUpload } from "lucide-react";
import { ACCEPTED_FILE_TYPES } from "./local-compression-files";

type LocalFileDropzoneProps = {
  onFilesSelected: (files: File[]) => void;
};

// Area that accepts images by drag and drop or through the file picker.
export function LocalFileDropzone({ onFilesSelected }: LocalFileDropzoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragActive, setIsDragActive] = useState(false);

  // Opens the native file picker when the dropzone is clicked.
  function openFilePicker() {
    fileInputRef.current?.click();
  }

  // Lets keyboard users activate the dropzone with Enter or Space.
  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    openFilePicker();
  }

  // Highlights the dropzone while files are dragged over it.
  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragActive(true);
  }

  // Removes the highlight once files leave the dropzone, ignoring moves between its children.
  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragActive(false);
  }

  // Queues dropped files instead of letting the browser open them.
  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragActive(false);
    onFilesSelected(Array.from(event.dataTransfer.files));
  }

  // Queues picked files and resets the input so the same file can be chosen again.
  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    onFilesSelected(Array.from(event.target.files ?? []));
    event.target.value = "";
  }

  return (
    <>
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
