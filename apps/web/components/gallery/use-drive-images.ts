import { useEffect, useState } from "react";
import type { DriveApiError, DriveImageListResponse } from "@/lib/drive-types";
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

// Asks the API for one page of Drive images and describes the outcome for the screen.
async function fetchImagePage(pageToken: string | null, signal?: AbortSignal): Promise<DriveImagesState> {
  const query = pageToken ? `?${new URLSearchParams({ pageToken })}` : "";
  const response = await fetch(`/api/drive/images${query}`, { cache: "no-store", signal: signal ?? null });
  if (response.status === 401) return { status: "needs-connection" };

  if (!response.ok) {
    const { message } = (await response.json()) as DriveApiError;
    return { status: "error", message };
  }

  const { images, nextPageToken } = (await response.json()) as DriveImageListResponse;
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

  // Fetches the first page and ignores the result if the page closed or a newer reload started.
  useEffect(() => {
    const abortController = new AbortController();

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

    // Cancels the request that is no longer needed.
    return () => abortController.abort();
  }, [attempt]);

  // Fetches the page after the last one shown, keeping the current images if it fails.
  async function loadMore() {
    if (state.status !== "ready" || !state.nextPageToken || isLoadingMore) return;
    const requestedToken = state.nextPageToken;
    setIsLoadingMore(true);
    setLoadMoreError(null);

    try {
      const result = await fetchImagePage(requestedToken);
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
      setLoadMoreError(LOAD_FAILURE_MESSAGE);
    } finally {
      setIsLoadingMore(false);
    }
  }

  // Shows the loading screen and starts again from the first page.
  function reload() {
    setState({ status: "loading" });
    setLoadMoreError(null);
    setAttempt((currentAttempt) => currentAttempt + 1);
  }

  return { state, isLoadingMore, loadMoreError, loadMore, reload };
}
