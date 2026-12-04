"use client";

import { useRef, useState } from "react";

// Shares the file picker and drag-and-drop behavior between local upload surfaces.
export function useFileDrop(onFilesSelected: (files: File[]) => void) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragActive, setIsDragActive] = useState(false);

  // Opens the native file picker when an upload action is activated.
  function openFilePicker() {
    fileInputRef.current?.click();
  }

  // Highlights the drop target while files move over it.
  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragActive(true);
  }

  // Clears the highlight only after files leave the whole target.
  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragActive(false);
  }

  // Queues dropped files instead of letting the browser open them.
  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragActive(false);
    onFilesSelected(Array.from(event.dataTransfer.files));
  }

  // Queues picked files and permits choosing the same file again.
  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    onFilesSelected(Array.from(event.target.files ?? []));
    event.target.value = "";
  }

  return {
    fileInputRef,
    isDragActive,
    openFilePicker,
    dropHandlers: { onDragOver: handleDragOver, onDragLeave: handleDragLeave, onDrop: handleDrop },
    handleFileChange,
  };
}
