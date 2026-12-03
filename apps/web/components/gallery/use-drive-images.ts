import { useEffect, useRef, useState } from "react";
import { requestDriveImages } from "@/lib/api/drive";
import { toGalleryImage, type GalleryImage } from "./gallery-data";

type ReadyState = {
  status: "ready";
  images: GalleryImage[];
  nextPageToken: string | null;
};

export type DriveImagesState =
  | { status: "loading" }
  | ReadyState
  | { status: "needs-connection" }
  | { status: "error"; message: string };

const LOAD_FAILURE_MESSAGE = "Your Drive images could not be loaded.";

// Converts the next available Drive page into gallery images and keeps its cursor.
async function fetchImagePage(pageToken: string | null, signal: AbortSignal): Promise<Exclude<DriveImagesState, { status: "loading" }>> {
  const result = await requestDriveImages(pageToken, signal);
  if (result.status !== "ready") return result;

  const { images, nextPageToken } = result.page;
  return { status: "ready", images: images.map(toGalleryImage), nextPageToken };
}

// Adds a new page after the shown images, skipping any that Drive repeats between pages.
function appendPage(current: ReadyState, page: ReadyState): ReadyState {
  const shownIds = new Set(current.images.map((image) => image.id));
  const newImages = page.images.filter((image) => !shownIds.has(image.id));
  return { ...page, images: [...current.images, ...newImages] };
}

// Loads the first page of Drive images and further pages when the user asks for them.
export function useDriveImages() {
  const [state, setState] = useState<DriveImagesState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const pageRequestsRef = useRef<AbortController | null>(null);

  // Fetches the first page and ignores the result if the page closed or a newer reload started.
  useEffect(() => {
    const abortController = new AbortController();
    pageRequestsRef.current = abortController;

    fetchImagePage(null, abortController.signal)
      // Shows the first images, connect prompt, or error.
      .then((nextState) => {
        if (!abortController.signal.aborted) setState(nextState);
      })
      // Covers network failures and responses that are not valid JSON.
      .catch(() => {
        if (abortController.signal.aborted) return;
        setState({ status: "error", message: LOAD_FAILURE_MESSAGE });
      });

    // Cancels any page requests for this gallery load.
    return () => abortController.abort();
  }, [attempt]);

  // Fetches the page after the last one shown, keeping the current images if it fails.
  async function loadMore() {
    if (state.status !== "ready" || !state.nextPageToken || isLoadingMore) return;
    const signal = pageRequestsRef.current?.signal;
    if (!signal || signal.aborted) return;
    const requestedToken = state.nextPageToken;
    setIsLoadingMore(true);
    setLoadMoreError(null);

    try {
      const result = await fetchImagePage(requestedToken, signal);
      if (signal.aborted) return;
      if (result.status === "error") {
        setLoadMoreError(result.message);
        return;
      }

      // Applies the result only if the gallery was not reloaded while waiting.
      setState((current) => {
        if (current.status !== "ready" || current.nextPageToken !== requestedToken) return current;
        return result.status === "ready" ? appendPage(current, result) : result;
      });
    } catch {
      if (!signal.aborted) setLoadMoreError(LOAD_FAILURE_MESSAGE);
    } finally {
      if (!signal.aborted) setIsLoadingMore(false);
    }
  }

  // Cancels in-flight paging and starts again from the first page.
  function reload() {
    pageRequestsRef.current?.abort();
    setState({ status: "loading" });
    setIsLoadingMore(false);
    setLoadMoreError(null);
    // Restarts the loading effect even when the gallery is already loading.
    setAttempt((currentAttempt) => currentAttempt + 1);
  }

  return { state, isLoadingMore, loadMoreError, loadMore, reload };
}
