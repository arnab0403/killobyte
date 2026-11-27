import { RefreshCw, Search } from "lucide-react";
import type { Ref } from "react";

type GalleryHeaderProps = {
  imageCount: number;
  searchQuery: string;
  searchInputRef: Ref<HTMLInputElement>;
  onSearchChange: (searchQuery: string) => void;
};

// Page title, folder summary with sync status, and the image search box.
export function GalleryHeader({
  imageCount,
  searchQuery,
  searchInputRef,
  onSearchChange,
}: GalleryHeaderProps) {
  return (
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[26px] font-bold tracking-tight">Drive Gallery</h1>
        <div className="flex items-center gap-1.5 text-[13px] text-secondary">
          <span>
            My Drive · {imageCount} {imageCount === 1 ? "image" : "images"} ·
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-emerald-600" />
            Synced 2m ago
          </span>
          <button
            type="button"
            aria-label="Re-scan"
            className="ml-1 inline-flex items-center rounded p-0.5 text-secondary transition-colors hover:text-foreground"
          >
            <RefreshCw className="size-4" />
          </button>
        </div>
      </div>

      <div className="relative w-full sm:w-72">
        <Search className="absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-secondary" />
        <input
          ref={searchInputRef}
          type="text"
          aria-label="Search images"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search images"
          className="h-10 w-full rounded-[10px] border bg-background pl-9 pr-4 text-sm transition-colors focus:border-accent motion-reduce:transition-none"
        />
      </div>
    </header>
  );
}
