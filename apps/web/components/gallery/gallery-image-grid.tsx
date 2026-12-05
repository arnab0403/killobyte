import type { ReactNode } from "react";

// Keeps real thumbnails and their loading placeholders on the same responsive grid.
export function GalleryImageGrid({ children }: { children: ReactNode }) {
  return (
    <section className="grid grid-cols-3 gap-2 pt-2 md:grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] md:gap-5">
      {children}
    </section>
  );
}
