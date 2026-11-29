"use client";

import { GalleryConnectPrompt, GalleryError, GalleryLoading } from "./gallery-status";
import { GalleryView } from "./gallery-view";
import { useDriveImages } from "./use-drive-images";

// Chooses between the gallery and its loading, connect, and error screens.
export function DriveGallery() {
  const { state, isLoadingMore, loadMoreError, loadMore, reload } = useDriveImages();

  if (state.status === "loading") return <GalleryLoading />;
  if (state.status === "needs-connection") return <GalleryConnectPrompt />;
  if (state.status === "error") return <GalleryError message={state.message} onRetry={reload} />;

  return (
    <GalleryView
      images={state.images}
      hasMoreImages={state.nextPageToken !== null}
      isLoadingMore={isLoadingMore}
      loadMoreError={loadMoreError}
      onLoadMore={loadMore}
      onReload={reload}
    />
  );
}
