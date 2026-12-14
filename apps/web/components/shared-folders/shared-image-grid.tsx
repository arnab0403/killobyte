import { AnimatedButton } from "@/components/motion/animated-action";
import type { SharedImage, SharedImagePage } from "@/lib/api/shared-folders";
import { SharedImageTile } from "./shared-image-tile";

type SharedImageGridProps = {
  imagePage: SharedImagePage;
  selectedIds: ReadonlySet<string>;
  isChangingPage: boolean;
  onToggle: (image: SharedImage) => void;
  onPageChange: (page: number) => void;
};

// Lets the user move between pages of shared images.
function PageControls({ page, pageCount, isChangingPage, onPageChange }: {
  page: number;
  pageCount: number;
  isChangingPage: boolean;
  onPageChange: (page: number) => void;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Shared image pages" className="flex items-center justify-center gap-3 text-sm">
      <AnimatedButton variant="secondary" onClick={() => onPageChange(page - 1)} disabled={page <= 1 || isChangingPage}>
        Previous
      </AnimatedButton>
      <span className="tabular-nums text-secondary">Page {page} of {pageCount}</span>
      <AnimatedButton variant="secondary" onClick={() => onPageChange(page + 1)} disabled={page >= pageCount || isChangingPage}>
        Next
      </AnimatedButton>
    </nav>
  );
}

// Shows one page of shared images as a selectable grid, with page controls.
export function SharedImageGrid({ imagePage, selectedIds, isChangingPage, onToggle, onPageChange }: SharedImageGridProps) {
  if (imagePage.totalCount === 0) {
    return (
      <p className="rounded-xl border border-dashed bg-surface p-8 text-center text-sm text-secondary">
        No shared images yet. Share a Drive folder with Killobyte, then press Refresh.
      </p>
    );
  }

  return (
    <section aria-label="Shared images" aria-busy={isChangingPage} className="flex flex-col gap-4">
      <ul className={`grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 ${isChangingPage ? "opacity-60" : ""}`}>
        {imagePage.images.map((image) => (
          <SharedImageTile key={image.id} image={image} isSelected={selectedIds.has(image.id)} onToggle={onToggle} />
        ))}
      </ul>
      <PageControls
        page={imagePage.page}
        pageCount={imagePage.pageCount}
        isChangingPage={isChangingPage}
        onPageChange={onPageChange}
      />
    </section>
  );
}
