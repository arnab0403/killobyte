"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import {
  DEFAULT_THUMBNAIL_SIZE_PIXELS,
  EXPECTED_SAVINGS_RATIO,
  INITIALLY_SELECTED_IDS,
  filterImages,
  galleryImages,
  isLargeImage,
  sortImages,
  type FilterId,
  type GalleryImage,
  type SortOrder,
} from "./gallery-data";
import { GalleryFilterBar } from "./gallery-filter-bar";
import { GalleryHeader } from "./gallery-header";
import { GalleryToolbar, type ViewMode } from "./gallery-toolbar";
import { ImageCard } from "./image-card";
import { ImageListRow } from "./image-list-row";
import { SelectionDock } from "./selection-dock";
import { StorageBanners } from "./storage-banners";

// Sums the sizes of a list of images in megabytes.
function totalMegabytes(images: GalleryImage[]) {
  return images.reduce((total, image) => total + image.sizeMegabytes, 0);
}

// Interactive gallery: search, filters, sorting, grid/list views, and multi-select compression.
export function GalleryView() {
  const [images, setImages] = useState(galleryImages);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterId>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("largest");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [thumbnailSizePixels, setThumbnailSizePixels] = useState(
    DEFAULT_THUMBNAIL_SIZE_PIXELS,
  );
  const [isWarningVisible, setIsWarningVisible] = useState(true);
  const [selectedIds, setSelectedIds] = useState(
    () => new Set(INITIALLY_SELECTED_IDS),
  );
  const lastClickedIdRef = useRef<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const visibleImages = useMemo(
    () => sortImages(filterImages(images, activeFilter, searchQuery), sortOrder),
    [images, activeFilter, searchQuery, sortOrder],
  );
  const largeImages = images.filter(isLargeImage);
  const selectedImages = images.filter((image) => selectedIds.has(image.id));
  const selectedTotalMegabytes = totalMegabytes(selectedImages);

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

  // Replaces the selection with every large image in the library.
  function selectLargeImages() {
    setSelectedIds(new Set(largeImages.map((image) => image.id)));
  }

  // Clears the selection and returns focus to the search field before the dock exits.
  function clearSelection() {
    setSelectedIds(new Set());
    searchInputRef.current?.focus({ preventScroll: true });
  }

  // Demo compression: marks the selected images as compressed, shrinks them, and clears the selection.
  function compressSelectedImages() {
    setImages((currentImages) =>
      currentImages.map((image) =>
        selectedIds.has(image.id)
          ? {
              ...image,
              status: "compressed",
              sizeMegabytes: image.sizeMegabytes * (1 - EXPECTED_SAVINGS_RATIO),
            }
          : image,
      ),
    );
    clearSelection();
  }

  return (
    <div className="flex w-full flex-col gap-7">
      <GalleryHeader
        imageCount={visibleImages.length}
        searchQuery={searchQuery}
        searchInputRef={searchInputRef}
        onSearchChange={setSearchQuery}
      />

      <StorageBanners
        largeImageCount={largeImages.length}
        largeImagesTotalMegabytes={totalMegabytes(largeImages)}
        isWarningVisible={isWarningVisible}
        onDismissWarning={() => setIsWarningVisible(false)}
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
          thumbnailSizePixels={thumbnailSizePixels}
          onSelectLargeImages={selectLargeImages}
          onViewModeChange={setViewMode}
          onThumbnailSizeChange={setThumbnailSizePixels}
        />
      </div>

      {visibleImages.length === 0 ? (
        <p className="rounded-xl border border-dashed bg-surface/45 px-4 py-16 text-center text-sm">
          No images match your search or filter.
        </p>
      ) : viewMode === "grid" ? (
        <section
          className="grid gap-5 pt-2"
          style={{
            gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${thumbnailSizePixels}px), 1fr))`,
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

      <AnimatePresence initial={false}>
        {selectedImages.length > 0 && (
          <SelectionDock
            selectedCount={selectedImages.length}
            selectedTotalMegabytes={selectedTotalMegabytes}
            estimatedSavingsMegabytes={selectedTotalMegabytes * EXPECTED_SAVINGS_RATIO}
            onClear={clearSelection}
            onCompress={compressSelectedImages}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
