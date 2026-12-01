import { useRef, useState } from "react";
import { readImageType, readRejectionReason } from "./local-compression-files";

export type LocalImageState =
  | { status: "ready" }
  | { status: "compressing" }
  | { status: "done"; compressed: Blob }
  // The request did not produce a copy, but trying again is allowed.
  | { status: "failed"; error: string }
  // The file itself is unsuitable, so it is never uploaded.
  | { status: "rejected"; error: string };

export type LocalImage = {
  id: number;
  file: File;
  state: LocalImageState;
};

// Tells whether an image should be included when Compress is pressed.
export function isAwaitingCompression({ state }: LocalImage) {
  return state.status === "ready" || state.status === "failed";
}

// Uploads one image and describes what came back.
async function requestCompression(file: File): Promise<LocalImageState> {
  try {
    const response = await fetch("/api/local-compression", {
      method: "POST",
      headers: { "Content-Type": readImageType(file) ?? "" },
      body: file,
    });

    if (!response.ok) {
      const { message } = (await response.json()) as { message: string };
      return { status: "failed", error: message };
    }

    return { status: "done", compressed: await response.blob() };
  } catch {
    // Covers network failures and error responses that are not JSON.
    return { status: "failed", error: "The compression request could not be completed." };
  }
}

// Manages the visitor's chosen images and compresses them one at a time.
export function useLocalCompression() {
  const [images, setImages] = useState<LocalImage[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const nextIdRef = useRef(0);

  // Adds chosen files to the queue, marking the ones that cannot be compressed.
  function addImages(files: File[]) {
    const added = files.map((file): LocalImage => {
      const error = readRejectionReason(file);
      const state: LocalImageState = error ? { status: "rejected", error } : { status: "ready" };
      return { id: nextIdRef.current++, file, state };
    });
    setImages((current) => [...current, ...added]);
  }

  // Replaces the state of one queued image.
  function updateImage(id: number, state: LocalImageState) {
    setImages((current) => current.map((image) => (image.id === id ? { ...image, state } : image)));
  }

  // Takes one image out of the queue.
  function removeImage(id: number) {
    setImages((current) => current.filter((image) => image.id !== id));
  }

  // Empties the queue.
  function clearImages() {
    setImages([]);
  }

  // Compresses every waiting image in order, so only one upload runs at a time.
  async function compressImages() {
    setIsCompressing(true);
    for (const { id, file } of images.filter(isAwaitingCompression)) {
      updateImage(id, { status: "compressing" });
      updateImage(id, await requestCompression(file));
    }
    setIsCompressing(false);
  }

  return { images, isCompressing, addImages, removeImage, clearImages, compressImages };
}
