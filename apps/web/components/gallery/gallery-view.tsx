"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import {
  DEFAULT_THUMBNAIL_SIZE_PIXELS,
  filterImages,
  isLargeImage,
  sortImages,
  type FilterId,
  type GalleryImage,
  type SortOrder,
} from "./gallery-data";
import { CompressionResults } from "./compression-results";
import { GalleryFilterBar } from "./gallery-filter-bar";
import { GalleryHeader } from "./gallery-header";
import { GalleryToolbar, type ViewMode } from "./gallery-toolbar";
import { ImageCard } from "./image-card";
import { ImageListRow } from "./image-list-row";
import { LoadMoreImages } from "./load-more-images";
import { SelectionDock } from "./selection-dock";
import { StorageBanners } from "./storage-banners";
import { useImageCompression, type CompressionState } from "./use-image-compression";

// Sums the sizes of a list of images in megabytes.
function totalMegabytes(images: GalleryImage[]) {
  return images.reduce((total, image) => total + image.sizeMegabytes, 0);
}

// Describes a running compression job for the selection dock, or null when idle.
function readProgressLabel(compression: CompressionState) {
  if (compression.status !== "running") return null;
  const { completedCount, totalCount } = compression;
  return completedCount > 0 ? `Compressing, ${completedCount} of ${totalCount} done` : "Compressing...";
}

type GalleryViewProps = {
  images: GalleryImage[];
  hasMoreImages: boolean;
  isLoadingMore: boolean;
  loadMoreError: string | null;
  onLoadMore: () => void;
  onReload: () => void;
};

// Interactive gallery: search, filters, sorting, grid/list views, and multi-select compression.
export function GalleryView({
  images,
  hasMoreImages,
  isLoadingMore,
  loadMoreError,
  onLoadMore,
  onReload,
}: GalleryViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterId>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("largest");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedIds, setSelectedIds] = useState(() => new Set<string>());
  const lastClickedIdRef = useRef<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { compression, compressImages, dismissResults } = useImageCompression();

  const visibleImages = useMemo(
    () => sortImages(filterImages(images, activeFilter, searchQuery), sortOrder),
    [images, activeFilter, searchQuery, sortOrder],
  );
  const largeImages = images.filter(isLargeImage);
  const selectedImages = images.filter((image) => selectedIds.has(image.id));
  const selectedTotalMegabytes = totalMegabytes(selectedImages);
  const selectedVisibleCount = visibleImages.filter(
    // Counts only selections represented by the toolbar checkbox.
    (image) => selectedIds.has(image.id),
  ).length;

  // Selects or deselects one image; with Shift held, selects everything between it and the last click.
  function toggleSelection(imageId: string, isRangeSelect: boolean) {
    const anchorId = lastClickedIdRef.current;
    lastClickedIdRef.current = imageId;

    setSelectedIds((currentIds) => {
      const nextIds = new Set(currentIds);
      const visibleIds = visibleImages.map((image) => image.id);
      const anchorIndex = anchorId ? visibleIds.indexOf(anchorId) : -1;
      const clickedIndex = visibleIds.indexOf(imageId);

      if (isRangeSelect && anchorIndex !== -1 && clickedIndex !== -1) {
        const start = Math.min(anchorIndex, clickedIndex);
        const end = Math.max(anchorIndex, clickedIndex);
        visibleIds.slice(start, end + 1).forEach((id) => nextIds.add(id));
      } else if (nextIds.has(imageId)) {
        nextIds.delete(imageId);
      } else {
        nextIds.add(imageId);
      }
      return nextIds;
    });
  }

  // Selects the current results when checked and clears those results when unchecked.
  function changeVisibleSelection(isSelected: boolean) {
    if (isSelected) {
      const visibleIds = visibleImages.map(
        // Uses the same file ID as the individual card and row checkboxes.
        (image) => image.id,
      );
      setSelectedIds(new Set(visibleIds));
      return;
    }

    // Keeps selections outside the current search or filter when unchecking visible results.
    setSelectedIds((currentIds) => {
      const nextIds = new Set(currentIds);
      for (const { id } of visibleImages) nextIds.delete(id);
      return nextIds;
    });
  }

  // Replaces the selection with every large image in the library.
  function selectLargeImages() {
    setSelectedIds(new Set(largeImages.map((image) => image.id)));
  }

  // Clears the selection and returns focus to the search field before the dock exits.
  function clearSelection() {
    setSelectedIds(new Set());
    searchInputRef.current?.focus({ preventScroll: true });
  }

  // Compresses the selected images, then deselects the ones that were handled so the rest can be retried.
  async function compressSelectedImages() {
    const handledIds = new Set(await compressImages(selectedImages.map((image) => image.id)));
    setSelectedIds((currentIds) => new Set([...currentIds].filter((id) => !handledIds.has(id))));
  }

  return (
    <div className="flex w-full flex-col gap-7">
      <GalleryHeader
        imageCount={visibleImages.length}
        searchQuery={searchQuery}
        searchInputRef={searchInputRef}
        onSearchChange={setSearchQuery}
        // Reloading would discard the results of a job that is still running.
        isReloadDisabled={compression.status === "running"}
        onReload={onReload}
      />

      {compression.status === "finished" && (
        <CompressionResults
          results={compression.results}
          error={compression.error}
          onDismiss={dismissResults}
        />
      )}

      <StorageBanners
        largeImageCount={largeImages.length}
        largeImagesTotalMegabytes={totalMegabytes(largeImages)}
        onSelectLargeImages={selectLargeImages}
      />

      <div className="flex flex-col gap-3 pt-1">
        <GalleryFilterBar
          activeFilter={activeFilter}
          sortOrder={sortOrder}
          onFilterChange={setActiveFilter}
          onSortChange={setSortOrder}
        />
        <GalleryToolbar
          viewMode={viewMode}
          visibleImageCount={visibleImages.length}
          selectedVisibleCount={selectedVisibleCount}
          onVisibleSelectionChange={changeVisibleSelection}
          onSelectLargeImages={selectLargeImages}
          onViewModeChange={setViewMode}
        />
      </div>

      {visibleImages.length === 0 ? (
        <p className="rounded-xl border border-dashed bg-surface/45 px-4 py-16 text-center text-sm">
          {images.length === 0 ? "No images available to compress." : "No images match your search or filter."}
        </p>
      ) : viewMode === "grid" ? (
        <section
          className="grid gap-5 pt-2"
          style={{
            gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${DEFAULT_THUMBNAIL_SIZE_PIXELS}px), 1fr))`,
          }}
        >
          {visibleImages.map((image) => (
            <ImageCard
              key={image.id}
              image={image}
              isSelected={selectedIds.has(image.id)}
              onToggleSelection={toggleSelection}
            />
          ))}
        </section>
      ) : (
        <section className="flex flex-col gap-2 pt-2">
          {visibleImages.map((image) => (
            <ImageListRow
              key={image.id}
              image={image}
              isSelected={selectedIds.has(image.id)}
              onToggleSelection={toggleSelection}
            />
          ))}
        </section>
      )}

      {hasMoreImages && (
        <LoadMoreImages
          isLoading={isLoadingMore}
          errorMessage={loadMoreError}
          onLoadMore={onLoadMore}
        />
      )}

      <AnimatePresence initial={false}>
        {selectedImages.length > 0 && (
          <SelectionDock
            selectedCount={selectedImages.length}
            selectedTotalMegabytes={selectedTotalMegabytes}
            progressLabel={readProgressLabel(compression)}
            onClear={clearSelection}
            onCompress={compressSelectedImages}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
